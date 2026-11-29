import uuid
from datetime import datetime

from sqlalchemy import and_, func, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import noload, selectinload

from ..db.enums import WorldRole
from ..users.models import UserModel
from .models import WorldMembershipModel, WorldModel, WorldVisitModel
from .schemas import WorldCreate, WorldMemberInput, WorldUpdate


class WorldRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _resolve_members(
        self, entries: list[WorldMemberInput], owner_id: uuid.UUID
    ) -> list[WorldMembershipModel]:
        """Build membership rows, validating that every user exists.

        The owner is always present as a master and wins over any conflicting
        entry, so a payload can never demote or drop the owner.
        """
        by_user: dict[uuid.UUID, WorldRole] = {}
        for entry in entries:
            by_user[entry.user_id] = WorldRole(entry.role)
        by_user[owner_id] = WorldRole.MASTER

        user_ids = list(by_user)
        users = list(
            (
                await self.db.scalars(
                    select(UserModel).where(UserModel.id.in_(user_ids))
                )
            ).all()
        )
        if len(users) != len(user_ids):
            raise ValueError("One or more members do not exist")
        return [
            WorldMembershipModel(user_id=user.id, role=by_user[user.id], user=user)
            for user in users
        ]

    @staticmethod
    def visible_filter(user_id: uuid.UUID):
        return or_(
            WorldModel.created_by_id == user_id,
            WorldModel.memberships.any(WorldMembershipModel.user_id == user_id),
        )

    @staticmethod
    def _options(include_members: bool, include_image: bool = False):
        return (
            selectinload(WorldModel.created_by),
            selectinload(WorldModel.memberships).selectinload(WorldMembershipModel.user)
            if include_members
            else noload(WorldModel.memberships),
            selectinload(WorldModel.image)
            if include_image
            else noload(WorldModel.image),
        )

    async def lock_creation(self, user_id: uuid.UUID) -> None:
        # Serialize retries and name checks in this user's archive.
        await self.db.execute(
            select(
                func.pg_advisory_xact_lock(
                    func.hashtextextended(f"world-create:{user_id}", 0)
                )
            )
        )

    async def by_creation_request(
        self, user_id: uuid.UUID, request_id: uuid.UUID
    ) -> WorldModel | None:
        stmt = (
            select(WorldModel)
            .options(*self._options(False))
            .where(
                WorldModel.created_by_id == user_id,
                WorldModel.creation_request_id == request_id,
            )
        )
        return await self.db.scalar(stmt)

    async def has_archive_name(
        self, user_id: uuid.UUID, name: str, is_admin: bool
    ) -> bool:
        stmt = select(WorldModel.id).where(
            func.lower(WorldModel.name) == func.lower(name)
        )
        if not is_admin:
            stmt = stmt.where(self.visible_filter(user_id))
        return await self.db.scalar(stmt.limit(1)) is not None

    async def can_create(self, user_id: uuid.UUID) -> bool:
        roles = set(
            await self.db.scalars(
                select(WorldMembershipModel.role)
                .where(WorldMembershipModel.user_id == user_id)
                .distinct()
            )
        )
        return not roles or WorldRole.MASTER in roles

    async def mark_opened(self, world_id: uuid.UUID, user_id: uuid.UUID) -> None:
        stmt = insert(WorldVisitModel).values(
            world_id=world_id, user_id=user_id, opened_at=func.now()
        )
        await self.db.execute(
            stmt.on_conflict_do_update(
                index_elements=[WorldVisitModel.user_id, WorldVisitModel.world_id],
                set_={
                    "opened_at": func.greatest(
                        WorldVisitModel.opened_at, stmt.excluded.opened_at
                    )
                },
            )
        )

    async def last_opened(
        self, user_id: uuid.UUID, world_ids: list[uuid.UUID]
    ) -> dict[uuid.UUID, datetime]:
        if not world_ids:
            return {}
        rows = await self.db.execute(
            select(WorldVisitModel.world_id, WorldVisitModel.opened_at).where(
                WorldVisitModel.user_id == user_id,
                WorldVisitModel.world_id.in_(world_ids),
            )
        )
        return {world_id: opened_at for world_id, opened_at in rows}

    async def create(
        self,
        data: WorldCreate,
        created_by_id: uuid.UUID,
        request_id: uuid.UUID | None = None,
    ) -> WorldModel:
        created_by = await self.db.get(UserModel, created_by_id)
        if created_by is None:
            raise ValueError("Creator does not exist")
        world = WorldModel(
            name=data.name,
            description=data.description,
            created_by=created_by,
            creation_request_id=request_id,
        )
        world.memberships = await self._resolve_members(data.members, created_by_id)
        self.db.add(world)
        await self.db.flush()
        return world

    async def get(
        self,
        world_id: uuid.UUID,
        user_id: uuid.UUID,
        is_admin: bool,
        include_members: bool = False,
        include_image: bool = False,
    ) -> WorldModel | None:
        stmt = (
            select(WorldModel)
            .options(*self._options(include_members, include_image))
            .where(WorldModel.id == world_id)
        )
        if not is_admin:
            stmt = stmt.where(self.visible_filter(user_id))
        return (await self.db.execute(stmt)).scalar_one_or_none()

    async def get_page(
        self,
        user_id: uuid.UUID,
        is_admin: bool,
        page: int,
        page_size: int,
        include_members: bool = False,
        search: str = "",
        order_by_use: bool = False,
    ) -> tuple[list[WorldModel], int]:
        if page < 1 or page_size < 1:
            raise ValueError("page and page_size must be positive")
        visibility = self.visible_filter(user_id)
        count_stmt = select(func.count()).select_from(WorldModel)
        stmt = select(WorldModel).options(*self._options(include_members))
        if not is_admin:
            count_stmt = count_stmt.where(visibility)
            stmt = stmt.where(visibility)
        if search := search.strip():
            matches = or_(
                WorldModel.name.icontains(search, autoescape=True),
                WorldModel.description.icontains(search, autoescape=True),
            )
            count_stmt = count_stmt.where(matches)
            stmt = stmt.where(matches)
        ordering = WorldModel.created_at
        if order_by_use:
            stmt = stmt.outerjoin(
                WorldVisitModel,
                and_(
                    WorldVisitModel.world_id == WorldModel.id,
                    WorldVisitModel.user_id == user_id,
                ),
            )
            ordering = func.coalesce(WorldVisitModel.opened_at, WorldModel.created_at)
        total = await self.db.scalar(count_stmt)
        worlds = list(
            (
                await self.db.scalars(
                    stmt.order_by(ordering.desc(), WorldModel.id.desc())
                    .offset((page - 1) * page_size)
                    .limit(page_size)
                )
            ).all()
        )
        return worlds, total or 0

    async def update(self, world: WorldModel, data: WorldUpdate) -> WorldModel:
        if data.name is not None:
            world.name = data.name
        if data.description is not None:
            world.description = data.description
        if data.members is not None:
            world.memberships = await self._resolve_members(
                data.members, world.created_by_id
            )
        await self.db.flush()
        await self.db.refresh(world, ["updated_at"])
        return world

    async def get_membership(
        self, world_id: uuid.UUID, user_id: uuid.UUID
    ) -> WorldMembershipModel | None:
        return (
            await self.db.execute(
                select(WorldMembershipModel).where(
                    WorldMembershipModel.world_id == world_id,
                    WorldMembershipModel.user_id == user_id,
                )
            )
        ).scalar_one_or_none()

    async def delete(self, world: WorldModel) -> None:
        await self.db.delete(world)
        await self.db.flush()

import uuid

from sqlalchemy import CheckConstraint, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..content.constants import DEFAULT_ANIMAL
from ..content.models import ContentDocumentMixin, TintedMixin
from ..db.db import Base
from ..db.mixins import OptimisticLockMixin, TimestampMixin, UUIDv7PrimaryKeyMixin
from ..files.models import FileModel
from ..users.models import UserModel
from .constants import NPC_TRACK_CAPACITY


class NpcModel(
    Base,
    UUIDv7PrimaryKeyMixin,
    TimestampMixin,
    OptimisticLockMixin,
    ContentDocumentMixin,
    TintedMixin,
):
    __tablename__ = "npcs"

    world_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("worlds.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_by_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id"), nullable=False
    )
    created_by: Mapped[UserModel] = relationship(lazy="select")
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    short_description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    animal: Mapped[str] = mapped_column(
        String(16), nullable=False, default=DEFAULT_ANIMAL
    )
    image_file_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("files.id", ondelete="SET NULL"), nullable=True
    )
    image: Mapped[FileModel | None] = relationship(foreign_keys=[image_file_id])

    @property
    def image_url(self) -> str | None:
        if not self.image_file_id:
            return None
        return f"/api/worlds/{self.world_id}/npcs/{self.id}/image"


class NpcTracksModel(Base, TimestampMixin, OptimisticLockMixin):
    """Optional play tracks for one NPC.

    A row exists for every NPC and starts with zero capacities, so an NPC
    without configured tracks is represented without inventing statistics.
    The marks are play state: they do not belong to the prose document and
    have their own optimistic version.
    """

    __tablename__ = "npc_tracks"
    __table_args__ = (
        CheckConstraint(
            f"fatigue_capacity BETWEEN 0 AND {NPC_TRACK_CAPACITY} AND "
            "fatigue_marked BETWEEN 0 AND fatigue_capacity AND "
            f"wounds_capacity BETWEEN 0 AND {NPC_TRACK_CAPACITY} AND "
            "wounds_marked BETWEEN 0 AND wounds_capacity AND "
            f"wear_capacity BETWEEN 0 AND {NPC_TRACK_CAPACITY} AND "
            "wear_marked BETWEEN 0 AND wear_capacity AND "
            f"morale_capacity BETWEEN 0 AND {NPC_TRACK_CAPACITY} AND "
            "morale_marked BETWEEN 0 AND morale_capacity",
            name="ck_npc_tracks_counts",
        ),
    )

    npc_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("npcs.id", ondelete="CASCADE"), primary_key=True
    )
    fatigue_capacity: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    fatigue_marked: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    wounds_capacity: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    wounds_marked: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    wear_capacity: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    wear_marked: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    morale_capacity: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    morale_marked: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )

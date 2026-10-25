import uuid

from sqlalchemy import CheckConstraint, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..content.constants import DEFAULT_ANIMAL
from ..content.models import ContentDocumentMixin, TintedMixin
from ..db.db import Base
from ..db.mixins import OptimisticLockMixin, TimestampMixin, UUIDv7PrimaryKeyMixin
from ..files.models import FileModel
from ..users.models import UserModel


class CharacterModel(
    Base,
    UUIDv7PrimaryKeyMixin,
    TimestampMixin,
    OptimisticLockMixin,
    ContentDocumentMixin,
    TintedMixin,
):
    __tablename__ = "characters"

    world_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("worlds.id", ondelete="CASCADE"), nullable=False, index=True
    )
    owner_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id"), nullable=False, index=True
    )
    owner: Mapped[UserModel] = relationship(lazy="select")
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
        return f"/api/worlds/{self.world_id}/characters/{self.id}/image"


# The manual prints four boxes; six is the most a track may carry.
CHARACTER_TRACK_CAPACITY = 6
CHARACTER_TRACK_DEFAULT = 4


class CharacterTracksModel(Base, TimestampMixin, OptimisticLockMixin):
    """Optional play tracks for one player character.

    The manual prints three tracks on a character sheet: ferite (wounds),
    fatica (fatigue) and consumo (wear), four boxes each. A row exists for every
    character, with the printed capacities and no marks: the empty sheet is the
    character's starting state, not invented play. The marks carry their own
    optimistic version.
    """

    __tablename__ = "character_tracks"
    __table_args__ = (
        CheckConstraint(
            f"wounds_capacity BETWEEN 0 AND {CHARACTER_TRACK_CAPACITY} AND "
            "wounds_marked BETWEEN 0 AND wounds_capacity AND "
            f"fatigue_capacity BETWEEN 0 AND {CHARACTER_TRACK_CAPACITY} AND "
            "fatigue_marked BETWEEN 0 AND fatigue_capacity AND "
            f"wear_capacity BETWEEN 0 AND {CHARACTER_TRACK_CAPACITY} AND "
            "wear_marked BETWEEN 0 AND wear_capacity",
            name="ck_character_tracks_counts",
        ),
    )

    character_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("characters.id", ondelete="CASCADE"), primary_key=True
    )
    wounds_capacity: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=CHARACTER_TRACK_DEFAULT,
        server_default=str(CHARACTER_TRACK_DEFAULT),
    )
    wounds_marked: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    fatigue_capacity: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=CHARACTER_TRACK_DEFAULT,
        server_default=str(CHARACTER_TRACK_DEFAULT),
    )
    fatigue_marked: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    wear_capacity: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=CHARACTER_TRACK_DEFAULT,
        server_default=str(CHARACTER_TRACK_DEFAULT),
    )
    wear_marked: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )

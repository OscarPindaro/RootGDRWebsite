from typing import Annotated

from pydantic import Field, field_validator, model_validator

from ..concurrency import VersionedResponse, VersionedUpdate
from ..content.constants import DEFAULT_ANIMAL, DEFAULT_TINT, Tint, is_emoji
from ..content.policy import ContentUpdate
from ..schemas import AppBaseModel, TimestampMixin, UUIDField
from ..users.schemas import UserResponse
from .models import CHARACTER_TRACK_CAPACITY


class CharacterCreate(AppBaseModel):
    name: Annotated[str, Field(min_length=1, max_length=255)]
    title: Annotated[str | None, Field(default=None, max_length=255)]
    short_description: Annotated[str, Field(default="", max_length=1000)]
    body: Annotated[str, Field(default="", max_length=100_000)]
    tint: Annotated[Tint, Field(default=DEFAULT_TINT)]
    animal: Annotated[str, Field(default=DEFAULT_ANIMAL)]
    is_draft: Annotated[bool, Field(default=False)]
    owner_id: Annotated[UUIDField | None, Field(default=None)]

    @field_validator("animal")
    @classmethod
    def _emoji_animal(cls, value: str) -> str:
        if not is_emoji(value):
            raise ValueError("Unknown animal")
        return value


class CharacterUpdate(ContentUpdate):
    name: Annotated[str | None, Field(default=None, min_length=1, max_length=255)]
    title: Annotated[str | None, Field(default=None, max_length=255)]
    short_description: Annotated[str | None, Field(default=None, max_length=1000)]
    body: Annotated[str | None, Field(default=None, max_length=100_000)]
    tint: Annotated[Tint | None, Field(default=None)]
    animal: Annotated[str | None, Field(default=None)]

    @field_validator("animal")
    @classmethod
    def _emoji_animal(cls, value: str | None) -> str | None:
        if value is not None and not is_emoji(value):
            raise ValueError("Unknown animal")
        return value


class CharacterSummary(AppBaseModel, TimestampMixin, VersionedResponse):
    id: Annotated[UUIDField, Field(description="Character ID")]
    name: Annotated[str, Field(description="Full name")]
    title: Annotated[str | None, Field(default=None)]
    short_description: Annotated[str, Field(default="")]
    tint: Annotated[Tint, Field(default=DEFAULT_TINT)]
    animal: Annotated[str, Field(default=DEFAULT_ANIMAL)]
    image_url: Annotated[str | None, Field(default=None)]
    owner: Annotated[UserResponse, Field(description="Owning user")]
    locked: Annotated[bool, Field(default=False)]
    is_draft: Annotated[bool, Field(default=False)]


class CharacterResponse(CharacterSummary):
    body: Annotated[str, Field(default="")]


class CharacterTrack(AppBaseModel):
    """One track: the boxes' number is the capacity, the marked ones are the
    played state."""

    capacity: Annotated[int, Field(ge=0, le=CHARACTER_TRACK_CAPACITY)]
    marked: Annotated[int, Field(ge=0)]

    @model_validator(mode="after")
    def _marked_within_capacity(self) -> "CharacterTrack":
        if self.marked > self.capacity:
            raise ValueError("marked cannot exceed capacity")
        return self


def empty_character_track() -> CharacterTrack:
    return CharacterTrack(capacity=0, marked=0)


class CharacterTracks(AppBaseModel):
    """The three tracks the manual prints on a character sheet."""

    wounds: Annotated[CharacterTrack, Field(default_factory=empty_character_track)]
    fatigue: Annotated[CharacterTrack, Field(default_factory=empty_character_track)]
    wear: Annotated[CharacterTrack, Field(default_factory=empty_character_track)]


class CharacterTracksUpdate(VersionedUpdate):
    tracks: CharacterTracks


class CharacterTracksResponse(AppBaseModel, VersionedResponse):
    character_id: Annotated[UUIDField, Field(description="Character ID")]
    tracks: CharacterTracks

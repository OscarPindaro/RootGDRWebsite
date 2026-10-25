from typing import Annotated, Literal

from pydantic import Field, field_validator, model_validator

from ..concurrency import VersionedResponse, VersionedUpdate
from ..content.constants import ANIMALS, DEFAULT_ANIMAL, DEFAULT_TINT, Tint
from ..content.policy import ContentUpdate
from ..schemas import AppBaseModel, TimestampMixin, UUIDField
from ..users.schemas import UserResponse
from .constants import NPC_TRACK_CAPACITY


class NpcCreate(AppBaseModel):
    name: Annotated[str, Field(min_length=1, max_length=255)]
    title: Annotated[str | None, Field(default=None, max_length=255)]
    short_description: Annotated[str, Field(default="", max_length=1000)]
    body: Annotated[str, Field(default="", max_length=100_000)]
    tint: Annotated[Tint, Field(default=DEFAULT_TINT)]
    animal: Annotated[str, Field(default=DEFAULT_ANIMAL)]
    is_draft: Annotated[bool, Field(default=False)]

    @field_validator("animal")
    @classmethod
    def _known_animal(cls, value: str) -> str:
        if value not in ANIMALS:
            raise ValueError("Unknown animal")
        return value


class NpcUpdate(ContentUpdate):
    name: Annotated[str | None, Field(default=None, min_length=1, max_length=255)]
    title: Annotated[str | None, Field(default=None, max_length=255)]
    short_description: Annotated[str | None, Field(default=None, max_length=1000)]
    body: Annotated[str | None, Field(default=None, max_length=100_000)]
    tint: Annotated[Tint | None, Field(default=None)]
    animal: Annotated[str | None, Field(default=None)]

    @field_validator("animal")
    @classmethod
    def _known_animal(cls, value: str | None) -> str | None:
        if value is not None and value not in ANIMALS:
            raise ValueError("Unknown animal")
        return value


class NpcSummary(AppBaseModel, TimestampMixin, VersionedResponse):
    id: Annotated[UUIDField, Field(description="NPC ID")]
    name: Annotated[str, Field(description="Full name")]
    title: Annotated[str | None, Field(default=None)]
    short_description: Annotated[str, Field(default="")]
    tint: Annotated[Tint, Field(default=DEFAULT_TINT)]
    animal: Annotated[str, Field(default=DEFAULT_ANIMAL)]
    image_url: Annotated[str | None, Field(default=None)]
    locked: Annotated[bool, Field(default=False)]
    is_draft: Annotated[bool, Field(default=False)]


class NpcResponse(NpcSummary):
    body: Annotated[str, Field(default="")]
    created_by: Annotated[UserResponse, Field(description="Master who wrote it")]


NpcTrackKey = Literal["fatigue", "wounds", "wear", "morale"]


class NpcTrack(AppBaseModel):
    capacity: Annotated[int, Field(ge=0, le=NPC_TRACK_CAPACITY)]
    marked: Annotated[int, Field(ge=0)]

    @model_validator(mode="after")
    def _marked_within_capacity(self) -> "NpcTrack":
        if self.marked > self.capacity:
            raise ValueError("marked cannot exceed capacity")
        return self


def empty_npc_track() -> NpcTrack:
    return NpcTrack(capacity=0, marked=0)


class NpcTracks(AppBaseModel):
    fatigue: Annotated[NpcTrack, Field(default_factory=empty_npc_track)]
    wounds: Annotated[NpcTrack, Field(default_factory=empty_npc_track)]
    wear: Annotated[NpcTrack, Field(default_factory=empty_npc_track)]
    morale: Annotated[NpcTrack, Field(default_factory=empty_npc_track)]


class NpcTracksUpdate(VersionedUpdate):
    tracks: NpcTracks


class NpcTrackCapacities(AppBaseModel):
    fatigue: Annotated[int, Field(ge=0, le=NPC_TRACK_CAPACITY)]
    wounds: Annotated[int, Field(ge=0, le=NPC_TRACK_CAPACITY)]
    wear: Annotated[int, Field(ge=0, le=NPC_TRACK_CAPACITY)]
    morale: Annotated[int, Field(ge=0, le=NPC_TRACK_CAPACITY)]


class NpcTrackMarkRequest(AppBaseModel):
    track: NpcTrackKey
    marked: Annotated[int, Field(ge=0)]
    expected_version: Annotated[int, Field(ge=1)]


class NpcTrackCapacitiesRequest(NpcTrackCapacities):
    expected_version: Annotated[int, Field(ge=1)]


class NpcTracksResponse(AppBaseModel, VersionedResponse):
    npc_id: Annotated[UUIDField, Field(description="NPC ID")]
    tracks: NpcTracks

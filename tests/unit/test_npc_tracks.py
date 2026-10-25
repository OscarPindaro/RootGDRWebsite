import pytest
from pydantic import ValidationError

from src.backend.npcs.schemas import NpcTrack, NpcTracks


def test_track_marked_cannot_exceed_capacity() -> None:
    with pytest.raises(ValidationError):
        NpcTrack(capacity=2, marked=3)


def test_track_capacity_is_bounded() -> None:
    with pytest.raises(ValidationError):
        NpcTrack(capacity=5, marked=0)


def test_tracks_default_to_unconfigured() -> None:
    tracks = NpcTracks()

    assert tracks.fatigue.capacity == 0
    assert tracks.morale.marked == 0

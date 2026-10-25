"""Component tests for ``editorial.Tracks``.

The control is read-only for players and locked documents, and a radio group
for the master: choosing a box sets that marked count without opening the
prose editor. Capacities are configured separately.
"""

import pytest

from backend.navigation import Option
from backend.npcs.schemas import NpcTrack, NpcTracks

pytestmark = pytest.mark.frontend


def _tracks(**overrides) -> NpcTracks:
    values = {
        "fatigue": NpcTrack(capacity=4, marked=2),
        "wounds": NpcTrack(capacity=2, marked=0),
        "wear": NpcTrack(capacity=3, marked=0),
        "morale": NpcTrack(capacity=4, marked=0),
    }
    values.update(overrides)
    return NpcTracks(**values)


def _mount(component, **overrides):
    props = {
        "subject": "Alpine",
        "tracks": _tracks(),
        "version": 2,
        "dom_id": "npc-tracks",
        "mark_url": "/worlds/w/npcs/n/tracks/mark",
        "capacity_url": "/worlds/w/npcs/n/tracks/capacity",
        "capacity_options": [
            Option(value=str(value), label=str(value)) for value in range(5)
        ],
        "can_manage": True,
        "locked": False,
    }
    props.update(overrides)
    return component.mount("editorial.Tracks", props=props)


def test_master_sees_boxes_with_the_current_marks(component):
    page = _mount(component)

    boxes = page.locator(".tracks__row").first.locator("input[type='radio']")
    assert boxes.count() == 4
    assert [boxes.nth(index).is_checked() for index in range(4)] == [
        False,
        True,
        False,
        False,
    ]
    assert page.locator(".tracks__row").first.locator(".tracks__mark--on").count() == 2
    assert page.locator(".tracks__label").first.inner_text() == "Fatica"


def test_choosing_a_box_sets_its_count(component):
    page = _mount(component)

    page.get_by_role("radio", name="Alpine, Fatica, casella 4 di 4").check()

    assert page.get_by_role("radio", name="Alpine, Fatica, casella 4 di 4").is_checked()
    assert not page.get_by_role(
        "radio", name="Alpine, Fatica, casella 2 di 4"
    ).is_checked()


def test_player_sees_read_only_tracks(component):
    page = _mount(component, can_manage=False)

    assert page.locator("input[type='radio']").count() == 0
    assert (
        page.locator(".tracks__boxes--readonly").first.get_attribute("aria-label")
        == "Fatica: 2 su 4"
    )


def test_locked_document_is_read_only_and_explains_why(component):
    page = _mount(component, locked=True)

    assert page.locator("input[type='radio']").count() == 0
    assert "Sblocca il documento" in page.locator(".tracks__hint").first.inner_text()


def test_phone_boxes_keep_the_touch_target(component):
    page = _mount(component)
    page.set_viewport_size({"width": 390, "height": 844})

    box = page.locator(".tracks__box").first.bounding_box()

    assert box is not None
    assert box["width"] >= 44
    assert box["height"] >= 44


def test_capacity_editor_offers_zero_to_four(component):
    page = _mount(component)
    page.locator(".tracks__config summary").click()

    options = page.locator("select[name='fatigue'] option")

    assert options.count() == 5
    assert [options.nth(index).get_attribute("value") for index in range(5)] == [
        "0",
        "1",
        "2",
        "3",
        "4",
    ]


def test_mark_form_carries_the_track_and_version(component):
    page = _mount(component)

    form = page.locator(".tracks__marks").first

    assert form.get_attribute("hx-post") == "/worlds/w/npcs/n/tracks/mark"
    assert form.locator("input[name='track']").get_attribute("value") == "fatigue"
    assert form.locator("input[name='expected_version']").get_attribute("value") == "2"


def test_unconfigured_tracks_explain_the_next_step(component):
    page = _mount(
        component,
        tracks=_tracks(
            fatigue=NpcTrack(capacity=0, marked=0),
            wounds=NpcTrack(capacity=0, marked=0),
            wear=NpcTrack(capacity=0, marked=0),
            morale=NpcTrack(capacity=0, marked=0),
        ),
    )

    assert (
        page.locator(".tracks__empty").inner_text() == "Nessun tracciato configurato."
    )
    assert page.locator(".tracks__config").count() == 1

"""Exercise the real Worlds app on the local harness scratch server."""

import re
import sys
import uuid
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

base = sys.argv[1].rstrip("/")
if (
    urlparse(base).hostname not in {"localhost", "127.0.0.1"}
    or urlparse(base).port == 8002
):
    raise SystemExit("Use the local harness scratch server, not the showcase.")
output = Path(sys.argv[2])
output.mkdir(exist_ok=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome")
    desktop = browser.new_page(viewport={"width": 1440, "height": 900})
    errors: list[str] = []
    desktop.on("pageerror", lambda error: errors.append(str(error)))
    desktop.goto(f"{base}/worlds?page=1")
    expect(desktop).to_have_url(re.compile("/login"))
    desktop.get_by_role("button", name="Accesso di sviluppo").click()
    expect(desktop.get_by_role("heading", name="I tuoi mondi")).to_be_visible()
    worlds = desktop.get_by_role("list", name="Mondi")
    result = desktop.request.get(f"{base}/api/worlds/").json()
    assert result["data"], "Seed the scratch database first."
    existing = result["data"][0]
    expect(worlds.get_by_role("listitem").first).to_be_visible()
    desktop.evaluate("document.fonts.ready")
    desktop.screenshot(path=output / "archive-desktop.png")

    search = desktop.get_by_role("searchbox")
    search.fill(existing["name"])
    expect(desktop).to_have_url(re.compile(r"[?&]q="))
    card = worlds.get_by_role("link", name=existing["name"], exact=True)
    card.click()
    expect(desktop).to_have_url(f"{base}/worlds/{existing['id']}")
    desktop.reload()
    expect(
        desktop.get_by_role("heading", name=existing["name"], exact=True)
    ).to_be_visible()
    desktop.go_back()
    expect(search).to_have_value(existing["name"])
    search.fill("")

    trigger = desktop.get_by_role("button", name="Nuovo mondo")
    trigger.click()
    dialog = desktop.get_by_role("dialog", name="Nuovo mondo")
    name = dialog.get_by_role("textbox", name="Nome", exact=True)
    expect(name).to_be_focused()
    editor = dialog.get_by_role("textbox", name="Descrizione (facoltativa)")
    expect(editor).to_be_visible()
    desktop.screenshot(path=output / "creation-desktop.png")
    original = dialog.bounding_box()
    name.fill(existing["name"])
    submit = dialog.get_by_role("button", name="Crea mondo")
    submit.click()
    expect(
        dialog.get_by_text("Hai già un mondo con questo nome nel tuo archivio.")
    ).to_be_visible()
    expect(submit).to_be_disabled()
    assert original == dialog.bounding_box()
    desktop.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    expect(trigger).to_be_focused()
    search.fill(existing["name"])
    expect(desktop).to_have_url(re.compile(r"[?&]q="))
    archive_url = desktop.url
    trigger.click()

    title = f"Porto delle Lanterne {uuid.uuid4().hex[:8]}"
    name.fill(title)
    editor.fill("# Il porto\nUna **campana**")
    expect(editor.locator(".md-heading")).to_have_text("Il porto")
    dialog.get_by_role("radio", name="Anteprima 2").check()
    dialog.get_by_role("button", name="Genera").click()
    expect(dialog.get_by_role("radio", name="Anteprima 2")).to_be_checked()

    def lose_response(route):
        assert route.fetch().status == 201
        route.abort()

    desktop.route("**/api/worlds/with-cover", lose_response, times=1)
    submit.click()
    expect(dialog.get_by_text("Creazione non riuscita. Riprova.")).to_be_visible()
    expect(name).to_have_value(title)
    submit.click()
    expect(dialog).to_have_count(0)
    expect(desktop.get_by_role("heading", name=title, exact=True)).to_be_visible()
    persisted = desktop.request.get(f"{base}/api/worlds/", params={"q": title}).json()
    assert persisted["total"] == 1
    saved = persisted["data"][0]
    world_url = f"{base}/worlds/{saved['id']}"
    expect(desktop).to_have_url(world_url)
    assert saved["description"].startswith("# Il porto")
    cover = desktop.request.get(f"{base}{saved['imageUrl']}")
    assert cover.ok and cover.headers["content-type"] == "image/png"
    desktop.go_back()
    expect(desktop).to_have_url(archive_url)
    expect(search).to_have_value(existing["name"])
    desktop.go_forward()
    expect(desktop).to_have_url(world_url)
    desktop.get_by_role("link", name="Tutti i mondi").click()
    expect(desktop).to_have_url(archive_url)
    search.fill("")
    worlds.get_by_role("link", name=title, exact=True).click()
    desktop.get_by_role("link", name="Crea personaggio").click()
    desktop.get_by_role("textbox", name="Nome").fill("Custode del porto")
    desktop.get_by_role("button", name="Salva").click()
    expect(desktop.get_by_role("heading", name="Custode del porto")).to_be_visible()
    characters = desktop.request.get(
        f"{base}/api/worlds/{saved['id']}/characters/"
    ).json()
    assert any(entry["name"] == "Custode del porto" for entry in characters["data"])
    assert not errors, errors

    phone = browser.new_page(
        viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True
    )
    phone.goto(f"{base}/worlds")
    phone.get_by_role("button", name="Accesso di sviluppo").tap()
    expect(phone.get_by_role("link", name=title)).to_be_visible()
    phone.evaluate("document.fonts.ready")
    assert phone.evaluate("document.documentElement.scrollWidth === innerWidth")
    phone.screenshot(path=output / "archive-phone.png")
    phone.get_by_role("button", name="Nuovo mondo").tap()
    dialog = phone.get_by_role("dialog", name="Nuovo mondo")
    expect(
        dialog.get_by_role("textbox", name="Descrizione (facoltativa)")
    ).to_be_visible()
    phone.screenshot(path=output / "creation-phone.png")
    dialog.get_by_role("button", name="Annulla").tap()
    expect(dialog).to_have_count(0)
    print("Worlds browser checks passed on desktop and phone.")

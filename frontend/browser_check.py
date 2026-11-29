"""Smoke-test the Worlds pilot and capture reference viewports."""

import sys
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

base_url = sys.argv[1].rstrip("/")
output = Path(sys.argv[2])
output.mkdir(exist_ok=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome")
    desktop = browser.new_page(viewport={"width": 1440, "height": 900})
    errors: list[str] = []
    desktop.on("pageerror", lambda error: errors.append(str(error)))
    desktop.goto(f"{base_url}/worlds")
    desktop.evaluate("document.fonts.ready")
    worlds = desktop.get_by_role("list", name="Mondi")
    expect(worlds.get_by_role("listitem")).to_have_count(12)
    desktop.screenshot(path=output / "archive-desktop.png", full_page=True)

    desktop.get_by_role("button", name="Pagina successiva").click()
    expect(desktop.get_by_text("13–24 di 26 mondi")).to_be_visible()
    search = desktop.get_by_role("searchbox")
    search.fill("fazioni")
    expect(worlds.get_by_role("listitem")).to_have_count(1)
    search.fill("senza risultati")
    expect(
        desktop.get_by_role("heading", name="Nessun mondo corrisponde alla ricerca")
    ).to_be_visible()
    desktop.get_by_role("button", name="Azzera ricerca").click()
    expect(worlds.get_by_role("listitem")).to_have_count(12)

    trigger = desktop.get_by_role("button", name="Nuovo mondo")
    trigger.click()
    dialog = desktop.get_by_role("dialog", name="Nuovo mondo")
    name = dialog.get_by_role("textbox", name="Nome", exact=True)
    expect(name).to_be_focused()
    editor = dialog.get_by_role("textbox", name="Descrizione (facoltativa)")
    expect(editor).to_be_visible()
    desktop.screenshot(path=output / "creation-desktop.png")
    original = dialog.bounding_box()
    name.fill("Il Boschetto di Smeraldo")
    expect(
        dialog.get_by_text("Hai già un mondo con questo nome nel tuo archivio.")
    ).to_be_visible()
    expect(dialog.get_by_role("button", name="Crea mondo")).to_be_disabled()
    assert original == dialog.bounding_box()
    desktop.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    expect(trigger).to_be_focused()

    trigger.click()
    expect(dialog).to_be_visible()
    desktop.locator(".veil").click(position={"x": 310, "y": 50})
    expect(dialog).to_have_count(0)
    trigger.click()
    expect(name).to_have_value("")
    name.fill("Porto delle Lanterne")
    editor.fill("# Il porto\nUna **campana**")
    expect(editor.locator(".md-heading")).to_have_text("Il porto")
    expect(editor).to_contain_text("**campana**")
    dialog.get_by_role("radio", name="Anteprima 2").check()
    cover = dialog.locator(".preview").nth(1).locator(".cover svg").inner_html()
    dialog.get_by_role("button", name="Genera").click()
    expect(dialog.get_by_role("radio", name="Anteprima 2")).to_be_checked()
    dialog.get_by_role("button", name="Crea mondo").click()
    expect(dialog.get_by_role("button", name="Creazione…")).to_be_disabled()
    expect(dialog).to_have_count(0)
    first = worlds.get_by_role("listitem").first
    expect(first.get_by_role("button", name="Porto delle Lanterne")).to_be_visible()
    assert first.locator("svg").inner_html() == cover
    first.get_by_role("button").click()
    expect(desktop.get_by_role("heading", name="Porto delle Lanterne")).to_be_visible()
    desktop.reload()
    expect(desktop.get_by_role("button", name="Porto delle Lanterne")).to_have_count(0)
    assert not errors, errors

    phone = browser.new_page(
        viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True
    )
    phone.goto(f"{base_url}/worlds")
    phone.evaluate("document.fonts.ready")
    assert phone.evaluate("document.documentElement.scrollWidth === innerWidth")
    phone.screenshot(path=output / "archive-phone.png")
    phone.get_by_role("button", name="Nuovo mondo").tap()
    dialog = phone.get_by_role("dialog", name="Nuovo mondo")
    expect(dialog).to_be_visible()
    expect(
        dialog.get_by_role("textbox", name="Descrizione (facoltativa)")
    ).to_be_visible()
    phone.screenshot(path=output / "creation-phone.png")
    dialog.get_by_role("button", name="Annulla").tap()
    expect(dialog).to_have_count(0)

    desktop.goto(f"{base_url}/worlds/123/characters")
    expect(
        desktop.get_by_role("heading", name="Pagina non disponibile")
    ).to_be_visible()
    print("Worlds pilot: desktop and phone checks passed.")

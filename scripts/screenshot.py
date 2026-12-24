"""Open the built app, run the simulation briefly and print a screenshot as base64."""
import base64
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1366, "height": 960})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto("http://localhost:4173")
    page.get_by_role("button", name="Continue without signing in").click()
    page.get_by_role("button", name="Start").click()
    page.get_by_label("Simulation speed").select_option("10")
    page.wait_for_function("document.body.innerText.includes('WARNING')", timeout=60000)
    page.get_by_role("button", name="Pause").click()
    page.wait_for_timeout(2000)
    image = base64.b64encode(page.screenshot(type="jpeg", quality=55, full_page=True)).decode()
    print("SHOT_BEGIN")
    for i in range(0, len(image), 2000):
        print("SHOT:" + image[i:i + 2000])
    print("PAGE_ERRORS", errors)
    assert not errors

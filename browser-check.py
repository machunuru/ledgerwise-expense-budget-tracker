"""Optional UI test: start an empty local server, install Playwright Chromium,
then run python browser-check.py. Do not run against a real expense database."""
import os
from playwright.sync_api import sync_playwright, expect
url=os.getenv("APP_URL","http://127.0.0.1:8080")
with sync_playwright() as p:
    options={"headless":True}
    if os.getenv("CHROMIUM_PATH"): options["executable_path"]=os.environ["CHROMIUM_PATH"]
    browser=p.chromium.launch(**options)
    page=browser.new_page(accept_downloads=True)
    page.goto(url)
    expect(page.get_by_role("heading",name="Expense overview")).to_be_visible()
    page.get_by_role("button",name="Add expense").click()
    page.get_by_label("Description",exact=True).fill("UI Test Grocery")
    page.get_by_label("Amount (₹)",exact=True).fill("100.10")
    page.get_by_role("button",name="Save expense").click()
    row=page.get_by_role("row").filter(has_text="UI Test Grocery")
    expect(row).to_be_visible()
    page.get_by_role("button",name="Edit UI Test Grocery").click()
    page.get_by_label("Amount (₹)",exact=True).fill("120.25")
    page.get_by_role("button",name="Save expense").click()
    expect(row.get_by_text("₹120.25")).to_be_visible()
    page.get_by_role("button",name="Set budget",exact=True).click()
    page.get_by_label("Category",exact=True).select_option("Food & groceries")
    page.get_by_label("Budget amount (₹)").fill("100")
    page.get_by_role("button",name="Save budget").click()
    expect(page.get_by_text("1 categories over budget")).to_be_visible()
    page.get_by_label("Search expenses").fill("not-present")
    expect(page.get_by_text("No matching expenses.",exact=False)).to_be_visible()
    page.get_by_role("button",name="Clear filters").click()
    expect(row).to_be_visible()
    with page.expect_download() as download:
        page.get_by_role("link",name="Export CSV").click()
    assert download.value.suggested_filename=="ledgerwise-expenses.csv"
    page.on("dialog",lambda d:d.accept())
    page.get_by_role("button",name="Delete UI Test Grocery").click()
    expect(row).to_have_count(0)
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    browser.close()
print("UI smoke test passed.")

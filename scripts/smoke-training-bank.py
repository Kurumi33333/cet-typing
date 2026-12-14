"""Production browser smoke. Run at repository root with Python Playwright.

npm run build && npm run preview -- --host 127.0.0.1 --port 4191
CET_BROWSER=/path/to/chromium python scripts/smoke-training-bank.py
"""
import json
import os
import re
import subprocess
import time


from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("CET_PREVIEW", "http://127.0.0.1:4191").rstrip("/")
KEY = "cet-typing:study-desk"
manifest = json.loads(subprocess.check_output(["npm", "run", "--silent", "bank", "--", "manifest"]))
by_id = {exercise["id"]: exercise for exercise in manifest["exercises"]}
stamp = int(time.time() * 1000)
counter = 0


def state(page):
    return page.evaluate("(key) => JSON.parse(localStorage.getItem(key)).round", KEY)


def seed(page, ids, group_id=None):
    global counter
    counter += 1
    round_state = {
        "id": f"smoke-{counter}", "day": "2026-12-14", "startedAt": stamp,
        "level": by_id[ids[0]]["level"], "cursor": 0,
        "entries": [{"id": id, "kind": "course"} for id in ids],
    }
    if group_id:
        round_state["groupId"] = group_id
    page.evaluate("""([key, round]) => localStorage.setItem(key, JSON.stringify({
        version: 1, finishedCourses: {}, round,
    }))""", [KEY, round_state])
    page.goto(f"{BASE}/study")
    expect(page.locator(".chinese-sentence")).to_have_text(by_id[ids[0]]["chinese"])


def write(page, answer, mobile=False):
    keyboard = page.get_by_role("group", name="英文直接输入键盘")
    input_ = page.get_by_role("textbox", name=re.compile("输入英文"))
    if not mobile:
        expect(input_).to_be_focused()
    for char in re.sub(r"[,.!?;:]", "", answer).lower():
        if not mobile:
            page.keyboard.press("Space" if char == " " else char)
        else:
            key = {" ": "空格 / 下一词", "-": "−"}.get(char, char)
            keyboard.get_by_role("button", name=key, exact=True).tap()
    # The one short answer with an approved full-word continuation is explicit.
    if answer == "improve my English":
        expect(page.locator("#practice-feedback")).to_contain_text("回车确认")
        if mobile:
            keyboard.get_by_role("button", name="Enter ↵").tap()
        else:
            page.keyboard.press("Enter")


def attempt(page, entries, mobile=False, group_id=None):
    seed(page, [id for id, _ in entries], group_id)
    for idx, (id, answer) in enumerate(entries):
        expect(page.locator(".chinese-sentence")).to_have_text(by_id[id]["chinese"])
        write(page, answer, mobile)
        page.wait_for_function(
            "([key, cursor]) => JSON.parse(localStorage.getItem(key)).round.cursor === cursor",
            arg=[KEY, idx + 1], timeout=2000,
        )
    expect(page.get_by_role("heading", name="这一轮练完了。")).to_be_visible()


with sync_playwright() as pw:
    options = {"executable_path": os.environ["CET_BROWSER"]} if "CET_BROWSER" in os.environ else {}
    browser = pw.chromium.launch(**options, args=["--no-sandbox"])
    desktop = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    page = desktop.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(BASE)
    expect(page.get_by_role("main")).to_be_visible()
    for group in manifest["groups"]:
        attempt(page, [(id, by_id[id]["english"]) for id in group["exerciseIds"]], group_id=group["id"])
        print(f"✓ {group['id']}: 5 canonical answers via physical keys", flush=True)
    variants = [
        (item["id"], alternative)
        for item in manifest["exercises"] for alternative in item["answers"][1:]
    ]
    for id, variant in variants:
        attempt(page, [(id, variant)])
    print(f"✓ {len(variants)} alternate answers for {len(set(id for id, _ in variants))} questions via physical keys", flush=True)
    assert not errors, errors
    desktop.close()

    context = browser.new_context(
        viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, reduced_motion="reduce",
    )
    phone = context.new_page()
    mobile_errors = []
    phone.on("pageerror", lambda error: mobile_errors.append(str(error)))
    phone.goto(BASE)
    for group_id in ["cet4-02-a", "cet6-01-a"]:
        group = next(group for group in manifest["groups"] if group["id"] == group_id)
        seed(phone, group["exerciseIds"], group_id)
        expect(phone.locator(".desk-context strong")).to_have_text(group["goal"])
        attempt(phone, [(id, by_id[id]["english"]) for id in group["exerciseIds"]], True, group_id)
        assert phone.evaluate("document.documentElement.scrollWidth <= innerWidth")
    for id, alternate in [("cet4-02-03", "take the bus"), ("cet4-02-05", "daily"),
                           ("cet4-04-09", "improve my English skills"), ("cet4-06-03", "tomorrow's plan")]:
        attempt(phone, [(id, alternate)], True)
    seed(phone, ["cet4-04-09"])
    keyboard = phone.get_by_role("group", name="英文直接输入键盘")
    for char in "improve my english ":
        keyboard.get_by_role("button", name="空格 / 下一词" if char == " " else char, exact=True).tap()
    expect(phone.locator(".slot-unit")).to_have_count(4)
    assert state(phone)["draft"]["active"] == 3, state(phone)
    phone.reload()
    expect(phone.locator(".slot-unit")).to_have_count(4)
    write(phone, "skills", True)
    expect(phone.get_by_role("heading", name="这一轮练完了。")).to_be_visible()
    assert not mobile_errors, mobile_errors
    print("✓ mobile keyboard: 2 complete groups, 4 variant paths, reload in extended alternate slot", flush=True)
    browser.close()

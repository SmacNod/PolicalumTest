import os
from pathlib import Path

from playwright.sync_api import sync_playwright


BASE_URL = os.getenv("ERP_URL", "http://127.0.0.1:4200")
OUTPUT = Path(os.getenv("ARTIFACT_DIR", Path(__file__).resolve().parents[1] / "test-results" / "responsive"))
PROFILES = [
    ("wearable-emulado", 320, 320),
    ("movil-compacto", 320, 640),
    ("movil-estandar", 390, 844),
    ("tablet-retrato", 768, 1024),
    ("laptop", 1366, 768),
    ("escritorio", 1920, 1080),
    ("ultrawide", 3440, 1440),
    ("tv-4k-emulado", 3840, 2160),
]
EXPERIENCE_PROFILES = [
    ("tv", 1920, 1080),
    ("wearable", 320, 320),
    ("kiosk", 1024, 768),
]

ADMIN = """
localStorage.setItem("auth_token", "responsive-smoke-token");
localStorage.setItem("user_data", JSON.stringify({
  id: "smoke-user",
  nombre: "Prueba Responsive",
  email: "responsive@local.test",
  rol: "ROLE_ADMIN",
  sedeId: "smoke-site",
  sedeNombre: "Sede de prueba"
}));
"""


def document_overflow(page):
    return page.evaluate(
        """() => Math.max(
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
          document.body.scrollWidth - document.documentElement.clientWidth
        )"""
    )


def capture_profile(page, name, width, height):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(f"{BASE_URL}/login", wait_until="domcontentloaded")
    page.wait_for_timeout(800)
    page.screenshot(path=OUTPUT / f"{name}-login.png", full_page=False)
    login_overflow = document_overflow(page)
    if login_overflow > 2:
        raise AssertionError(f"{name} login overflow: {login_overflow}px")

    page.add_init_script(ADMIN)
    page.goto(f"{BASE_URL}/modules/notificaciones", wait_until="domcontentloaded")
    page.wait_for_timeout(800)
    page.screenshot(path=OUTPUT / f"{name}-erp.png", full_page=False)
    shell_overflow = document_overflow(page)
    if shell_overflow > 2:
        raise AssertionError(f"{name} shell overflow: {shell_overflow}px")

    pos_overflow = None
    if name in {"movil-compacto", "movil-estandar", "tablet-retrato", "laptop"}:
        page.goto(f"{BASE_URL}/ventas/pos", wait_until="domcontentloaded")
        page.wait_for_timeout(800)
        page.screenshot(path=OUTPUT / f"{name}-pos.png", full_page=False)
        pos_overflow = document_overflow(page)
        if pos_overflow > 2:
            raise AssertionError(f"{name} POS overflow: {pos_overflow}px")
    print(
        f"PASS {name} {width}x{height} "
        f"login-overflow={login_overflow}px shell-overflow={shell_overflow}px "
        f"pos-overflow={pos_overflow if pos_overflow is not None else 'n/a'}"
    )


def capture_experience(page, mode, width, height):
    page.set_viewport_size({"width": width, "height": height})
    page.add_init_script(ADMIN)
    page.add_init_script(
        f"""localStorage.setItem("policalum_experience_mode", "{mode}");"""
    )
    page.goto(f"{BASE_URL}/modules/notificaciones", wait_until="domcontentloaded")
    page.wait_for_timeout(800)
    if page.evaluate("document.documentElement.dataset.experience") != mode:
        raise AssertionError(f"{mode} mode was not applied")
    reset = page.locator(".experience-reset")
    if not reset.is_visible():
        raise AssertionError(f"{mode} mode did not offer a return to standard mode")
    if mode == "tv":
        page.locator("body").press("Tab")
        page.keyboard.press("ArrowRight")
    page.screenshot(path=OUTPUT / f"mode-{mode}.png", full_page=False)
    overflow = document_overflow(page)
    if overflow > 2:
        raise AssertionError(f"{mode} mode overflow: {overflow}px")
    print(f"PASS mode-{mode} {width}x{height} overflow={overflow}px")


OUTPUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as playwright:
    executable = os.getenv("CHROME_PATH")
    if not executable:
        system_chrome = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
        if system_chrome.exists():
            executable = str(system_chrome)
    browser = playwright.chromium.launch(
        headless=True,
        **({"executable_path": executable} if executable else {}),
    )
    for name, width, height in PROFILES:
        context = browser.new_context(viewport={"width": width, "height": height})
        page = context.new_page()
        page.route("https://policalumtest.onrender.com/**", lambda route: route.abort())
        capture_profile(page, name, width, height)
        context.close()
    for mode, width, height in EXPERIENCE_PROFILES:
        context = browser.new_context(viewport={"width": width, "height": height})
        page = context.new_page()
        page.route("https://policalumtest.onrender.com/**", lambda route: route.abort())
        capture_experience(page, mode, width, height)
        context.close()
    browser.close()

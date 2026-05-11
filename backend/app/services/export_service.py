import asyncio
import uuid

import redis.asyncio as aioredis
from playwright.async_api import async_playwright

from app.config import settings
from app.services.redis_service import store_export_token


async def render_diagram(
    diagram_id: uuid.UUID,
    fmt: str,
    frontend_url: str,
    redis: aioredis.Redis,
) -> bytes:
    token = str(uuid.uuid4())
    await store_export_token(redis, token, str(diagram_id))

    render_url = f"{frontend_url}/export-render/{diagram_id}?token={token}"

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        page = await browser.new_page(viewport={"width": 1600, "height": 900})
        await page.goto(render_url, wait_until="networkidle", timeout=settings.EXPORT_TIMEOUT_SECONDS * 1000)

        if fmt == "png":
            data = await page.screenshot(full_page=False, type="png")
        elif fmt == "svg":
            svg_html = await page.eval_on_selector(".react-flow", "el => el.outerHTML")
            data = svg_html.encode()
        else:
            data = b""

        await browser.close()
        return data

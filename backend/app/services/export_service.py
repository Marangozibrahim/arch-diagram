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
        page = await browser.new_page(viewport={"width": 3200, "height": 1800}, device_scale_factor=2)
        await page.goto(render_url, wait_until="networkidle", timeout=settings.EXPORT_TIMEOUT_SECONDS * 1000)

        if fmt == "png":
            data = await page.screenshot(full_page=False, type="png")
        elif fmt == "svg":
            import base64
            png_bytes = await page.screenshot(full_page=False, type="png")
            b64 = base64.b64encode(png_bytes).decode()
            svg = (
                f'<svg xmlns="http://www.w3.org/2000/svg" '
                f'xmlns:xlink="http://www.w3.org/1999/xlink" '
                f'width="3200" height="1800">'
                f'<image href="data:image/png;base64,{b64}" '
                f'width="3200" height="1800"/>'
                f'</svg>'
            )
            data = svg.encode()
        else:
            data = b""

        await browser.close()
        return data

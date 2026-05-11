import json

import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.dependencies import get_db, get_redis
from app.schemas.export import ExportRequest
from app.services import diagram_service
from app.services.export_service import render_diagram

router = APIRouter(prefix="/api/export", tags=["export"])

_CONTENT_TYPES = {
    "png": "image/png",
    "svg": "image/svg+xml",
    "json": "application/json",
}


@router.post("")
async def export_diagram(
    payload: ExportRequest,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    diagram = await diagram_service.get_diagram(db, payload.diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")

    fmt = payload.format

    if fmt == "json":
        content = json.dumps(diagram.data, indent=2).encode()
        filename = f"diagram-{diagram.id}.json"
    else:
        content = await render_diagram(payload.diagram_id, fmt, settings.FRONTEND_URL, redis)
        filename = f"diagram-{diagram.id}.{fmt}"

    return Response(
        content=content,
        media_type=_CONTENT_TYPES[fmt],
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

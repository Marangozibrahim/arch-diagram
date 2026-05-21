import uuid

import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db, get_optional_user, get_redis, require_auth
from app.models.user import User
from app.schemas.diagram import DiagramCreate, DiagramOut, DiagramUpdate, DiagramVersionOut, ShareTokenOut
from app.services import diagram_service

router = APIRouter(prefix="/api/diagrams", tags=["diagrams"])


@router.get("", response_model=list[DiagramOut])
async def list_diagrams(
    limit: int = 20,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    return await diagram_service.list_diagrams(db, limit, offset, current_user)


@router.post("", response_model=DiagramOut, status_code=201)
async def create_diagram(
    payload: DiagramCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth),
):
    return await diagram_service.create_diagram(db, payload, user_id=current_user.id)


# Must be before /{diagram_id} to avoid route shadowing
@router.get("/share/{token}", response_model=DiagramOut)
async def get_diagram_by_share_token(
    token: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    from app.models.diagram_access import DiagramAccess
    from sqlalchemy import select
    result = await db.execute(
        select(DiagramAccess).where(DiagramAccess.token == token)
    )
    access = result.scalar_one_or_none()
    if not access:
        raise HTTPException(404, "Share link not found")
    diagram = await diagram_service.get_diagram(db, access.diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")
    return diagram


@router.get("/{diagram_id}", response_model=DiagramOut)
async def get_diagram(
    diagram_id: uuid.UUID,
    share_token: str | None = None,
    export_token: str | None = None,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
    current_user: User | None = Depends(get_optional_user),
):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")

    # Export token: short-lived Redis key grants read-only access without session.
    # Peek (don't consume) so React strict-mode double-invoke doesn't break it.
    if export_token:
        stored_id = await redis.get(f"export_token:{export_token}")
        if stored_id and stored_id == str(diagram_id):
            return diagram

    if not await diagram_service.check_diagram_access(db, diagram, current_user, share_token):
        raise HTTPException(403, "Access denied")
    return diagram


@router.put("/{diagram_id}", response_model=DiagramOut)
async def update_diagram(
    diagram_id: uuid.UUID,
    payload: DiagramUpdate,
    share_token: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")
    if not await diagram_service.check_diagram_access(db, diagram, current_user, share_token):
        raise HTTPException(403, "Access denied")
    return await diagram_service.update_diagram(db, diagram, payload)


@router.patch("/{diagram_id}", response_model=DiagramOut)
async def patch_diagram(
    diagram_id: uuid.UUID,
    payload: DiagramUpdate,
    share_token: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")
    if not await diagram_service.check_diagram_access(db, diagram, current_user, share_token):
        raise HTTPException(403, "Access denied")
    return await diagram_service.update_diagram(db, diagram, payload)


@router.delete("/{diagram_id}", status_code=204)
async def delete_diagram(
    diagram_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")
    if diagram.user_id is not None and (current_user is None or diagram.user_id != current_user.id):
        raise HTTPException(403, "Only the owner can delete this diagram")
    await diagram_service.delete_diagram(db, diagram)


@router.get("/{diagram_id}/versions", response_model=list[DiagramVersionOut])
async def list_versions(
    diagram_id: uuid.UUID,
    share_token: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")
    if not await diagram_service.check_diagram_access(db, diagram, current_user, share_token):
        raise HTTPException(403, "Access denied")
    return await diagram_service.list_versions(db, diagram_id)


@router.get("/{diagram_id}/versions/{version_num}", response_model=DiagramVersionOut)
async def get_version(
    diagram_id: uuid.UUID,
    version_num: int,
    share_token: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")
    if not await diagram_service.check_diagram_access(db, diagram, current_user, share_token):
        raise HTTPException(403, "Access denied")
    version = await diagram_service.get_version(db, diagram_id, version_num)
    if not version:
        raise HTTPException(404, "Version not found")
    return version


@router.get("/{diagram_id}/share", response_model=ShareTokenOut)
async def get_share_link(
    diagram_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth),
):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram or diagram.user_id != current_user.id:
        raise HTTPException(403, "Only the owner can manage share links")
    token = await diagram_service.get_share_token(db, diagram_id)
    return ShareTokenOut(token=str(token.token) if token else None, has_token=token is not None)


@router.post("/{diagram_id}/share", response_model=ShareTokenOut, status_code=201)
async def create_share_link(
    diagram_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth),
):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram or diagram.user_id != current_user.id:
        raise HTTPException(403, "Only the owner can create share links")
    access = await diagram_service.create_share_token(db, diagram, current_user)
    return ShareTokenOut(token=str(access.token), has_token=True)


@router.delete("/{diagram_id}/share", status_code=204)
async def revoke_share_link(
    diagram_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth),
):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram or diagram.user_id != current_user.id:
        raise HTTPException(403, "Only the owner can revoke share links")
    await diagram_service.revoke_share_token(db, diagram)

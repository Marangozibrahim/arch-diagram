import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db
from app.schemas.diagram import DiagramCreate, DiagramOut, DiagramUpdate, DiagramVersionOut
from app.services import diagram_service

router = APIRouter(prefix="/api/diagrams", tags=["diagrams"])


@router.get("", response_model=list[DiagramOut])
async def list_diagrams(limit: int = 20, offset: int = 0, db: AsyncSession = Depends(get_db)):
    return await diagram_service.list_diagrams(db, limit, offset)


@router.post("", response_model=DiagramOut, status_code=201)
async def create_diagram(payload: DiagramCreate, db: AsyncSession = Depends(get_db)):
    return await diagram_service.create_diagram(db, payload)


@router.get("/{diagram_id}", response_model=DiagramOut)
async def get_diagram(diagram_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")
    return diagram


@router.put("/{diagram_id}", response_model=DiagramOut)
async def update_diagram(diagram_id: uuid.UUID, payload: DiagramUpdate, db: AsyncSession = Depends(get_db)):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")
    return await diagram_service.update_diagram(db, diagram, payload)


@router.patch("/{diagram_id}", response_model=DiagramOut)
async def patch_diagram(diagram_id: uuid.UUID, payload: DiagramUpdate, db: AsyncSession = Depends(get_db)):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")
    return await diagram_service.update_diagram(db, diagram, payload)


@router.delete("/{diagram_id}", status_code=204)
async def delete_diagram(diagram_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    diagram = await diagram_service.get_diagram(db, diagram_id)
    if not diagram:
        raise HTTPException(404, "Diagram not found")
    await diagram_service.delete_diagram(db, diagram)


@router.get("/{diagram_id}/versions", response_model=list[DiagramVersionOut])
async def list_versions(diagram_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    return await diagram_service.list_versions(db, diagram_id)


@router.get("/{diagram_id}/versions/{version_num}", response_model=DiagramVersionOut)
async def get_version(diagram_id: uuid.UUID, version_num: int, db: AsyncSession = Depends(get_db)):
    version = await diagram_service.get_version(db, diagram_id, version_num)
    if not version:
        raise HTTPException(404, "Version not found")
    return version

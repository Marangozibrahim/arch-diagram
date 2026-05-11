import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.diagram import Diagram, DiagramVersion
from app.schemas.diagram import DiagramCreate, DiagramData, DiagramUpdate


async def list_diagrams(db: AsyncSession, limit: int = 20, offset: int = 0) -> list[Diagram]:
    result = await db.execute(
        select(Diagram)
        .where(Diagram.deleted_at.is_(None))
        .order_by(Diagram.updated_at.desc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.scalars().all())


async def get_diagram(db: AsyncSession, diagram_id: uuid.UUID) -> Diagram | None:
    result = await db.execute(
        select(Diagram).where(Diagram.id == diagram_id, Diagram.deleted_at.is_(None))
    )
    return result.scalar_one_or_none()


async def create_diagram(db: AsyncSession, payload: DiagramCreate) -> Diagram:
    diagram = Diagram(
        title=payload.title,
        description=payload.description,
        data=payload.data.model_dump(),
    )
    db.add(diagram)
    await db.commit()
    await db.refresh(diagram)
    return diagram


async def update_diagram(db: AsyncSession, diagram: Diagram, payload: DiagramUpdate) -> Diagram:
    await _snapshot(db, diagram)

    if payload.title is not None:
        diagram.title = payload.title
    if payload.description is not None:
        diagram.description = payload.description
    if payload.data is not None:
        diagram.data = payload.data.model_dump()
    if payload.thumbnail is not None:
        diagram.thumbnail = payload.thumbnail

    diagram.version += 1
    await db.commit()
    await db.refresh(diagram)
    return diagram


async def delete_diagram(db: AsyncSession, diagram: Diagram) -> None:
    from datetime import datetime, timezone
    diagram.deleted_at = datetime.now(timezone.utc)
    await db.commit()


async def list_versions(db: AsyncSession, diagram_id: uuid.UUID) -> list[DiagramVersion]:
    result = await db.execute(
        select(DiagramVersion)
        .where(DiagramVersion.diagram_id == diagram_id)
        .order_by(DiagramVersion.version_num.desc())
    )
    return list(result.scalars().all())


async def get_version(db: AsyncSession, diagram_id: uuid.UUID, version_num: int) -> DiagramVersion | None:
    result = await db.execute(
        select(DiagramVersion).where(
            DiagramVersion.diagram_id == diagram_id,
            DiagramVersion.version_num == version_num,
        )
    )
    return result.scalar_one_or_none()


async def _snapshot(db: AsyncSession, diagram: Diagram) -> None:
    snapshot = DiagramVersion(
        diagram_id=diagram.id,
        version_num=diagram.version,
        data=diagram.data,
    )
    db.add(snapshot)

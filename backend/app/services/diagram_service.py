import uuid

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.diagram import Diagram, DiagramVersion
from app.models.diagram_access import DiagramAccess
from app.models.user import User
from app.schemas.diagram import DiagramCreate, DiagramUpdate


async def list_diagrams(
    db: AsyncSession,
    limit: int = 20,
    offset: int = 0,
    current_user: User | None = None,
) -> list[Diagram]:
    base = Diagram.deleted_at.is_(None)
    if current_user:
        ownership = or_(Diagram.user_id.is_(None), Diagram.user_id == current_user.id)
    else:
        ownership = Diagram.user_id.is_(None)
    result = await db.execute(
        select(Diagram)
        .where(base, ownership)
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


async def check_diagram_access(
    db: AsyncSession,
    diagram: Diagram,
    current_user: User | None,
    share_token: str | None,
) -> bool:
    if diagram.user_id is None:
        return True
    if current_user and diagram.user_id == current_user.id:
        return True
    if share_token:
        try:
            token_uuid = uuid.UUID(share_token)
        except ValueError:
            return False
        result = await db.execute(
            select(DiagramAccess).where(
                DiagramAccess.diagram_id == diagram.id,
                DiagramAccess.token == token_uuid,
            )
        )
        return result.scalar_one_or_none() is not None
    return False


async def create_diagram(
    db: AsyncSession,
    payload: DiagramCreate,
    user_id: uuid.UUID | None = None,
) -> Diagram:
    diagram = Diagram(
        title=payload.title,
        description=payload.description,
        data=payload.data.model_dump(),
        user_id=user_id,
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


async def get_share_token(db: AsyncSession, diagram_id: uuid.UUID) -> DiagramAccess | None:
    result = await db.execute(
        select(DiagramAccess).where(DiagramAccess.diagram_id == diagram_id)
    )
    return result.scalar_one_or_none()


async def create_share_token(
    db: AsyncSession,
    diagram: Diagram,
    creator: User,
) -> DiagramAccess:
    existing = await get_share_token(db, diagram.id)
    if existing:
        await db.delete(existing)
        await db.flush()
    access = DiagramAccess(diagram_id=diagram.id, created_by=creator.id)
    db.add(access)
    await db.commit()
    await db.refresh(access)
    return access


async def revoke_share_token(db: AsyncSession, diagram: Diagram) -> None:
    existing = await get_share_token(db, diagram.id)
    if existing:
        await db.delete(existing)
        await db.commit()


async def _snapshot(db: AsyncSession, diagram: Diagram) -> None:
    snapshot = DiagramVersion(
        diagram_id=diagram.id,
        version_num=diagram.version,
        data=diagram.data,
    )
    db.add(snapshot)

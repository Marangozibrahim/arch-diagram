import uuid

import bcrypt
import redis.asyncio as aioredis
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.user import User

SESSION_PREFIX = "session:"


def hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())


async def create_user(db: AsyncSession, username: str, email: str, password: str) -> User:
    user = User(username=username, email=email.lower(), password_hash=hash_password(password))
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def get_user_by_identifier(db: AsyncSession, identifier: str) -> User | None:
    if "@" in identifier:
        clause = User.email == identifier.lower().strip()
    else:
        clause = User.username == identifier
    result = await db.execute(select(User).where(clause))
    return result.scalar_one_or_none()


async def get_user_by_id(db: AsyncSession, user_id: uuid.UUID) -> User | None:
    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalar_one_or_none()


async def create_session(redis: aioredis.Redis, user_id: uuid.UUID) -> str:
    session_id = str(uuid.uuid4())
    await redis.setex(
        f"{SESSION_PREFIX}{session_id}",
        settings.SESSION_TTL_SECONDS,
        str(user_id),
    )
    return session_id


async def get_session(redis: aioredis.Redis, session_id: str) -> uuid.UUID | None:
    raw = await redis.get(f"{SESSION_PREFIX}{session_id}")
    if raw is None:
        return None
    return uuid.UUID(raw if isinstance(raw, str) else raw.decode())


async def delete_session(redis: aioredis.Redis, session_id: str) -> None:
    await redis.delete(f"{SESSION_PREFIX}{session_id}")

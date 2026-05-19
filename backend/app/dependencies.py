import uuid
from typing import AsyncGenerator

import redis.asyncio as aioredis
from fastapi import Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db.session import async_session_factory

COOKIE_NAME = "session_id"


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with async_session_factory() as session:
        yield session


async def get_redis(request: Request) -> aioredis.Redis:
    return request.app.state.redis


async def rate_limit(request: Request, redis: aioredis.Redis = Depends(get_redis)) -> None:
    client_ip = request.client.host if request.client else "unknown"
    key = f"rl:{client_ip}"
    count = await redis.incr(key)
    if count == 1:
        await redis.expire(key, 60)
    if count > settings.RATE_LIMIT_REQUESTS_PER_MINUTE:
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Try again in a minute.")


async def get_current_user(
    request: Request,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    from app.models.user import User
    from app.services.auth_service import get_session, get_user_by_id

    session_id = request.cookies.get(COOKIE_NAME)
    if not session_id:
        return None
    user_id = await get_session(redis, session_id)
    if not user_id:
        return None
    return await get_user_by_id(db, user_id)


async def require_auth(user=Depends(get_current_user)):
    if user is None:
        raise HTTPException(status_code=401, detail="Authentication required")
    return user


async def get_optional_user(user=Depends(get_current_user)):
    return user

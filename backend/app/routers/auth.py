import asyncio

import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.dependencies import COOKIE_NAME, get_db, get_redis, require_auth
from app.schemas.auth import LoginRequest, RegisterRequest, UserResponse
from app.services import auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])

_COOKIE_KWARGS = dict(
    key=COOKIE_NAME,
    httponly=True,
    samesite="lax",
    secure=settings.SESSION_COOKIE_SECURE,
    max_age=settings.SESSION_TTL_SECONDS,
    path="/",
)


@router.post("/register", response_model=UserResponse, status_code=201)
async def register(
    payload: RegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    if await auth_service.get_user_by_identifier(db, payload.username):
        raise HTTPException(409, "Username already taken")
    if await auth_service.get_user_by_identifier(db, payload.email):
        raise HTTPException(409, "Email already registered")
    user = await auth_service.create_user(db, payload.username, payload.email, payload.password)
    return user


@router.post("/login")
async def login(
    payload: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
):
    user = await auth_service.get_user_by_identifier(db, payload.identifier)
    # Always run verify to prevent timing attacks (even when user is None)
    dummy_hash = "$2b$12$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
    hash_to_check = user.password_hash if user else dummy_hash
    valid = await asyncio.to_thread(auth_service.verify_password, payload.password, hash_to_check)
    if not valid or user is None:
        raise HTTPException(401, "Invalid username or password")

    session_id = await auth_service.create_session(redis, user.id)
    response.set_cookie(value=session_id, **_COOKIE_KWARGS)
    return {"user": UserResponse.model_validate(user)}


@router.post("/logout", status_code=204)
async def logout(
    request: Request,
    response: Response,
    redis: aioredis.Redis = Depends(get_redis),
):
    session_id = request.cookies.get(COOKIE_NAME)
    if session_id:
        await auth_service.delete_session(redis, session_id)
    response.delete_cookie(key=COOKIE_NAME, path="/")


@router.get("/me", response_model=UserResponse)
async def me(user=Depends(require_auth)):
    return user

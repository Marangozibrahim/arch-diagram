import hashlib

import redis.asyncio as aioredis


def prompt_cache_key(prompt: str) -> str:
    digest = hashlib.sha256(prompt.encode()).hexdigest()
    return f"ai_cache:{digest}"


async def get_cached_generation(redis: aioredis.Redis, prompt: str) -> str | None:
    return await redis.get(prompt_cache_key(prompt))


async def set_cached_generation(redis: aioredis.Redis, prompt: str, value: str, ttl: int = 300) -> None:
    await redis.setex(prompt_cache_key(prompt), ttl, value)


async def store_export_token(redis: aioredis.Redis, token: str, diagram_id: str, ttl: int = 120) -> None:
    await redis.setex(f"export_token:{token}", ttl, diagram_id)


async def consume_export_token(redis: aioredis.Redis, token: str) -> str | None:
    key = f"export_token:{token}"
    value = await redis.get(key)
    if value:
        await redis.delete(key)
    return value

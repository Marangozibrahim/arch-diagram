import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_redis, rate_limit
from app.schemas.ai import GenerateRequest, GenerateResponse
from app.services.ai_service import generate_diagram

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/generate", response_model=GenerateResponse, dependencies=[Depends(rate_limit)])
async def generate(payload: GenerateRequest, redis: aioredis.Redis = Depends(get_redis)):
    try:
        return await generate_diagram(payload.prompt, payload.existing_diagram, redis)
    except ValueError as e:
        raise HTTPException(422, detail=str(e))
    except Exception as e:
        raise HTTPException(500, detail=f"Generation failed: {str(e)}")

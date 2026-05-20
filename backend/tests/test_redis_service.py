import hashlib

import pytest

from app.services.redis_service import (
    consume_export_token,
    get_cached_generation,
    prompt_cache_key,
    set_cached_generation,
    store_export_token,
)


# ---------------------------------------------------------------------------
# prompt_cache_key (sync, pure)
# ---------------------------------------------------------------------------

def test_prompt_cache_key_is_sha256():
    prompt = "hello world"
    expected = "ai_cache:" + hashlib.sha256(prompt.encode()).hexdigest()
    assert prompt_cache_key(prompt) == expected


def test_prompt_cache_key_length():
    key = prompt_cache_key("anything")
    # "ai_cache:" prefix (9) + SHA256 hex (64)
    assert len(key) == 9 + 64


def test_prompt_cache_key_deterministic():
    assert prompt_cache_key("same") == prompt_cache_key("same")


def test_prompt_cache_key_differs_on_different_prompts():
    assert prompt_cache_key("foo") != prompt_cache_key("bar")


def test_prompt_cache_key_empty_string():
    # Empty string is a valid prompt — should not raise
    key = prompt_cache_key("")
    assert key.startswith("ai_cache:")


# ---------------------------------------------------------------------------
# get_cached_generation
# ---------------------------------------------------------------------------

async def test_get_cached_generation_hit(mock_redis):
    mock_redis.get.return_value = "cached_value"
    result = await get_cached_generation(mock_redis, "my prompt")
    assert result == "cached_value"
    mock_redis.get.assert_called_once_with(prompt_cache_key("my prompt"))


async def test_get_cached_generation_miss(mock_redis):
    mock_redis.get.return_value = None
    result = await get_cached_generation(mock_redis, "missing prompt")
    assert result is None


async def test_get_cached_generation_uses_correct_key(mock_redis):
    mock_redis.get.return_value = None
    await get_cached_generation(mock_redis, "test")
    mock_redis.get.assert_called_once_with(prompt_cache_key("test"))


# ---------------------------------------------------------------------------
# set_cached_generation
# ---------------------------------------------------------------------------

async def test_set_cached_generation_default_ttl(mock_redis):
    await set_cached_generation(mock_redis, "prompt", "value")
    mock_redis.setex.assert_called_once_with(prompt_cache_key("prompt"), 300, "value")


async def test_set_cached_generation_custom_ttl(mock_redis):
    await set_cached_generation(mock_redis, "prompt", "value", ttl=60)
    mock_redis.setex.assert_called_once_with(prompt_cache_key("prompt"), 60, "value")


async def test_set_cached_generation_stores_value(mock_redis):
    await set_cached_generation(mock_redis, "p", "my_data")
    args = mock_redis.setex.call_args[0]
    assert args[2] == "my_data"


# ---------------------------------------------------------------------------
# store_export_token
# ---------------------------------------------------------------------------

async def test_store_export_token_correct_key(mock_redis):
    await store_export_token(mock_redis, "tok123", "diag-uuid-1")
    mock_redis.setex.assert_called_once_with("export_token:tok123", 120, "diag-uuid-1")


async def test_store_export_token_default_ttl(mock_redis):
    await store_export_token(mock_redis, "tok", "diag")
    args = mock_redis.setex.call_args[0]
    assert args[1] == 120


async def test_store_export_token_custom_ttl(mock_redis):
    await store_export_token(mock_redis, "tok", "diag", ttl=60)
    args = mock_redis.setex.call_args[0]
    assert args[1] == 60


async def test_store_export_token_stores_diagram_id(mock_redis):
    await store_export_token(mock_redis, "tok", "my-diagram-id")
    args = mock_redis.setex.call_args[0]
    assert args[2] == "my-diagram-id"


# ---------------------------------------------------------------------------
# consume_export_token
# ---------------------------------------------------------------------------

async def test_consume_export_token_exists(mock_redis):
    mock_redis.get.return_value = "diag-uuid-1"
    result = await consume_export_token(mock_redis, "tok123")
    assert result == "diag-uuid-1"
    mock_redis.delete.assert_called_once_with("export_token:tok123")


async def test_consume_export_token_not_found(mock_redis):
    mock_redis.get.return_value = None
    result = await consume_export_token(mock_redis, "tok123")
    assert result is None
    mock_redis.delete.assert_not_called()


async def test_consume_export_token_key_format(mock_redis):
    mock_redis.get.return_value = None
    await consume_export_token(mock_redis, "mytoken")
    mock_redis.get.assert_called_once_with("export_token:mytoken")


async def test_consume_export_token_delete_uses_same_key(mock_redis):
    mock_redis.get.return_value = "some-diagram"
    await consume_export_token(mock_redis, "tok")
    mock_redis.delete.assert_called_once_with("export_token:tok")


async def test_consume_export_token_returns_value_before_delete(mock_redis):
    # Value is returned even after deletion (delete is a side effect, not in-place)
    mock_redis.get.return_value = "diagram-abc"
    result = await consume_export_token(mock_redis, "tok")
    assert result == "diagram-abc"

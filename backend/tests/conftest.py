import os
import uuid
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

# Must set env vars before any app import — prevents Settings validation
# failure and anthropic.Anthropic() crash at module level in ai_service.py
os.environ.setdefault("ANTHROPIC_API_KEY", "test-key-placeholder")
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://fake:fake@localhost/fake")
os.environ.setdefault("REDIS_URL", "redis://localhost:6379")


@pytest.fixture
def mock_redis():
    return AsyncMock()


@pytest.fixture
def mock_db():
    db = AsyncMock(spec=AsyncSession)
    result = MagicMock()
    db.execute.return_value = result
    # Sensible defaults — override per test as needed
    result.scalar_one_or_none.return_value = None
    result.scalars.return_value.all.return_value = []
    return db, result


# ---------------------------------------------------------------------------
# ORM-like object factories using SimpleNamespace.
# SQLAlchemy descriptors on mapped classes reject __new__ + attribute setting
# without a proper _sa_instance_state. SimpleNamespace gives plain objects
# that quack like ORM instances for all the attribute reads our services do.
# ---------------------------------------------------------------------------

def make_user(**kwargs):
    return SimpleNamespace(
        id=kwargs.get("id", uuid.uuid4()),
        username=kwargs.get("username", "testuser"),
        email=kwargs.get("email", "test@example.com"),
        password_hash=kwargs.get("password_hash", "hashed"),
        created_at=datetime.now(timezone.utc),
    )


def make_diagram(**kwargs):
    return SimpleNamespace(
        id=kwargs.get("id", uuid.uuid4()),
        title=kwargs.get("title", "Test Diagram"),
        description=kwargs.get("description", None),
        data=kwargs.get("data", {"nodes": [], "edges": []}),
        thumbnail=kwargs.get("thumbnail", None),
        version=kwargs.get("version", 1),
        user_id=kwargs.get("user_id", None),
        deleted_at=kwargs.get("deleted_at", None),
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )


def make_diagram_access(**kwargs):
    return SimpleNamespace(
        id=kwargs.get("id", uuid.uuid4()),
        diagram_id=kwargs.get("diagram_id", uuid.uuid4()),
        token=kwargs.get("token", uuid.uuid4()),
        created_at=datetime.now(timezone.utc),
        created_by=kwargs.get("created_by", None),
    )


def make_version(**kwargs):
    return SimpleNamespace(
        id=kwargs.get("id", uuid.uuid4()),
        diagram_id=kwargs.get("diagram_id", uuid.uuid4()),
        version_num=kwargs.get("version_num", 1),
        data=kwargs.get("data", {"nodes": [], "edges": []}),
        snapshot_at=datetime.now(timezone.utc),
    )

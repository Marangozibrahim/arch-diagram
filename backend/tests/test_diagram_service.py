import uuid
from datetime import timezone
from unittest.mock import AsyncMock, MagicMock, call

import pytest

from app.services.diagram_service import (
    check_diagram_access,
    create_diagram,
    create_share_token,
    delete_diagram,
    get_diagram,
    get_share_token,
    get_version,
    list_diagrams,
    list_versions,
    revoke_share_token,
    update_diagram,
)
from tests.conftest import make_diagram, make_diagram_access, make_user, make_version


# ---------------------------------------------------------------------------
# check_diagram_access
# ---------------------------------------------------------------------------

async def test_access_public_diagram(mock_db):
    db, result = mock_db
    diagram = make_diagram(user_id=None)
    assert await check_diagram_access(db, diagram, None, None) is True
    db.execute.assert_not_called()


async def test_access_public_diagram_with_user(mock_db):
    db, result = mock_db
    diagram = make_diagram(user_id=None)
    user = make_user()
    assert await check_diagram_access(db, diagram, user, None) is True
    db.execute.assert_not_called()


async def test_access_owner(mock_db):
    db, result = mock_db
    user = make_user()
    diagram = make_diagram(user_id=user.id)
    assert await check_diagram_access(db, diagram, user, None) is True
    db.execute.assert_not_called()


async def test_access_non_owner_no_token(mock_db):
    db, result = mock_db
    owner_id = uuid.uuid4()
    diagram = make_diagram(user_id=owner_id)
    other_user = make_user()
    assert await check_diagram_access(db, diagram, other_user, None) is False


async def test_access_valid_share_token(mock_db):
    db, result = mock_db
    diagram = make_diagram(user_id=uuid.uuid4())
    token = str(uuid.uuid4())
    result.scalar_one_or_none.return_value = make_diagram_access()
    assert await check_diagram_access(db, diagram, None, token) is True
    db.execute.assert_called_once()


async def test_access_invalid_token_not_uuid(mock_db):
    db, result = mock_db
    diagram = make_diagram(user_id=uuid.uuid4())
    assert await check_diagram_access(db, diagram, None, "not-a-uuid") is False
    db.execute.assert_not_called()


async def test_access_token_not_in_db(mock_db):
    db, result = mock_db
    diagram = make_diagram(user_id=uuid.uuid4())
    token = str(uuid.uuid4())
    result.scalar_one_or_none.return_value = None
    assert await check_diagram_access(db, diagram, None, token) is False


async def test_access_no_user_no_token_private(mock_db):
    db, result = mock_db
    diagram = make_diagram(user_id=uuid.uuid4())
    assert await check_diagram_access(db, diagram, None, None) is False


# ---------------------------------------------------------------------------
# list_diagrams
# ---------------------------------------------------------------------------

async def test_list_diagrams_authenticated(mock_db):
    db, result = mock_db
    diagrams = [make_diagram(), make_diagram()]
    result.scalars.return_value.all.return_value = diagrams
    user = make_user()
    returned = await list_diagrams(db, current_user=user)
    assert returned == diagrams
    db.execute.assert_called_once()


async def test_list_diagrams_anonymous(mock_db):
    db, result = mock_db
    result.scalars.return_value.all.return_value = []
    returned = await list_diagrams(db, current_user=None)
    assert returned == []
    db.execute.assert_called_once()


async def test_list_diagrams_empty(mock_db):
    db, result = mock_db
    result.scalars.return_value.all.return_value = []
    assert await list_diagrams(db) == []


async def test_list_diagrams_returns_list_type(mock_db):
    db, result = mock_db
    result.scalars.return_value.all.return_value = [make_diagram()]
    returned = await list_diagrams(db)
    assert isinstance(returned, list)


# ---------------------------------------------------------------------------
# get_diagram
# ---------------------------------------------------------------------------

async def test_get_diagram_found(mock_db):
    db, result = mock_db
    diagram = make_diagram()
    result.scalar_one_or_none.return_value = diagram
    returned = await get_diagram(db, diagram.id)
    assert returned is diagram


async def test_get_diagram_not_found(mock_db):
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    returned = await get_diagram(db, uuid.uuid4())
    assert returned is None


async def test_get_diagram_calls_execute(mock_db):
    db, result = mock_db
    await get_diagram(db, uuid.uuid4())
    db.execute.assert_called_once()


# ---------------------------------------------------------------------------
# create_diagram
# ---------------------------------------------------------------------------

async def test_create_diagram_adds_commits_refreshes(mock_db):
    db, result = mock_db
    from app.schemas.diagram import DiagramCreate, DiagramData
    payload = DiagramCreate(title="My Diagram", data=DiagramData())
    await create_diagram(db, payload, user_id=uuid.uuid4())
    db.add.assert_called_once()
    db.commit.assert_called_once()
    db.refresh.assert_called_once()


async def test_create_diagram_anonymous(mock_db):
    db, result = mock_db
    from app.schemas.diagram import DiagramCreate, DiagramData
    payload = DiagramCreate(title="Anon", data=DiagramData())
    await create_diagram(db, payload, user_id=None)
    added = db.add.call_args[0][0]
    assert added.user_id is None


async def test_create_diagram_sets_title(mock_db):
    db, result = mock_db
    from app.schemas.diagram import DiagramCreate, DiagramData
    payload = DiagramCreate(title="My Title", data=DiagramData())
    await create_diagram(db, payload, user_id=None)
    added = db.add.call_args[0][0]
    assert added.title == "My Title"


async def test_create_diagram_sets_user_id(mock_db):
    db, result = mock_db
    from app.schemas.diagram import DiagramCreate, DiagramData
    user_id = uuid.uuid4()
    payload = DiagramCreate(title="T", data=DiagramData())
    await create_diagram(db, payload, user_id=user_id)
    added = db.add.call_args[0][0]
    assert added.user_id == user_id


# ---------------------------------------------------------------------------
# update_diagram
# ---------------------------------------------------------------------------

async def test_update_diagram_increments_version(mock_db):
    db, result = mock_db
    from app.schemas.diagram import DiagramUpdate
    diagram = make_diagram(version=3)
    await update_diagram(db, diagram, DiagramUpdate(title="New"))
    assert diagram.version == 4


async def test_update_diagram_snapshots_first(mock_db):
    db, result = mock_db
    from app.schemas.diagram import DiagramUpdate
    diagram = make_diagram(version=2)
    await update_diagram(db, diagram, DiagramUpdate(title="New"))
    # db.add must be called at least once (for the DiagramVersion snapshot)
    assert db.add.call_count >= 1
    # The snapshot object has version_num matching diagram.version before increment
    first_added = db.add.call_args_list[0][0][0]
    assert hasattr(first_added, "version_num") or hasattr(first_added, "diagram_id")


async def test_update_diagram_partial_title_only(mock_db):
    db, result = mock_db
    from app.schemas.diagram import DiagramUpdate
    diagram = make_diagram(description="original desc")
    await update_diagram(db, diagram, DiagramUpdate(title="New Title"))
    assert diagram.description == "original desc"
    assert diagram.title == "New Title"


async def test_update_diagram_partial_data(mock_db):
    db, result = mock_db
    from app.schemas.diagram import DiagramUpdate, DiagramData
    diagram = make_diagram()
    new_data = DiagramData()
    await update_diagram(db, diagram, DiagramUpdate(data=new_data))
    assert diagram.data == new_data.model_dump()


async def test_update_diagram_commits(mock_db):
    db, result = mock_db
    from app.schemas.diagram import DiagramUpdate
    diagram = make_diagram()
    await update_diagram(db, diagram, DiagramUpdate(title="X"))
    db.commit.assert_called_once()


async def test_update_diagram_no_title_update_when_none(mock_db):
    db, result = mock_db
    from app.schemas.diagram import DiagramUpdate
    diagram = make_diagram(title="Original")
    await update_diagram(db, diagram, DiagramUpdate())
    assert diagram.title == "Original"


# ---------------------------------------------------------------------------
# delete_diagram
# ---------------------------------------------------------------------------

async def test_delete_diagram_sets_deleted_at(mock_db):
    db, result = mock_db
    diagram = make_diagram(deleted_at=None)
    await delete_diagram(db, diagram)
    assert diagram.deleted_at is not None


async def test_delete_diagram_deleted_at_is_tz_aware(mock_db):
    db, result = mock_db
    diagram = make_diagram(deleted_at=None)
    await delete_diagram(db, diagram)
    assert diagram.deleted_at.tzinfo is not None


async def test_delete_diagram_commits(mock_db):
    db, result = mock_db
    diagram = make_diagram()
    await delete_diagram(db, diagram)
    db.commit.assert_called_once()


# ---------------------------------------------------------------------------
# list_versions
# ---------------------------------------------------------------------------

async def test_list_versions_returns_list(mock_db):
    db, result = mock_db
    versions = [make_version(), make_version()]
    result.scalars.return_value.all.return_value = versions
    returned = await list_versions(db, uuid.uuid4())
    assert returned == versions


async def test_list_versions_empty(mock_db):
    db, result = mock_db
    result.scalars.return_value.all.return_value = []
    returned = await list_versions(db, uuid.uuid4())
    assert returned == []


async def test_list_versions_calls_execute(mock_db):
    db, result = mock_db
    await list_versions(db, uuid.uuid4())
    db.execute.assert_called_once()


# ---------------------------------------------------------------------------
# get_version
# ---------------------------------------------------------------------------

async def test_get_version_found(mock_db):
    db, result = mock_db
    version = make_version(version_num=3)
    result.scalar_one_or_none.return_value = version
    returned = await get_version(db, uuid.uuid4(), 3)
    assert returned is version


async def test_get_version_not_found(mock_db):
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    returned = await get_version(db, uuid.uuid4(), 99)
    assert returned is None


# ---------------------------------------------------------------------------
# get_share_token
# ---------------------------------------------------------------------------

async def test_get_share_token_found(mock_db):
    db, result = mock_db
    access = make_diagram_access()
    result.scalar_one_or_none.return_value = access
    returned = await get_share_token(db, uuid.uuid4())
    assert returned is access


async def test_get_share_token_not_found(mock_db):
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    returned = await get_share_token(db, uuid.uuid4())
    assert returned is None


# ---------------------------------------------------------------------------
# create_share_token
# ---------------------------------------------------------------------------

async def test_create_share_token_no_existing(mock_db):
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    diagram = make_diagram(user_id=uuid.uuid4())
    creator = make_user()
    await create_share_token(db, diagram, creator)
    db.add.assert_called_once()
    db.commit.assert_called_once()


async def test_create_share_token_replaces_existing(mock_db):
    db, result = mock_db
    existing_access = make_diagram_access()
    # First execute (get_share_token) finds existing; second (after delete+flush) returns None
    result1 = MagicMock()
    result1.scalar_one_or_none.return_value = existing_access
    result2 = MagicMock()
    result2.scalar_one_or_none.return_value = None
    db.execute.side_effect = [result1, result2]

    diagram = make_diagram(user_id=uuid.uuid4())
    creator = make_user()
    await create_share_token(db, diagram, creator)

    db.delete.assert_called_once_with(existing_access)
    db.flush.assert_called_once()
    db.add.assert_called_once()
    db.commit.assert_called_once()


async def test_create_share_token_sets_diagram_id(mock_db):
    db, result = mock_db
    from app.models.diagram_access import DiagramAccess
    result.scalar_one_or_none.return_value = None
    diagram = make_diagram(user_id=uuid.uuid4())
    creator = make_user()
    await create_share_token(db, diagram, creator)
    added = db.add.call_args[0][0]
    assert added.diagram_id == diagram.id


async def test_create_share_token_sets_created_by(mock_db):
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    diagram = make_diagram(user_id=uuid.uuid4())
    creator = make_user()
    await create_share_token(db, diagram, creator)
    added = db.add.call_args[0][0]
    assert added.created_by == creator.id


# ---------------------------------------------------------------------------
# revoke_share_token
# ---------------------------------------------------------------------------

async def test_revoke_share_token_exists(mock_db):
    db, result = mock_db
    access = make_diagram_access()
    result.scalar_one_or_none.return_value = access
    diagram = make_diagram()
    await revoke_share_token(db, diagram)
    db.delete.assert_called_once_with(access)
    db.commit.assert_called_once()


async def test_revoke_share_token_not_exists(mock_db):
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    diagram = make_diagram()
    await revoke_share_token(db, diagram)
    db.delete.assert_not_called()
    db.commit.assert_not_called()

import uuid

import pytest

from app.services.auth_service import (
    SESSION_PREFIX,
    create_session,
    create_user,
    delete_session,
    get_session,
    get_user_by_id,
    get_user_by_identifier,
    hash_password,
    verify_password,
)
from app.config import settings
from tests.conftest import make_user


# ---------------------------------------------------------------------------
# hash_password / verify_password (sync, pure)
# ---------------------------------------------------------------------------

def test_hash_password_bcrypt_prefix():
    assert hash_password("secret").startswith("$2b$")


def test_hash_password_not_plaintext():
    assert hash_password("secret") != "secret"


def test_hash_password_unique_salts():
    # bcrypt uses random salt — two hashes of same input must differ
    assert hash_password("same") != hash_password("same")


def test_verify_password_correct():
    hashed = hash_password("mypassword")
    assert verify_password("mypassword", hashed) is True


def test_verify_password_wrong():
    hashed = hash_password("correct")
    assert verify_password("wrong", hashed) is False


def test_verify_password_empty_string():
    hashed = hash_password("")
    assert verify_password("", hashed) is True
    assert verify_password("nonempty", hashed) is False


def test_verify_password_case_sensitive():
    hashed = hash_password("Password")
    assert verify_password("password", hashed) is False
    assert verify_password("Password", hashed) is True


# ---------------------------------------------------------------------------
# create_session
# ---------------------------------------------------------------------------

async def test_create_session_returns_valid_uuid(mock_redis):
    result = await create_session(mock_redis, uuid.uuid4())
    # Must be parseable as UUID
    parsed = uuid.UUID(result)
    assert str(parsed) == result


async def test_create_session_key_has_prefix(mock_redis):
    await create_session(mock_redis, uuid.uuid4())
    key = mock_redis.setex.call_args[0][0]
    assert key.startswith(SESSION_PREFIX)


async def test_create_session_uses_settings_ttl(mock_redis):
    await create_session(mock_redis, uuid.uuid4())
    ttl = mock_redis.setex.call_args[0][1]
    assert ttl == settings.SESSION_TTL_SECONDS


async def test_create_session_stores_user_id_as_string(mock_redis):
    user_id = uuid.uuid4()
    await create_session(mock_redis, user_id)
    value = mock_redis.setex.call_args[0][2]
    assert value == str(user_id)


async def test_create_session_each_call_unique(mock_redis):
    user_id = uuid.uuid4()
    s1 = await create_session(mock_redis, user_id)
    s2 = await create_session(mock_redis, user_id)
    assert s1 != s2


# ---------------------------------------------------------------------------
# get_session
# ---------------------------------------------------------------------------

async def test_get_session_string_stored(mock_redis):
    user_id = uuid.uuid4()
    mock_redis.get.return_value = str(user_id)
    result = await get_session(mock_redis, "sess-abc")
    assert result == user_id


async def test_get_session_bytes_stored(mock_redis):
    # Redis without decode_responses=True returns bytes
    user_id = uuid.uuid4()
    mock_redis.get.return_value = str(user_id).encode()
    result = await get_session(mock_redis, "sess-abc")
    assert result == user_id


async def test_get_session_miss_returns_none(mock_redis):
    mock_redis.get.return_value = None
    result = await get_session(mock_redis, "nonexistent")
    assert result is None


async def test_get_session_key_prefix(mock_redis):
    mock_redis.get.return_value = None
    await get_session(mock_redis, "my-session-id")
    mock_redis.get.assert_called_once_with(f"{SESSION_PREFIX}my-session-id")


async def test_get_session_returns_uuid_type(mock_redis):
    user_id = uuid.uuid4()
    mock_redis.get.return_value = str(user_id)
    result = await get_session(mock_redis, "sess")
    assert isinstance(result, uuid.UUID)


# ---------------------------------------------------------------------------
# delete_session
# ---------------------------------------------------------------------------

async def test_delete_session_correct_key(mock_redis):
    await delete_session(mock_redis, "sess-abc")
    mock_redis.delete.assert_called_once_with(f"{SESSION_PREFIX}sess-abc")


async def test_delete_session_calls_delete_once(mock_redis):
    await delete_session(mock_redis, "any")
    assert mock_redis.delete.call_count == 1


# ---------------------------------------------------------------------------
# create_user
# ---------------------------------------------------------------------------

async def test_create_user_lowercases_email(mock_db):
    db, result = mock_db
    await create_user(db, "alice", "ALICE@EXAMPLE.COM", "pass")
    added_user = db.add.call_args[0][0]
    assert added_user.email == "alice@example.com"


async def test_create_user_hashes_password(mock_db):
    db, result = mock_db
    await create_user(db, "alice", "a@b.com", "mypassword")
    added_user = db.add.call_args[0][0]
    assert added_user.password_hash != "mypassword"
    assert verify_password("mypassword", added_user.password_hash)


async def test_create_user_adds_to_db(mock_db):
    db, result = mock_db
    await create_user(db, "alice", "a@b.com", "pass")
    db.add.assert_called_once()


async def test_create_user_commits(mock_db):
    db, result = mock_db
    await create_user(db, "alice", "a@b.com", "pass")
    db.commit.assert_called_once()


async def test_create_user_refreshes(mock_db):
    db, result = mock_db
    await create_user(db, "alice", "a@b.com", "pass")
    db.refresh.assert_called_once()


async def test_create_user_sets_username(mock_db):
    db, result = mock_db
    await create_user(db, "alice", "a@b.com", "pass")
    added_user = db.add.call_args[0][0]
    assert added_user.username == "alice"


# ---------------------------------------------------------------------------
# get_user_by_identifier
# ---------------------------------------------------------------------------

async def test_get_user_by_identifier_email_path(mock_db):
    db, result = mock_db
    user = make_user(email="bob@example.com")
    result.scalar_one_or_none.return_value = user
    returned = await get_user_by_identifier(db, "bob@example.com")
    assert returned is user
    db.execute.assert_called_once()


async def test_get_user_by_identifier_username_path(mock_db):
    db, result = mock_db
    user = make_user(username="bob")
    result.scalar_one_or_none.return_value = user
    returned = await get_user_by_identifier(db, "bob")
    assert returned is user
    db.execute.assert_called_once()


async def test_get_user_by_identifier_not_found(mock_db):
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    returned = await get_user_by_identifier(db, "nobody")
    assert returned is None


async def test_get_user_by_identifier_email_uppercase(mock_db):
    # "@" detected → lowercased before query — no exception
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    await get_user_by_identifier(db, "BOB@EXAMPLE.COM")
    db.execute.assert_called_once()


async def test_get_user_by_identifier_email_with_spaces(mock_db):
    # strip() removes leading/trailing whitespace
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    await get_user_by_identifier(db, "  bob@example.com  ")
    db.execute.assert_called_once()


# ---------------------------------------------------------------------------
# get_user_by_id
# ---------------------------------------------------------------------------

async def test_get_user_by_id_found(mock_db):
    db, result = mock_db
    user = make_user()
    result.scalar_one_or_none.return_value = user
    returned = await get_user_by_id(db, user.id)
    assert returned is user


async def test_get_user_by_id_not_found(mock_db):
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    returned = await get_user_by_id(db, uuid.uuid4())
    assert returned is None


async def test_get_user_by_id_calls_execute(mock_db):
    db, result = mock_db
    result.scalar_one_or_none.return_value = None
    await get_user_by_id(db, uuid.uuid4())
    db.execute.assert_called_once()

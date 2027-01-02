"""Password hashing and opaque bearer-session validation."""

import base64
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.public_models import AdminPermissionGrant, AuthSession, User
from app.db.session import get_session

SESSION_LIFETIME = timedelta(hours=12)
_HASH_SCHEME = "pbkdf2_sha256"
_HASH_ITERATIONS = 600_000
_DUMMY_SALT = b"auth-timing-dummy"
_DUMMY_DIGEST = hashlib.pbkdf2_hmac(
    "sha256", b"not-a-real-password", _DUMMY_SALT, _HASH_ITERATIONS
)
_bearer = HTTPBearer(auto_error=False)


def _encode_bytes(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode("ascii").rstrip("=")


def _decode_bytes(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, _HASH_ITERATIONS)
    return f"{_HASH_SCHEME}${_HASH_ITERATIONS}${_encode_bytes(salt)}${_encode_bytes(digest)}"


def verify_password(password: str, encoded_hash: str) -> bool:
    try:
        scheme, iterations_value, salt_value, digest_value = encoded_hash.split("$", 3)
        iterations = int(iterations_value)
        if scheme != _HASH_SCHEME or not 100_000 <= iterations <= 2_000_000:
            raise ValueError("Unsupported password hash")
        salt = _decode_bytes(salt_value)
        expected = _decode_bytes(digest_value)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        actual = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), _DUMMY_SALT, _HASH_ITERATIONS
        )
        hmac.compare_digest(actual, _DUMMY_DIGEST)
        return False


def hash_access_token(token: str) -> bytes:
    return hashlib.sha256(token.encode("utf-8")).digest()


def get_current_session(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_session)],
) -> AuthSession:
    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication is required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    now = datetime.now(timezone.utc)
    statement = (
        select(AuthSession)
        .join(User, User.id == AuthSession.user_id)
        .where(
            AuthSession.token_hash == hash_access_token(credentials.credentials),
            AuthSession.revoked_at.is_(None),
            AuthSession.expires_at > now,
            User.status == "active",
        )
    )
    auth_session = session.scalar(statement)
    if auth_session is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return auth_session


def get_current_user(
    auth_session: Annotated[AuthSession, Depends(get_current_session)],
    session: Annotated[Session, Depends(get_session)],
) -> User:
    user = session.get(User, auth_session.user_id)
    if user is None or user.status != "active":
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def require_admin_permission(permission_key: str):
    def permission_dependency(
        user: Annotated[User, Depends(get_current_user)],
        session: Annotated[Session, Depends(get_session)],
    ) -> User:
        grant = session.scalar(
            select(AdminPermissionGrant.id).where(
                AdminPermissionGrant.user_id == user.id,
                AdminPermissionGrant.permission_key == permission_key,
                AdminPermissionGrant.revoked_at.is_(None),
            )
        )
        if grant is None:
            raise HTTPException(status_code=403, detail="This administrator permission is required")
        return user

    return permission_dependency

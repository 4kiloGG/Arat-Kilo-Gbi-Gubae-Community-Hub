"""Bearer session creation and revocation."""

import secrets
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.security import (
    SESSION_LIFETIME,
    get_current_session,
    hash_access_token,
    verify_password,
)
from app.db.public_models import AuthSession, User
from app.db.session import get_session

router = APIRouter(tags=["Authentication"])


class SessionCredentials(BaseModel):
    model_config = ConfigDict(extra="forbid")

    phone: str = Field(pattern=r"^\+[1-9]\d{1,14}$")
    password: str = Field(min_length=1, max_length=1024)


class SessionResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    access_token: str = Field(serialization_alias="accessToken")
    token_type: str = Field(default="Bearer", serialization_alias="tokenType")
    expires_at: datetime = Field(serialization_alias="expiresAt")


@router.post(
    "/auth/sessions",
    response_model=SessionResponse,
    status_code=status.HTTP_201_CREATED,
    operation_id="createSession",
)
def create_session(
    credentials: SessionCredentials,
    session: Annotated[Session, Depends(get_session)],
) -> SessionResponse:
    user = session.scalar(select(User).where(User.phone == credentials.phone))
    valid_password = verify_password(
        credentials.password,
        user.password_hash if user is not None else "",
    )
    if user is None or user.status != "active" or not valid_password:
        raise HTTPException(status_code=401, detail="Phone number or password is incorrect")

    token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    expires_at = now + SESSION_LIFETIME
    session.add(
        AuthSession(
            token_hash=hash_access_token(token),
            user_id=user.id,
            created_at=now,
            expires_at=expires_at,
        )
    )
    user.last_login_at = now
    session.commit()
    return SessionResponse(access_token=token, expires_at=expires_at)


@router.delete(
    "/auth/sessions/current",
    status_code=status.HTTP_204_NO_CONTENT,
    operation_id="revokeCurrentSession",
)
def revoke_current_session(
    auth_session: Annotated[AuthSession, Depends(get_current_session)],
    session: Annotated[Session, Depends(get_session)],
) -> Response:
    auth_session.revoked_at = datetime.now(timezone.utc)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

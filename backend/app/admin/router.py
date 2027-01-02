"""Administrator dashboard and explicit permission-grant APIs."""

from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.auth.security import get_current_user, require_admin_permission
from app.db.public_models import ADMIN_PERMISSION_KEYS, AdminPermissionGrant, User
from app.db.session import get_session

router = APIRouter(prefix="/admin", tags=["Staff"])
SUPER_ADMIN_PERMISSION = "admin.permissions.manage"
PAGE_SIZE_MAX = 100
BIGINT_MAX = 9_223_372_036_854_775_807

PERMISSION_LABELS = {
    "volunteering.manage": "Volunteering",
    "hymns.manage": "Hymns and songs",
    "case_reports.manage": "Case reports",
    "programs.manage": "Programs",
    "hawaryat.manage": "Hawaryat and families",
    "bible_study.manage": "Bible study",
    "gallery.manage": "Gallery",
    "media_kfl.manage": "Media KFL",
    SUPER_ADMIN_PERMISSION: "Administrator access management",
}


class AdminModule(BaseModel):
    key: str
    label: str


class AdminDashboardResponse(BaseModel):
    user_id: str = Field(serialization_alias="userId")
    full_name: str = Field(serialization_alias="fullName")
    modules: list[AdminModule]


class AdminPermissionResponse(BaseModel):
    key: str
    label: str


class AdminUserResponse(BaseModel):
    id: str
    full_name: str = Field(serialization_alias="fullName")
    phone: str


class AdminUserPage(BaseModel):
    items: list[AdminUserResponse]
    page: int
    page_size: int = Field(serialization_alias="pageSize")
    total: int


class PermissionGrantResponse(BaseModel):
    id: str
    user_id: str = Field(serialization_alias="userId")
    permission_key: str = Field(serialization_alias="permissionKey")
    granted_by: str = Field(serialization_alias="grantedBy")
    granted_at: datetime = Field(serialization_alias="grantedAt")


def _require_super_admin():
    return Depends(require_admin_permission(SUPER_ADMIN_PERMISSION))


@router.get("/dashboard", response_model=AdminDashboardResponse, operation_id="getAdminDashboard")
def get_admin_dashboard(
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> AdminDashboardResponse:
    grants = session.scalars(
        select(AdminPermissionGrant.permission_key)
        .where(
            AdminPermissionGrant.user_id == user.id,
            AdminPermissionGrant.revoked_at.is_(None),
        )
        .order_by(AdminPermissionGrant.permission_key)
    ).all()
    if not grants:
        raise HTTPException(status_code=403, detail="Administrator access has not been assigned")
    return AdminDashboardResponse(
        user_id=str(user.id),
        full_name=user.full_name,
        modules=[
            AdminModule(key=key, label=PERMISSION_LABELS[key])
            for key in grants
            if key in PERMISSION_LABELS
        ],
    )


@router.get(
    "/permissions/catalog",
    response_model=list[AdminPermissionResponse],
    operation_id="listAdminPermissionCatalog",
)
def list_permission_catalog(
    _user: Annotated[User, _require_super_admin()],
) -> list[AdminPermissionResponse]:
    return [
        AdminPermissionResponse(key=key, label=PERMISSION_LABELS[key])
        for key in ADMIN_PERMISSION_KEYS
    ]


@router.get(
    "/users",
    response_model=AdminUserPage,
    operation_id="listAdminEligibleUsers",
)
def list_admin_eligible_users(
    _user: Annotated[User, _require_super_admin()],
    session: Annotated[Session, Depends(get_session)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=PAGE_SIZE_MAX)] = 20,
    search: Annotated[str | None, Query(min_length=1, max_length=100)] = None,
) -> AdminUserPage:
    filters = [User.status == "active", User.consented_at.is_not(None)]
    if search:
        pattern = f"%{search}%"
        filters.append((User.full_name.ilike(pattern)) | (User.phone.ilike(pattern)))

    total = session.scalar(select(func.count()).select_from(User).where(*filters)) or 0
    users = session.scalars(
        select(User)
        .where(*filters)
        .order_by(User.full_name, User.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return AdminUserPage(
        items=[
            AdminUserResponse(id=str(user.id), full_name=user.full_name, phone=user.phone)
            for user in users
        ],
        page=page,
        page_size=page_size,
        total=total,
    )


@router.get(
    "/users/{userId}/permissions",
    response_model=list[PermissionGrantResponse],
    operation_id="listUserAdminPermissions",
)
def list_user_permissions(
    user_id: Annotated[int, Path(alias="userId", gt=0, le=BIGINT_MAX)],
    _user: Annotated[User, _require_super_admin()],
    session: Annotated[Session, Depends(get_session)],
) -> list[PermissionGrantResponse]:
    if session.get(User, user_id) is None:
        raise HTTPException(status_code=404, detail="User not found")
    grants = session.scalars(
        select(AdminPermissionGrant)
        .where(
            AdminPermissionGrant.user_id == user_id,
            AdminPermissionGrant.revoked_at.is_(None),
        )
        .order_by(AdminPermissionGrant.permission_key)
    ).all()
    return [
        PermissionGrantResponse(
            id=str(grant.id),
            user_id=str(grant.user_id),
            permission_key=grant.permission_key,
            granted_by=str(grant.granted_by),
            granted_at=grant.granted_at,
        )
        for grant in grants
    ]


@router.put(
    "/users/{userId}/permissions/{permissionKey}",
    response_model=PermissionGrantResponse,
    status_code=status.HTTP_200_OK,
    operation_id="grantUserAdminPermission",
)
def grant_user_permission(
    user_id: Annotated[int, Path(alias="userId", gt=0, le=BIGINT_MAX)],
    permission_key: Annotated[str, Path(alias="permissionKey")],
    user: Annotated[User, _require_super_admin()],
    session: Annotated[Session, Depends(get_session)],
) -> PermissionGrantResponse:
    if permission_key not in PERMISSION_LABELS:
        raise HTTPException(status_code=422, detail="Unknown administrator permission")
    target = session.get(User, user_id)
    if target is None or target.status != "active" or target.consented_at is None:
        raise HTTPException(status_code=404, detail="Active user not found")

    _serialize_permission_changes(session)
    grant = session.scalar(
        select(AdminPermissionGrant).where(
            AdminPermissionGrant.user_id == user_id,
            AdminPermissionGrant.permission_key == permission_key,
            AdminPermissionGrant.revoked_at.is_(None),
        )
    )
    if grant is None:
        grant = AdminPermissionGrant(
            user_id=user_id,
            permission_key=permission_key,
            granted_by=user.id,
        )
        session.add(grant)
        session.flush()
    session.commit()
    return PermissionGrantResponse(
        id=str(grant.id),
        user_id=str(grant.user_id),
        permission_key=grant.permission_key,
        granted_by=str(grant.granted_by),
        granted_at=grant.granted_at,
    )


@router.delete(
    "/users/{userId}/permissions/{permissionKey}",
    status_code=status.HTTP_204_NO_CONTENT,
    operation_id="revokeUserAdminPermission",
)
def revoke_user_permission(
    user_id: Annotated[int, Path(alias="userId", gt=0, le=BIGINT_MAX)],
    permission_key: Annotated[str, Path(alias="permissionKey")],
    user: Annotated[User, _require_super_admin()],
    session: Annotated[Session, Depends(get_session)],
) -> None:
    if permission_key not in PERMISSION_LABELS:
        raise HTTPException(status_code=422, detail="Unknown administrator permission")

    _serialize_permission_changes(session)
    grant = session.scalar(
        select(AdminPermissionGrant).where(
            AdminPermissionGrant.user_id == user_id,
            AdminPermissionGrant.permission_key == permission_key,
            AdminPermissionGrant.revoked_at.is_(None),
        )
    )
    if grant is None:
        raise HTTPException(status_code=404, detail="Active permission grant not found")

    if permission_key == SUPER_ADMIN_PERMISSION:
        active_super_admins = session.scalar(
            select(func.count())
            .select_from(AdminPermissionGrant)
            .where(
                AdminPermissionGrant.permission_key == SUPER_ADMIN_PERMISSION,
                AdminPermissionGrant.revoked_at.is_(None),
            )
        )
        if active_super_admins <= 1:
            raise HTTPException(
                status_code=409,
                detail="The last Super Admin permission cannot be revoked",
            )

    grant.revoked_at = datetime.now(timezone.utc)
    grant.revoked_by = user.id
    session.commit()
    return None


def _serialize_permission_changes(session: Session) -> None:
    if session.get_bind().dialect.name == "postgresql":
        session.execute(text("SELECT pg_advisory_xact_lock(73104, 1)"))

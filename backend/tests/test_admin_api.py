from datetime import datetime, timezone

from app.db.public_models import AdminPermissionGrant


SUPER_ADMIN = "admin.permissions.manage"


def grant_permission(session_factory, user_id, permission_key, granted_by):
    with session_factory() as session:
        session.add(
            AdminPermissionGrant(
                user_id=user_id,
                permission_key=permission_key,
                granted_by=granted_by,
                granted_at=datetime.now(timezone.utc),
            )
        )
        session.commit()


def test_dashboard_returns_only_explicitly_granted_modules(
    api_client, session_factory, user_factory, session_token_factory
):
    user_id = user_factory("+251911000003", "Volunteer Admin")
    grant_permission(session_factory, user_id, "volunteering.manage", user_id)
    token = session_token_factory(user_id)

    response = api_client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["userId"] == str(user_id)
    assert response.json()["modules"] == [
        {"key": "volunteering.manage", "label": "Volunteering"}
    ]


def test_super_admin_can_grant_and_revoke_permissions(
    api_client, session_factory, user_factory, session_token_factory
):
    super_admin_id = user_factory("+251911000004", "Super Admin")
    target_id = user_factory("+251911000005", "Hymns Admin")
    grant_permission(session_factory, super_admin_id, SUPER_ADMIN, super_admin_id)
    token = session_token_factory(super_admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    catalog = api_client.get("/api/v1/admin/permissions/catalog", headers=headers)
    grant = api_client.put(
        f"/api/v1/admin/users/{target_id}/permissions/hymns.manage",
        headers=headers,
    )
    dashboard = api_client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {session_token_factory(target_id)}"},
    )
    revoke = api_client.delete(
        f"/api/v1/admin/users/{target_id}/permissions/hymns.manage",
        headers=headers,
    )
    after_revoke = api_client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {session_token_factory(target_id)}"},
    )

    assert catalog.status_code == 200
    assert any(item["key"] == "volunteering.manage" for item in catalog.json())
    assert grant.status_code == 200
    assert grant.json()["permissionKey"] == "hymns.manage"
    assert dashboard.status_code == 200
    assert dashboard.json()["modules"] == [{"key": "hymns.manage", "label": "Hymns and songs"}]
    assert revoke.status_code == 204
    assert after_revoke.status_code == 403


def test_super_admin_can_search_only_active_consented_users(
    api_client, session_factory, user_factory, session_token_factory
):
    super_admin_id = user_factory("+251911000014", "Super Admin")
    eligible_id = user_factory("+251911000015", "Eligible Volunteer")
    user_factory("+251911000016", "Pending Volunteer", status="pending")
    grant_permission(session_factory, super_admin_id, SUPER_ADMIN, super_admin_id)
    token = session_token_factory(super_admin_id)

    response = api_client.get(
        "/api/v1/admin/users?search=Volunteer&page=1&pageSize=10",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"] == [
        {
            "id": str(eligible_id),
            "fullName": "Eligible Volunteer",
            "phone": "+251911000015",
        }
    ]


def test_only_super_admin_can_grant_permissions(
    api_client, user_factory, session_token_factory
):
    regular_admin_id = user_factory("+251911000006", "Regular Admin")
    token = session_token_factory(regular_admin_id)

    response = api_client.put(
        f"/api/v1/admin/users/{regular_admin_id}/permissions/gallery.manage",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_permission_management_does_not_grant_content_access(
    api_client, session_factory, user_factory, session_token_factory
):
    super_admin_id = user_factory("+251911000011", "Permission Admin")
    grant_permission(session_factory, super_admin_id, SUPER_ADMIN, super_admin_id)
    token = session_token_factory(super_admin_id)

    dashboard = api_client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )
    content_access = api_client.get(
        "/api/v1/admin/volunteer-opportunities",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert dashboard.status_code == 200
    assert dashboard.json()["modules"] == [
        {"key": SUPER_ADMIN, "label": "Administrator access management"}
    ]
    assert content_access.status_code == 403


def test_last_super_admin_permission_cannot_be_revoked(
    api_client, session_factory, user_factory, session_token_factory
):
    super_admin_id = user_factory("+251911000007", "Only Super Admin")
    grant_permission(session_factory, super_admin_id, SUPER_ADMIN, super_admin_id)
    token = session_token_factory(super_admin_id)

    response = api_client.delete(
        f"/api/v1/admin/users/{super_admin_id}/permissions/{SUPER_ADMIN}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 409
    assert "last Super Admin" in response.json()["detail"]

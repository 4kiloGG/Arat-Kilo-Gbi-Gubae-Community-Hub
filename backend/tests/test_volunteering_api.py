from datetime import datetime, timezone

from app.db.public_models import (
    AdminPermissionGrant,
    Division,
    VolunteerOpportunity,
)


def create_division(session_factory):
    with session_factory() as session:
        division = Division(slug="volunteering-test", name_am="በጎ አድራጎት")
        session.add(division)
        session.flush()
        division_id = division.id
        session.commit()
    return division_id


def create_opportunity(
    session_factory,
    division_id,
    title,
    status="open",
    urgent=False,
    capacity=None,
):
    with session_factory() as session:
        opportunity = VolunteerOpportunity(
            division_id=division_id,
            title=title,
            is_urgent=urgent,
            status=status,
            capacity=capacity,
        )
        session.add(opportunity)
        session.flush()
        opportunity_id = opportunity.id
        session.commit()
    return opportunity_id


def test_public_opportunities_are_open_only_and_paginated(api_client, session_factory):
    division_id = create_division(session_factory)
    create_opportunity(session_factory, division_id, "Urgent opportunity", urgent=True)
    create_opportunity(session_factory, division_id, "Another urgent opportunity", urgent=True)
    create_opportunity(session_factory, division_id, "Another opportunity")
    create_opportunity(session_factory, division_id, "Closed opportunity", status="closed")

    default_response = api_client.get(
        "/api/v1/volunteer-opportunities?page=1&pageSize=1"
    )
    response = api_client.get(
        "/api/v1/volunteer-opportunities?page=1&pageSize=1&urgentOnly=false"
    )

    assert default_response.status_code == 200
    assert default_response.json()["total"] == 2
    assert default_response.json()["urgentTotal"] == 2
    assert response.status_code == 200
    assert response.json()["total"] == 3
    assert response.json()["urgentTotal"] == 2
    assert response.json()["pageSize"] == 1
    assert len(response.json()["items"]) == 1
    assert response.json()["items"][0]["urgent"] is True
    assert response.json()["items"][0]["status"] == "open"


def test_member_can_sign_up_once_and_capacity_is_enforced(
    api_client, session_factory, user_factory, session_token_factory
):
    division_id = create_division(session_factory)
    opportunity_id = create_opportunity(
        session_factory, division_id, "Limited opportunity", capacity=1
    )
    first_user_id = user_factory("+251911000008", "First Member")
    second_user_id = user_factory("+251911000009", "Second Member")
    first_token = session_token_factory(first_user_id)
    second_token = session_token_factory(second_user_id)

    first_signup = api_client.post(
        f"/api/v1/volunteer-opportunities/{opportunity_id}/signups",
        headers={"Authorization": f"Bearer {first_token}"},
    )
    duplicate_signup = api_client.post(
        f"/api/v1/volunteer-opportunities/{opportunity_id}/signups",
        headers={"Authorization": f"Bearer {first_token}"},
    )
    full_signup = api_client.post(
        f"/api/v1/volunteer-opportunities/{opportunity_id}/signups",
        headers={"Authorization": f"Bearer {second_token}"},
    )

    assert first_signup.status_code == 201
    assert first_signup.json()["userId"] == str(first_user_id)
    assert duplicate_signup.status_code == 409
    assert full_signup.status_code == 409


def test_volunteer_management_requires_permission_and_can_update_opportunity(
    api_client, session_factory, user_factory, session_token_factory
):
    division_id = create_division(session_factory)
    opportunity_id = create_opportunity(session_factory, division_id, "Draft opportunity")
    admin_id = user_factory("+251911000010", "Volunteer Manager")
    token = session_token_factory(admin_id)
    headers = {"Authorization": f"Bearer {token}"}

    denied = api_client.get("/api/v1/admin/volunteer-opportunities", headers=headers)
    with session_factory() as session:
        session.add(
            AdminPermissionGrant(
                user_id=admin_id,
                permission_key="volunteering.manage",
                granted_by=admin_id,
                granted_at=datetime.now(timezone.utc),
            )
        )
        session.commit()

    allowed = api_client.get("/api/v1/admin/volunteer-opportunities", headers=headers)
    updated = api_client.patch(
        f"/api/v1/admin/volunteer-opportunities/{opportunity_id}",
        headers=headers,
        json={"urgent": True, "status": "closed"},
    )
    public = api_client.get("/api/v1/volunteer-opportunities")

    assert denied.status_code == 403
    assert allowed.status_code == 200
    assert allowed.json()["total"] == 1
    assert updated.status_code == 200
    assert updated.json()["urgent"] is True
    assert updated.json()["status"] == "closed"
    assert public.json()["total"] == 0


def test_volunteer_manager_can_create_opportunity_and_view_signups(
    api_client, session_factory, user_factory, session_token_factory
):
    division_id = create_division(session_factory)
    admin_id = user_factory("+251911000012", "Volunteer Manager")
    member_id = user_factory("+251911000013", "Volunteer Member")
    with session_factory() as session:
        session.add(
            AdminPermissionGrant(
                user_id=admin_id,
                permission_key="volunteering.manage",
                granted_by=admin_id,
                granted_at=datetime.now(timezone.utc),
            )
        )
        session.commit()
    admin_token = session_token_factory(admin_id)
    member_token = session_token_factory(member_id)

    created = api_client.post(
        "/api/v1/admin/volunteer-opportunities",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "divisionId": str(division_id),
            "title": "Help prepare the community meal",
            "startsAt": "2027-01-10T08:30:00+03:00",
            "urgent": True,
        },
    )
    assert created.status_code == 201
    opportunity_id = created.json()["id"]
    signup = api_client.post(
        f"/api/v1/volunteer-opportunities/{opportunity_id}/signups",
        headers={"Authorization": f"Bearer {member_token}"},
    )
    signups = api_client.get(
        f"/api/v1/admin/volunteer-opportunities/{opportunity_id}/signups",
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    starts_at = created.json()["startsAt"]
    assert starts_at.endswith("Z") or starts_at.endswith("+00:00")
    assert signup.status_code == 201
    assert signups.status_code == 200
    assert signups.json()["total"] == 1
    assert signups.json()["items"][0]["fullName"] == "Volunteer Member"


def test_signup_requires_authentication(api_client, session_factory):
    division_id = create_division(session_factory)
    opportunity_id = create_opportunity(session_factory, division_id, "Open opportunity")

    response = api_client.post(
        f"/api/v1/volunteer-opportunities/{opportunity_id}/signups"
    )

    assert response.status_code == 401

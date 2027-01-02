def test_active_member_can_create_and_revoke_bearer_session(api_client, user_factory):
    user_factory("+251911000001", "Member One")

    response = api_client.post(
        "/api/v1/auth/sessions",
        json={"phone": "+251911000001", "password": "correct horse battery staple"},
    )

    assert response.status_code == 201
    session = response.json()
    assert session["tokenType"] == "Bearer"
    assert session["accessToken"]
    assert session["expiresAt"]

    headers = {"Authorization": f"Bearer {session['accessToken']}"}
    assert api_client.get("/api/v1/admin/dashboard", headers=headers).status_code == 403
    assert api_client.delete("/api/v1/auth/sessions/current", headers=headers).status_code == 204
    assert api_client.get("/api/v1/admin/dashboard", headers=headers).status_code == 401


def test_login_rejects_invalid_credentials_and_inactive_users(api_client, user_factory):
    user_factory("+251911000002", "Pending Member", status="pending")

    invalid_password = api_client.post(
        "/api/v1/auth/sessions",
        json={"phone": "+251911000002", "password": "wrong password"},
    )
    inactive_user = api_client.post(
        "/api/v1/auth/sessions",
        json={"phone": "+251911000002", "password": "correct horse battery staple"},
    )

    assert invalid_password.status_code == 401
    assert inactive_user.status_code == 401
    assert invalid_password.json()["detail"] == inactive_user.json()["detail"]


def test_login_validates_phone_as_e164(api_client):
    response = api_client.post(
        "/api/v1/auth/sessions",
        json={"phone": "0911000000", "password": "password"},
    )

    assert response.status_code == 422


def test_protected_route_advertises_bearer_authentication(api_client):
    response = api_client.get("/api/v1/admin/dashboard")

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"

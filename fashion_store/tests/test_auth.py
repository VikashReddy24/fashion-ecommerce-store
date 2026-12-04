def test_user_registration_and_duplicate_rejection(client):
    payload = {
        "first_name": "Ananya",
        "last_name": "Sharma",
        "username": "ananya_s",
        "email": "ananya@example.com",
        "password": "Password123",
        "confirm_password": "Password123",
    }
    res = client.post("/api/auth/register", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["role"] == "customer"
    assert "access_token" in data

    # Duplicate email should return 409
    dup_res = client.post("/api/auth/register", json={**payload, "username": "ananya_other"})
    assert dup_res.status_code == 409


def test_login_me_and_logout_flow(client):
    client.post(
        "/api/auth/register",
        json={
            "first_name": "Rohan",
            "last_name": "Kapoor",
            "username": "rohan_k",
            "email": "rohan@example.com",
            "password": "Password123",
            "confirm_password": "Password123",
        },
    )

    # Wrong password rejected
    bad_login = client.post("/api/auth/login", json={"email": "rohan@example.com", "password": "Wrong123"})
    assert bad_login.status_code == 401

    # Valid login
    login_res = client.post("/api/auth/login", json={"email": "rohan@example.com", "password": "Password123"})
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "rohan@example.com"

    # Unauthenticated request rejected
    unauth = client.get("/api/users/profile")
    # Clear cookies on test client first
    client.cookies.clear()
    unauth = client.get("/api/users/profile")
    assert unauth.status_code == 401

    # Logout clears cookie
    logout_res = client.post("/api/auth/logout")
    assert logout_res.status_code == 200

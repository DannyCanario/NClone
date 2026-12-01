"""Tests de registro, login, refresh y perfil."""

from tests.conftest import API, register


def test_register_login_and_me(client):
    account = register(client)

    me = client.get(f"{API}/auth/me", headers=account["headers"])
    assert me.status_code == 200
    assert me.json()["email"] == "user@example.com"
    assert me.json()["is_superuser"] is False

    login = client.post(
        f"{API}/auth/login",
        json={"email": "user@example.com", "password": "Password123"},
    )
    assert login.status_code == 200
    assert login.json()["access_token"]

    profiles = client.get(f"{API}/profiles", headers=account["headers"]).json()
    assert len(profiles) == 1
    assert profiles[0]["name"] == "Principal"


def test_duplicate_email_is_rejected(client):
    register(client)
    response = client.post(
        f"{API}/auth/register",
        json={"email": "USER@example.com", "password": "Password123"},
    )
    assert response.status_code == 409


def test_wrong_password_is_rejected(client):
    register(client)
    response = client.post(
        f"{API}/auth/login",
        json={"email": "user@example.com", "password": "Incorrecta123"},
    )
    assert response.status_code == 401


def test_protected_route_requires_token(client):
    assert client.get(f"{API}/auth/me").status_code == 401
    assert client.get(f"{API}/auth/me", headers={"Authorization": "Bearer nope"}).status_code == 401


def test_refresh_token_rotation(client):
    account = register(client)
    old_refresh = account["tokens"]["refresh_token"]

    refreshed = client.post(f"{API}/auth/refresh", json={"refresh_token": old_refresh})
    assert refreshed.status_code == 200
    assert refreshed.json()["refresh_token"] != old_refresh

    reused = client.post(f"{API}/auth/refresh", json={"refresh_token": old_refresh})
    assert reused.status_code == 401


def test_logout_revokes_refresh_token(client):
    account = register(client)
    refresh_token = account["tokens"]["refresh_token"]

    logout = client.post(f"{API}/auth/logout", json={"refresh_token": refresh_token})
    assert logout.status_code == 200

    refreshed = client.post(f"{API}/auth/refresh", json={"refresh_token": refresh_token})
    assert refreshed.status_code == 401

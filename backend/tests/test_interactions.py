"""Tests de Mi lista, progreso y perfiles."""

from tests.conftest import API, register


def test_watchlist_lifecycle(client, catalog, auth):
    headers = auth["profile_headers"]
    movie_id = str(catalog["movie"].id)

    assert client.get(f"{API}/watchlist", headers=headers).json() == []

    added = client.post(f"{API}/watchlist/{movie_id}", headers=headers)
    assert added.status_code == 201

    items = client.get(f"{API}/watchlist", headers=headers).json()
    assert len(items) == 1
    assert items[0]["slug"] == "pelicula-test"

    ids = client.get(f"{API}/watchlist/ids", headers=headers).json()
    assert ids == [movie_id]

    removed = client.delete(f"{API}/watchlist/{movie_id}", headers=headers)
    assert removed.status_code == 204
    assert client.get(f"{API}/watchlist", headers=headers).json() == []


def test_progress_upsert_and_continue_watching(client, catalog, auth):
    headers = auth["profile_headers"]
    movie_id = str(catalog["movie"].id)

    created = client.put(
        f"{API}/progress",
        headers=headers,
        json={
            "title_id": movie_id,
            "position_seconds": 600,
            "duration_seconds": 3600,
        },
    )
    assert created.status_code == 200
    assert created.json()["completed"] is False

    updated = client.put(
        f"{API}/progress",
        headers=headers,
        json={
            "title_id": movie_id,
            "position_seconds": 900,
            "duration_seconds": 3600,
        },
    )
    assert updated.json()["position_seconds"] == 900

    fetched = client.get(f"{API}/progress/{movie_id}", headers=headers)
    assert fetched.status_code == 200
    assert fetched.json()["position_seconds"] == 900

    home = client.get(f"{API}/titles/home", headers=headers).json()
    assert len(home["continue_watching"]) == 1
    assert home["continue_watching"][0]["percent"] == 25.0


def test_progress_marks_completed_near_the_end(client, catalog, auth):
    headers = auth["profile_headers"]
    movie_id = str(catalog["movie"].id)

    response = client.put(
        f"{API}/progress",
        headers=headers,
        json={
            "title_id": movie_id,
            "position_seconds": 3550,
            "duration_seconds": 3600,
        },
    )
    assert response.json()["completed"] is True

    home = client.get(f"{API}/titles/home", headers=headers).json()
    assert home["continue_watching"] == []


def test_progress_rejects_episode_from_another_title(client, catalog, auth):
    headers = auth["profile_headers"]
    response = client.put(
        f"{API}/progress",
        headers=headers,
        json={
            "title_id": str(catalog["movie"].id),
            "episode_id": str(catalog["episodes"][0].id),
            "position_seconds": 10,
            "duration_seconds": 100,
        },
    )
    assert response.status_code == 400


def test_profile_crud(client, auth):
    headers = auth["headers"]
    created = client.post(
        f"{API}/profiles", headers=headers, json={"name": "Infantil", "is_kids": True}
    )
    assert created.status_code == 201
    profile_id = created.json()["id"]

    renamed = client.patch(
        f"{API}/profiles/{profile_id}", headers=headers, json={"name": "Niños"}
    )
    assert renamed.status_code == 200
    assert renamed.json()["name"] == "Niños"

    deleted = client.delete(f"{API}/profiles/{profile_id}", headers=headers)
    assert deleted.status_code == 204

    profiles = client.get(f"{API}/profiles", headers=headers).json()
    assert len(profiles) == 1


def test_profile_belongs_to_user(client, auth):
    other = register(client, email="other@example.com")
    response = client.patch(
        f"{API}/profiles/{auth['profile']['id']}",
        headers=other["headers"],
        json={"name": "Hackeado"},
    )
    assert response.status_code == 404

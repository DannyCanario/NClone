"""Tests de administración de contenido."""

from tests.conftest import API


def test_admin_routes_require_superuser(client, auth):
    response = client.post(
        f"{API}/admin/genres", headers=auth["headers"], json={"name": "X"}
    )
    assert response.status_code == 403


def test_admin_can_create_genre_title_season_and_episode(client, catalog, admin_auth):
    headers = admin_auth["headers"]

    genre = client.post(f"{API}/admin/genres", headers=headers, json={"name": "Aventura"})
    assert genre.status_code == 201
    genre_id = genre.json()["id"]

    movie = client.post(
        f"{API}/admin/titles",
        headers=headers,
        json={
            "name": "Aventura Extrema",
            "type": "movie",
            "release_year": 2026,
            "poster_url": "/media/posters/aventura.svg",
            "genre_ids": [genre_id],
        },
    )
    assert movie.status_code == 201, movie.text
    assert movie.json()["slug"] == "aventura-extrema"

    movie_id = movie.json()["id"]
    bad_season = client.post(
        f"{API}/admin/titles/{movie_id}/seasons",
        headers=headers,
        json={"number": 1},
    )
    assert bad_season.status_code == 400

    series = client.post(
        f"{API}/admin/titles",
        headers=headers,
        json={
            "name": "Nueva Serie",
            "type": "series",
            "release_year": 2026,
            "poster_url": "/media/posters/serie.svg",
        },
    )
    series_id = series.json()["id"]

    season = client.post(
        f"{API}/admin/titles/{series_id}/seasons", headers=headers, json={"number": 1}
    )
    assert season.status_code == 201
    season_id = season.json()["id"]

    episode = client.post(
        f"{API}/admin/seasons/{season_id}/episodes",
        headers=headers,
        json={"number": 1, "name": "Piloto", "video_url": "https://example.com/v.mp4"},
    )
    assert episode.status_code == 201
    episode_id = episode.json()["id"]

    detail = client.get(f"{API}/titles/nueva-serie").json()
    assert len(detail["seasons"]) == 1
    assert detail["seasons"][0]["episodes"][0]["name"] == "Piloto"

    updated = client.patch(
        f"{API}/admin/titles/{series_id}",
        headers=headers,
        json={"name": "Serie Renombrada", "genre_ids": [genre_id]},
    )
    assert updated.status_code == 200
    assert updated.json()["slug"] == "serie-renombrada"

    assert client.delete(f"{API}/admin/episodes/{episode_id}", headers=headers).status_code == 204
    assert client.delete(f"{API}/admin/titles/{movie_id}", headers=headers).status_code == 204
    assert client.get(f"{API}/titles/aventura-extrema").status_code == 404


def test_admin_rejects_unknown_genre(client, admin_auth):
    import uuid

    response = client.post(
        f"{API}/admin/titles",
        headers=admin_auth["headers"],
        json={
            "name": "Sin Género",
            "type": "movie",
            "release_year": 2024,
            "poster_url": "/x.svg",
            "genre_ids": [str(uuid.uuid4())],
        },
    )
    assert response.status_code == 400

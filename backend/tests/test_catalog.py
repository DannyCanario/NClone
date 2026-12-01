"""Tests del catálogo público."""

from tests.conftest import API


def test_list_titles(client, catalog):
    response = client.get(f"{API}/titles")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert len(body["items"]) == 2
    assert body["items"][0]["genres"]


def test_filter_by_type_and_search(client, catalog):
    series = client.get(f"{API}/titles", params={"type": "series"}).json()
    assert series["total"] == 1
    assert series["items"][0]["slug"] == "serie-test"

    search = client.get(f"{API}/titles", params={"query": "película"}).json()
    assert search["total"] == 1
    assert search["items"][0]["name"] == "Película Test"

    by_genre = client.get(f"{API}/titles", params={"genre": "drama"}).json()
    assert by_genre["total"] == 1


def test_title_detail_includes_seasons(client, catalog):
    response = client.get(f"{API}/titles/serie-test")
    assert response.status_code == 200
    body = response.json()
    assert len(body["seasons"]) == 1
    assert len(body["seasons"][0]["episodes"]) == 2


def test_unknown_title_returns_404(client, catalog):
    assert client.get(f"{API}/titles/no-existe").status_code == 404


def test_home_sections(client, catalog, auth):
    response = client.get(f"{API}/titles/home", headers=auth["profile_headers"])
    assert response.status_code == 200
    body = response.json()
    assert len(body["featured"]) == 1
    assert body["featured"][0]["slug"] == "pelicula-test"
    assert {row["key"] for row in body["rows"]} >= {"trending", "movies", "series"}


def test_home_requires_active_profile(client, catalog, auth):
    response = client.get(f"{API}/titles/home", headers=auth["headers"])
    assert response.status_code == 400

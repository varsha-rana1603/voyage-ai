from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_showcase_images_resolve():
    items = client.get("/api/destinations/showcase").json()
    assert len(items) == 5
    for d in items:
        assert len(d["cards"]) == 3
        assert client.get(d["hero"]).status_code == 200


def test_unknown_image_is_404():
    assert client.get("/api/media/paris/secret").status_code == 404

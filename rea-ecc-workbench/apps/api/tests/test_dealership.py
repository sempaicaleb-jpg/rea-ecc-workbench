from fastapi.testclient import TestClient


def test_apex_dealership_page_is_served(client: TestClient) -> None:
    response = client.get("/dealership/")

    assert response.status_code == 200
    assert "APEX — The Future of Car Dealerships" in response.text
    assert 'id="collection"' in response.text
    assert 'id="experience-dialog"' in response.text


def test_apex_dealership_assets_are_available(client: TestClient) -> None:
    for asset in (
        "style.css",
        "app.js",
        "assets/porsche-911-gt3.jpg",
        "assets/ferrari-296-gtb.jpg",
        "assets/bugatti-chiron.jpg",
        "assets/bugatti-chiron-rear.jpg",
        "assets/apex-showroom.jpg",
    ):
        response = client.get(f"/dealership/{asset}")
        assert response.status_code == 200, asset
        assert len(response.content) > 0, asset

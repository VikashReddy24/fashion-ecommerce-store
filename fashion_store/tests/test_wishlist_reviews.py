from tests.conftest import register_and_login


def test_wishlist_prevents_duplicates_and_removes(client):
    headers, _ = register_and_login(client, "wish@example.com", "wish_user")
    prod = client.get("/api/products/slug/classic-european-linen-shirt").json()

    r1 = client.post("/api/wishlist", json={"product_id": prod["id"]}, headers=headers)
    assert r1.status_code == 201
    assert len(r1.json()["items"]) == 1

    # Duplicate add does not create a second item
    r2 = client.post("/api/wishlist", json={"product_id": prod["id"]}, headers=headers)
    assert len(r2.json()["items"]) == 1

    r3 = client.delete(f"/api/wishlist/{prod['id']}", headers=headers)
    assert r3.status_code == 200
    assert len(r3.json()["items"]) == 0


def test_reviews_single_per_user_and_average_rating(client):
    headers, _ = register_and_login(client, "rev@example.com", "rev_user")
    prod = client.get("/api/products/slug/classic-european-linen-shirt").json()

    # Invalid rating rejected
    bad = client.post(
        f"/api/products/{prod['id']}/reviews",
        json={"rating": 6, "title": "Too high", "comment": "Invalid score"},
        headers=headers,
    )
    assert bad.status_code == 422

    # Valid review
    r1 = client.post(
        f"/api/products/{prod['id']}/reviews",
        json={"rating": 4, "title": "Great drape", "comment": "Really crisp Normandy linen."},
        headers=headers,
    )
    assert r1.status_code == 201

    # Updating own review keeps count=1 and updates average
    r2 = client.post(
        f"/api/products/{prod['id']}/reviews",
        json={"rating": 5, "title": "Updated", "comment": "Even better after first wash."},
        headers=headers,
    )
    assert r2.status_code == 201

    updated_prod = client.get(f"/api/products/{prod['id']}").json()
    assert updated_prod["review_count"] == 1
    assert float(updated_prod["rating_avg"]) == 5.0

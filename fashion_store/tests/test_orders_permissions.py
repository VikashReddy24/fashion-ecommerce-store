from tests.conftest import register_and_login


def test_order_access_isolation_between_users(client):
    headers_a, _ = register_and_login(client, "usera@example.com", "user_a")
    prod = client.get("/api/products/slug/basic-supima-cotton-t-shirt").json()
    variant = prod["variants"][0]

    client.post("/api/cart/items", json={"variant_id": variant["id"], "quantity": 1}, headers=headers_a)
    order_res = client.post(
        "/api/orders/checkout",
        json={
            "shipping_full_name": "User A",
            "shipping_phone": "9999999999",
            "shipping_address": "10 Park Street",
            "shipping_city": "Kolkata",
            "shipping_state": "WB",
            "shipping_postal_code": "700016",
            "shipping_country": "India",
            "payment_method": "cod",
        },
        headers=headers_a,
    )
    assert order_res.status_code == 201
    order_id = order_res.json()["id"]

    # Register User B and clear cookies so only User B's bearer token is sent
    client.cookies.clear()
    headers_b, _ = register_and_login(client, "userb@example.com", "user_b")

    # User B must not be able to view User A's order
    forbidden_res = client.get(f"/api/orders/{order_id}", headers=headers_b)
    assert forbidden_res.status_code == 403

    # User A can view their own order
    ok_res = client.get(f"/api/orders/{order_id}", headers=headers_a)
    assert ok_res.status_code == 200

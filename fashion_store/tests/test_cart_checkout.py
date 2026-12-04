from decimal import Decimal

from tests.conftest import register_and_login


def test_cart_operations_stock_validation_and_checkout(client):
    headers, _ = register_and_login(client, "buyer@example.com", "buyer1")

    # Fetch product variant
    prod = client.get("/api/products/slug/basic-supima-cotton-t-shirt").json()
    variant = prod["variants"][0]
    initial_stock = variant["stock_quantity"]

    # Adding more than available stock must fail
    over_res = client.post(
        "/api/cart/items",
        json={"variant_id": variant["id"], "quantity": initial_stock + 5},
        headers=headers,
    )
    assert over_res.status_code == 400

    # Valid add
    add_res = client.post(
        "/api/cart/items",
        json={"variant_id": variant["id"], "quantity": 2},
        headers=headers,
    )
    assert add_res.status_code == 201
    cart = add_res.json()
    assert cart["total_items"] == 2
    item_id = cart["items"][0]["id"]

    # Update quantity
    patch_res = client.patch(
        f"/api/cart/items/{item_id}",
        json={"quantity": 3},
        headers=headers,
    )
    assert patch_res.status_code == 200
    updated_cart = patch_res.json()
    assert updated_cart["total_items"] == 3
    expected_unit = Decimal(str(prod["effective_price"]))
    assert Decimal(str(updated_cart["subtotal"])) == expected_unit * 3

    # Checkout creates order and deducts variant stock
    checkout_res = client.post(
        "/api/orders/checkout",
        json={
            "shipping_full_name": "Aarav Mehta",
            "shipping_phone": "+919876543210",
            "shipping_address": "22 Marine Drive",
            "shipping_city": "Mumbai",
            "shipping_state": "Maharashtra",
            "shipping_postal_code": "400001",
            "shipping_country": "India",
            "payment_method": "online_demo",
        },
        headers=headers,
    )
    assert checkout_res.status_code == 201
    order = checkout_res.json()
    assert order["order_number"].startswith("VLR-")
    assert order["payment_status"] == "Paid"
    assert order["status"] == "Confirmed"
    assert len(order["items"]) == 1

    # Stock decreased accurately
    prod_after = client.get("/api/products/slug/basic-supima-cotton-t-shirt").json()
    variant_after = next(v for v in prod_after["variants"] if v["id"] == variant["id"])
    assert variant_after["stock_quantity"] == initial_stock - 3

    # Cart cleared after checkout
    cart_after = client.get("/api/cart", headers=headers).json()
    assert cart_after["total_items"] == 0

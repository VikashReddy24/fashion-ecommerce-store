from tests.conftest import register_and_login


def test_customer_cannot_access_admin_endpoints(client):
    headers, _ = register_and_login(client, "cust@example.com", "cust_only")
    res = client.get("/api/admin/dashboard", headers=headers)
    assert res.status_code == 403


def test_admin_can_manage_products_variants_and_orders(client, admin_user):
    login_res = client.post(
        "/api/auth/login",
        json={"email": admin_user.email, "password": "AdminPass123"},
    )
    assert login_res.status_code == 200
    admin_headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

    # Dashboard metrics
    dash = client.get("/api/admin/dashboard", headers=admin_headers)
    assert dash.status_code == 200
    assert dash.json()["total_products"] >= 24

    cats = client.get("/api/categories").json()
    brands = client.get("/api/brands").json()

    # Create product
    created = client.post(
        "/api/admin/products",
        json={
            "name": "Atelier Trench Coat",
            "description": "Structured cotton gabardine coat crafted for transitional weather.",
            "price": 12999.00,
            "gender": "unisex",
            "category_id": cats[0]["id"],
            "brand_id": brands[0]["id"],
            "is_featured": True,
            "is_active": True,
        },
        headers=admin_headers,
    )
    assert created.status_code == 201
    prod_id = created.json()["id"]

    # Add variant
    var_res = client.post(
        f"/api/admin/products/{prod_id}/variants",
        json={
            "size": "M",
            "color": "Charcoal",
            "color_hex": "#292929",
            "stock_quantity": 12,
            "sku": "VLR-TEST-TRENCH-M",
        },
        headers=admin_headers,
    )
    assert var_res.status_code == 201
    assert var_res.json()["stock_quantity"] == 12

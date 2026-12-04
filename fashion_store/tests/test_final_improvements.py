import hashlib
from pathlib import Path

from app.utils.seed_data import PRODUCTS_DATA, seed_catalog
from tests.conftest import register_and_login

APP_ROOT = Path(__file__).resolve().parent.parent / "app"


def test_seeded_catalog_has_60_products_with_unique_verified_local_images(client, db_session):
    page_1 = client.get("/api/products?page=1&page_size=48")
    assert page_1.status_code == 200
    data_1 = page_1.json()
    assert data_1["total"] == 60
    assert data_1["total_pages"] == 2

    page_2 = client.get("/api/products?page=2&page_size=48")
    assert page_2.status_code == 200
    data_2 = page_2.json()

    all_items = data_1["items"] + data_2["items"]
    assert len(all_items) == 60

    cats = client.get("/api/categories").json()
    brands = client.get("/api/brands").json()
    assert len(cats) == 6
    assert len(brands) == 5

    # Verify every seeded product image file exists cleanly on disk and all 60 primary images are unique
    primary_hashes = set()
    for item in all_items:
        img_url = item["primary_image"]
        assert img_url.startswith("/static/images/products/"), f"Expected local static image, got {img_url}"
        rel_path = img_url.removeprefix("/static/")
        disk_path = APP_ROOT / "static" / rel_path
        assert disk_path.is_file(), f"Missing primary image file on disk: {disk_path}"
        assert disk_path.stat().st_size > 10_000, f"Image too small/corrupt: {disk_path}"
        digest = hashlib.sha256(disk_path.read_bytes()).hexdigest()
        assert digest not in primary_hashes, f"Duplicate primary image hash detected for {item['slug']}"
        primary_hashes.add(digest)

    assert len(primary_hashes) == 60

    # Verify idempotent re-seeding
    second_run = seed_catalog(db_session)
    assert second_run == {"categories": 0, "brands": 0, "products": 0, "variants": 0}


def test_all_seeded_variants_have_unique_skus(db_session):
    from app.models.product import ProductVariant

    variants = db_session.query(ProductVariant).all()
    assert len(variants) == sum(len(p["colors"]) * len(p["sizes"]) for p in PRODUCTS_DATA)
    skus = [v.sku for v in variants]
    assert len(skus) == len(set(skus))


def test_issue_1_mobile_filters_inline_search_and_bestseller_pagination(client):
    res = client.get(
        "/products?category=mens-essentials&gender=men&brand=velora-studio&color=Ivory+White&min_rating=3&bestseller=true&sort=popular&page=1"
    )
    assert res.status_code == 200
    html = res.text

    # Mobile drawer includes color, min_rating, hidden sort, bestseller
    drawer_part = html.split('id="catalogFilterDrawer"')[1]
    assert 'name="color"' in drawer_part
    assert 'name="min_rating"' in drawer_part
    assert 'name="sort" value="popular"' in drawer_part
    assert 'name="bestseller"' in drawer_part

    # Inline search form preserves active filters cleanly
    search_form_part = html.split('id="catalog-inline-search-form"')[1].split("</form>")[0]
    for expected_name in [
        'name="category" value="mens-essentials"',
        'name="gender" value="men"',
        'name="brand" value="velora-studio"',
        'name="color" value="Ivory White"',
        'name="min_rating" value="3"',
        'name="bestseller" value="true"',
        'name="sort" value="popular"',
    ]:
        assert expected_name in search_form_part

    # Pagination preserves bestseller=true on multi-page bestseller listing
    pag_res = client.get("/products?bestseller=true&page=1")
    assert pag_res.status_code == 200
    assert "bestseller=true" in pag_res.text


def test_issue_2_registration_preserves_and_sanitizes_next_redirect(client):
    login_res = client.get("/login?next=/checkout")
    assert login_res.status_code == 200
    assert (
        'href="/register?next=/checkout"' in login_res.text
        or 'href="/register?next=%2Fcheckout"' in login_res.text
    )

    reg_res = client.get("/register?next=/checkout")
    assert reg_res.status_code == 200
    assert 'data-next="/checkout"' in reg_res.text
    assert (
        'href="/login?next=/checkout"' in reg_res.text
        or 'href="/login?next=%2Fcheckout"' in reg_res.text
    )

    # Open redirects must be sanitized back to "/"
    unsafe_login = client.get("/login?next=https://evil.example/phish")
    assert unsafe_login.status_code == 200
    assert 'data-next="/"' in unsafe_login.text

    unsafe_reg = client.get("/register?next=//evil.example")
    assert unsafe_reg.status_code == 200
    assert 'data-next="/"' in unsafe_reg.text


def test_issue_3_error_page_preserves_authenticated_user_in_navbar(client):
    headers, _ = register_and_login(client, "meera@example.com", "meera_v")

    # Authenticated session via HttpOnly cookie set on register + header
    err_res = client.get("/products/non-existent-editorial-piece", headers=headers)
    assert err_res.status_code == 404
    assert 'data-authenticated="true"' in err_res.text
    assert "Aarav Mehta" in err_res.text


def test_issue_4_and_5_admin_relative_image_paths_and_taxonomy_updates(client, admin_user):
    login_res = client.post(
        "/api/auth/login",
        json={"email": admin_user.email, "password": "AdminPass123"},
    )
    assert login_res.status_code == 200
    admin_headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

    # HTML admin pages use text inputs and render category/brand edit modals + search forms
    prod_html = client.get("/admin/products", headers=admin_headers).text
    assert 'id="admin-prod-search-form"' in prod_html
    assert 'id="ap-image-url"' in prod_html
    assert 'type="url"' not in prod_html

    cat_html = client.get("/admin/categories", headers=admin_headers).text
    assert 'id="adminEditCategoryModal"' in cat_html
    assert 'id="adminEditBrandModal"' in cat_html
    assert 'type="url"' not in cat_html

    ord_html = client.get("/admin/orders", headers=admin_headers).text
    assert 'id="admin-order-filter-form"' in ord_html

    # Relative static image path accepted on Category creation & edit
    cat_create = client.post(
        "/api/admin/categories",
        json={
            "name": "Resort Capsule",
            "image_url": "/static/images/categories/womens-collection.jpg",
        },
        headers=admin_headers,
    )
    assert cat_create.status_code == 201, cat_create.text
    cat_id = cat_create.json()["id"]

    cat_edit = client.patch(
        f"/api/admin/categories/{cat_id}",
        json={"name": "Resort Archive", "is_active": False},
        headers=admin_headers,
    )
    assert cat_edit.status_code == 200
    assert cat_edit.json()["name"] == "Resort Archive"
    assert cat_edit.json()["is_active"] is False

    # Unsafe image URI rejected by schema validation
    bad_cat = client.post(
        "/api/admin/categories",
        json={"name": "Invalid URI Cat", "image_url": "javascript:alert(1)"},
        headers=admin_headers,
    )
    assert bad_cat.status_code == 422

    # Product & gallery image accept relative /static paths
    brands = client.get("/api/brands").json()
    prod_create = client.post(
        "/api/admin/products",
        json={
            "name": "Test Studio Shirt",
            "description": "Minimalist woven poplin shirt crafted for testing relative image URLs.",
            "price": 2999.00,
            "gender": "unisex",
            "category_id": cat_id,
            "brand_id": brands[0]["id"],
            "primary_image_url": "/static/images/products/classic-european-linen-shirt.jpg",
        },
        headers=admin_headers,
    )
    assert prod_create.status_code == 201, prod_create.text


def test_issue_7_and_8_checkout_savings_and_idempotent_cancel_stock_restore(client, admin_user):
    cust_headers, _ = register_and_login(client, "buyer@example.com", "buyer_velora")

    # Add discounted product ("basic-supima-cotton-t-shirt": 1499 -> 1199 = 300 savings per unit)
    prod = client.get("/api/products/slug/basic-supima-cotton-t-shirt").json()
    variant = prod["variants"][0]
    initial_stock = variant["stock_quantity"]

    add_res = client.post(
        "/api/cart/items",
        json={"variant_id": variant["id"], "quantity": 2},
        headers=cust_headers,
    )
    assert add_res.status_code == 201

    # Checkout HTML shows Catalog Savings
    checkout_html = client.get("/checkout", headers=cust_headers)
    assert checkout_html.status_code == 200
    assert "Catalog Savings" in checkout_html.text

    order_res = client.post(
        "/api/orders/checkout",
        json={
            "shipping_full_name": "Meera Iyer",
            "shipping_phone": "+91 9876543210",
            "shipping_address": "22 Marine Drive",
            "shipping_city": "Mumbai",
            "shipping_state": "Maharashtra",
            "shipping_postal_code": "400020",
            "shipping_country": "India",
            "payment_method": "cod",
        },
        headers=cust_headers,
    )
    assert order_res.status_code == 201
    order_id = order_res.json()["id"]

    # Order detail HTML shows Catalog Savings
    detail_html = client.get(f"/orders/{order_id}", headers=cust_headers)
    assert detail_html.status_code == 200
    assert "Catalog Savings" in detail_html.text

    # Stock should be deducted by 2
    after_checkout_prod = client.get("/api/products/slug/basic-supima-cotton-t-shirt").json()
    v_after = next(v for v in after_checkout_prod["variants"] if v["id"] == variant["id"])
    assert v_after["stock_quantity"] == initial_stock - 2

    # Admin cancels order -> stock restored atomically
    client.cookies.clear()
    admin_login = client.post(
        "/api/auth/login",
        json={"email": admin_user.email, "password": "AdminPass123"},
    )
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    cancel_res = client.patch(
        f"/api/admin/orders/{order_id}",
        json={"status": "Cancelled"},
        headers=admin_headers,
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "Cancelled"

    restored_prod = client.get("/api/products/slug/basic-supima-cotton-t-shirt").json()
    v_restored = next(v for v in restored_prod["variants"] if v["id"] == variant["id"])
    assert v_restored["stock_quantity"] == initial_stock

    # Idempotent duplicate Cancelled update must NOT double-restore stock
    dup_cancel = client.patch(
        f"/api/admin/orders/{order_id}",
        json={"status": "Cancelled"},
        headers=admin_headers,
    )
    assert dup_cancel.status_code == 200
    after_dup_prod = client.get("/api/products/slug/basic-supima-cotton-t-shirt").json()
    v_after_dup = next(v for v in after_dup_prod["variants"] if v["id"] == variant["id"])
    assert v_after_dup["stock_quantity"] == initial_stock

    # Reopening a cancelled order must be rejected
    reopen_res = client.patch(
        f"/api/admin/orders/{order_id}",
        json={"status": "Processing"},
        headers=admin_headers,
    )
    assert reopen_res.status_code == 400


def test_combined_variant_filters_and_homepage_local_assets(client):
    # Combined size + color + in_stock_only filter must succeed without SQLAlchemy any() arg error
    res = client.get("/api/products?size=M&color=Ivory+White&in_stock_only=true")
    assert res.status_code == 200
    items = res.json()["items"]
    assert any(p["slug"] == "basic-supima-cotton-t-shirt" for p in items)

    # Homepage renders all 6 local category covers + local editorial visuals
    home = client.get("/")
    assert home.status_code == 200
    for cat_slug in [
        "mens-essentials",
        "womens-collection",
        "streetwear",
        "outerwear",
        "footwear",
        "accessories",
    ]:
        assert f"/static/images/categories/{cat_slug}.jpg" in home.text
    for hero_asset in [
        "/static/images/hero_editorial.jpg",
        "/static/images/atelier_story.jpg",
        "/static/images/new_arrivals.jpg",
        "/static/images/accessories_campaign.jpg",
    ]:
        assert hero_asset in home.text


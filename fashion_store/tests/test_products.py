def test_catalog_listing_and_seed_count(client):
    res = client.get("/api/products?page=1&page_size=30")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 24
    assert len(data["items"]) >= 24

    cats = client.get("/api/categories").json()
    brands = client.get("/api/brands").json()
    assert len(cats) >= 6
    assert len(brands) >= 4


def test_product_filtering_sorting_and_search(client):
    # Filter by gender & category
    res_cat = client.get("/api/products?category=streetwear&sort=price_asc")
    assert res_cat.status_code == 200
    items = res_cat.json()["items"]
    assert len(items) >= 3
    assert all(p["category_slug"] == "streetwear" for p in items)
    prices = [float(p["effective_price"]) for p in items]
    assert prices == sorted(prices)

    # Search
    res_search = client.get("/api/products/search?q=Linen")
    assert res_search.status_code == 200
    search_items = res_search.json()["items"]
    assert len(search_items) >= 1
    assert any("Linen" in p["name"] or "Linen" in p["brand_name"] for p in search_items)


def test_product_detail_and_variants(client):
    res = client.get("/api/products/slug/basic-supima-cotton-t-shirt")
    assert res.status_code == 200
    prod = res.json()
    assert len(prod["variants"]) >= 4
    # Each variant has its own SKU and stock_quantity
    skus = [v["sku"] for v in prod["variants"]]
    assert len(skus) == len(set(skus))

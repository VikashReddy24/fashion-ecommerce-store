def test_size_recommendation_rules_and_stock_awareness(client):
    prod = client.get("/api/products/slug/basic-supima-cotton-t-shirt").json()

    res = client.post(
        "/api/size-recommendation",
        json={
            "product_id": prod["id"],
            "category_slug": "mens-essentials",
            "height_cm": 176,
            "weight_kg": 72,
            "fit_preference": "regular",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["recommended_size"] in data["available_sizes"]
    assert "estimate" in data["disclaimer"].lower()

    # Numeric denim recommendation
    denim = client.get("/api/products/slug/straight-fit-selvedge-denim").json()
    res_denim = client.post(
        "/api/size-recommendation",
        json={
            "product_id": denim["id"],
            "height_cm": 178,
            "weight_kg": 74,
            "waist_cm": 82,
            "fit_preference": "regular",
        },
    )
    assert res_denim.status_code == 200
    assert res_denim.json()["recommended_size"] in {"30", "32", "34", "36"}

def test_storefront_html_pages_render_cleanly(client):
    routes = [
        "/",
        "/products",
        "/products/basic-supima-cotton-t-shirt",
        "/cart",
        "/login",
        "/register",
        "/about",
        "/contact",
        "/shipping-returns",
        "/privacy",
        "/terms",
    ]
    for path in routes:
        res = client.get(path)
        assert res.status_code == 200, f"Failed on {path}: {res.status_code}"
        assert "VÉLORA" in res.text


def test_protected_html_pages_redirect_unauthenticated(client):
    for path in ["/checkout", "/profile", "/wishlist", "/orders", "/admin"]:
        res = client.get(path, follow_redirects=False)
        assert res.status_code == 302, f"Expected redirect on {path}, got {res.status_code}"
        assert "/login" in res.headers["location"]

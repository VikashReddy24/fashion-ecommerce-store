# Project Report — VÉLORA Full-Stack Fashion E-Commerce Platform

## 1. Objective
The objective of the **VÉLORA** project is to design and implement a production-structured, end-to-end fashion e-commerce web application suitable for a Python Full-Stack Internship submission. Beyond static storefronts, the system solves real commerce engineering challenges: independent per-variant `(size, color)` inventory tracking, server-authoritative `Decimal` cart/tax/shipping calculations, atomic stock deduction at checkout, immutable order snapshots, role-based access control (RBAC), and an integrated rule-based size recommendation engine.

---

## 2. Technology Stack
- **Backend Framework**: Python, FastAPI, Pydantic v2, Uvicorn
- **ORM & Migrations**: SQLAlchemy 2.0, Alembic, PyMySQL
- **Relational Database**: MySQL 8 (`DECIMAL(10, 2)` precision for all currency columns)
- **Frontend**: HTML5, CSS3, Bootstrap 5, Jinja2 Server-Side Templates, ES6+ JavaScript, Font Awesome 6
- **Authentication & Security**: `bcrypt` password hashing, JWT (`HS256`) via `HttpOnly` cookies and Bearer headers, `slowapi` rate limiting
- **Testing**: `pytest`, FastAPI `TestClient`

---

## 3. Core Features
1. **Customer Storefront**: Editorial homepage, multi-criteria catalog filtering (category, gender, brand, size, color, price range, rating, stock, sale), live search, sorting, pagination, quick-view modal, and newsletter subscription.
2. **Product Detail & Fit Assistant**: Multi-image color-linked gallery, mandatory size selection with stock caps, size guide, client reviews with average rating aggregation, and a rule-based Size Recommendation Engine factoring height, weight, optional chest/waist/hip measurements, category drape, and stock availability.
3. **Persisted Shopping Bag & 4-Step Checkout**: Database-backed cart persisted across sessions, complimentary shipping over ₹2,499, 5% GST calculation, profile shipping address reuse, COD and simulated Online Payment (Demo Mode), and order confirmation.
4. **Account & Order Tracking**: Registration, login, profile & password management, wishlist (duplicate-safe), and 5-stage order tracking timeline (`Pending` → `Confirmed` → `Processing` → `Shipped` → `Delivered`).
5. **Admin Console (`/admin`)**: Separate operational interface with KPI summary, low-stock alerts, full product/variant/image/category/brand CRUD, order status/payment management, and customer account controls.

---

## 4. Database Design
The schema comprises **14 normalized relational tables** managed through Alembic (`alembic/versions/0001_initial_schema.py`):
- **Identity & Engagement**: `users`, `newsletter_subscriptions`, `wishlists`, `wishlist_items`, `reviews`
- **Catalog & Variants**: `categories`, `brands`, `products`, `product_variants`, `product_images`
- **Commerce & Fulfillment**: `carts`, `cart_items`, `orders`, `order_items`

Key integrity safeguards include unique constraints on `(product_id, size, color)`, `(cart_id, variant_id)`, `(user_id, product_id)` for reviews, and `(wishlist_id, product_id)` for wishlists; non-negative stock check constraints (`stock_quantity >= 0`); and immutable snapshot columns in `order_items` (`product_name_snapshot`, `size_snapshot`, `color_snapshot`, `sku_snapshot`, `unit_price`) to preserve historical order accuracy.

---

## 5. Implementation Details
- **Layered Architecture**: Routes (`app/routers/`) delegate business rules to services (`app/services/cart_service.py`, `order_service.py`, `product_service.py`, `size_recommendation.py`), preventing business logic from leaking into templates or controllers.
- **Concurrency & Reliability**: `order_service.create_order_from_cart` validates stock with row-level locking (`FOR UPDATE` on MySQL), deducts inventory atomically, creates snapshots, and clears the user's cart within a single database transaction.
- **Security**: Admin endpoints verify `role == "admin"` via FastAPI dependencies (`get_current_admin`), customer order routes enforce `order.user_id == current_user.id`, and secrets are loaded solely from environment variables.

---

## 6. Learning Outcomes
- Designing normalized relational schemas with SQLAlchemy 2.0 and Alembic migrations for MySQL 8.
- Implementing stateless JWT authentication alongside `HttpOnly` cookie sessions for hybrid SSR + REST applications.
- Preventing floating-point rounding bugs and client-side price tampering via server-side `Decimal` arithmetic.
- Structuring testable FastAPI applications with dependency overrides and automated `pytest` coverage.

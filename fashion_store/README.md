# VÉLORA — Contemporary Editorial Fashion E-Commerce Platform

A full-stack fashion e-commerce web application built with **Python, FastAPI, SQLAlchemy ORM, Alembic, MySQL 8, Jinja2, and Bootstrap 5**, featuring variant-level inventory tracking, JWT + `HttpOnly` cookie authentication, transactional checkout, a rule-based size recommendation engine, and a role-protected Admin Console.

---

## Project Overview

VÉLORA delivers an editorial online fashion storefront across Men's Essentials, Women's Collection, Streetwear, Outerwear & Tailoring, Footwear, and Accessories, paired with a separate operational Admin Dashboard.

## Key Features

- **Editorial Storefront**: Warm-ivory & charcoal design system (`#F7F5F0`, `#171717`, `#D8CBB8`, `#70745B`) with `Cormorant Garamond` and `Inter` typography.
- **Catalog, Filtering & Search**: Backend-driven filtering by category, gender, brand, size, color, price range, minimum rating, stock availability, and sale status, with sorting and pagination.
- **Per-Variant Inventory**: Stock and unique SKUs tracked per `(product_id, size, color)` combination.
- **Rule-Based Size Recommendation**: Transparent backend service (`app/services/size_recommendation.py`) calculating estimated fit from height, weight, optional chest/waist/hip measurements, category drape, and fit preference—constrained to in-stock sizes.
- **Authentication & Security**: `bcrypt` password hashing, JWT tokens in `HttpOnly` cookies + `Authorization: Bearer`, role-based access control (`customer` vs `admin`), and `slowapi` rate limiting.
- **Persisted Cart & 4-Step Checkout**: Server-calculated `Decimal` subtotal, savings, shipping (complimentary above ₹2,499), and 5% GST; atomic stock deduction and immutable `OrderItem` snapshots.
- **Wishlist, Reviews & Order Tracking**: Duplicate-safe wishlist, single-review-per-user with automatic average rating recalculation, and 5-stage order tracking timeline.
- **Admin Dashboard (`/admin`)**: KPI overview, low-stock alerts, product/variant/image CRUD, category & brand management, order status/payment updates, and customer account management.

---

## Technology Stack

- **Backend**: Python 3.8+, FastAPI, Pydantic v2, Uvicorn
- **Database & ORM**: MySQL 8, SQLAlchemy 2.x, PyMySQL, Alembic
- **Frontend**: HTML5, CSS3, Bootstrap 5, Jinja2 Templates, Vanilla ES6+ JavaScript, Font Awesome 6
- **Security**: `bcrypt`, `python-jose` (JWT), `slowapi`
- **Testing**: `pytest`, FastAPI `TestClient`, `httpx`

---

## Folder Structure

```text
fashion_store/
├── app/
│   ├── main.py
│   ├── core/          # config.py, security.py, dependencies.py, templating.py
│   ├── database/      # database.py, base.py
│   ├── models/        # 14 normalized SQLAlchemy models
│   ├── schemas/       # Pydantic v2 validation schemas
│   ├── routers/       # REST API (/api/*) & Jinja2 SSR page routers
│   ├── services/      # cart_service.py, order_service.py, product_service.py, size_recommendation.py
│   ├── templates/     # Storefront & Admin Jinja2 templates
│   ├── static/        # CSS, JS, images, uploads
│   └── utils/         # formatting.py, seed_data.py
├── alembic/           # Migrations environment & initial schema
├── scripts/           # seed.py, create_admin.py
├── tests/             # Pytest integration & unit test suite
├── docs/              # Project report & demo/submission guide
├── requirements.txt
├── .env.example
├── .gitignore
└── run.py
```

---

## Installation & Running on Windows (PowerShell)

### 1. Create / Enter Project Folder
```powershell
mkdir velora-fashion-store
cd velora-fashion-store
# Place or clone the fashion_store directory inside, then:
cd fashion_store
```

### 2. Create Virtual Environment
```powershell
python -m venv venv
```

### 3. Activate Virtual Environment
```powershell
.\venv\Scripts\Activate.ps1
```
*(If PowerShell blocks script execution, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` first.)*

### 4. Install Requirements
```powershell
pip install -r requirements.txt
```

### 5. Configure MySQL 8
Ensure MySQL 8 Server is running locally on port `3306`.

### 6. Create the Database
```powershell
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS velora_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### 7. Configure Environment Variables
```powershell
Copy-Item .env.example .env
```
Edit `.env` with your local MySQL credentials and a newly generated secret key:
```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```
Update `DATABASE_URL`, `SECRET_KEY`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` inside `.env`. Never commit `.env` to Git.

### 8. Run Database Migrations
```powershell
alembic upgrade head
```

### 9. Seed Catalog Data
Seeds 6 categories, 5 brands, and 60 products with variants, unique SKUs, and local verified photography under `app/static/images/` (no fake orders or customers):
```powershell
python scripts/seed.py
```

### 10. Create the Admin Account
```powershell
python scripts/create_admin.py
```

### 11. Start the Application Server
```powershell
python run.py
```
Open:
- Storefront: `http://127.0.0.1:8000`
- Admin Dashboard: `http://127.0.0.1:8000/admin`
- Interactive Swagger API Docs: `http://127.0.0.1:8000/api/docs`

---

## API Overview

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/token`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Catalog**: `GET /api/products`, `GET /api/products/search`, `GET /api/products/{id}`, `GET /api/products/slug/{slug}`, `GET /api/categories`, `GET /api/brands`
- **Cart**: `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/{item_id}`, `DELETE /api/cart/items/{item_id}`
- **Wishlist**: `GET /api/wishlist`, `POST /api/wishlist`, `DELETE /api/wishlist/{product_id}`
- **Orders**: `POST /api/orders/checkout`, `GET /api/orders`, `GET /api/orders/{order_id}`
- **Reviews**: `GET /api/products/{product_id}/reviews`, `POST /api/products/{product_id}/reviews`
- **Profile & Size Recommender**: `GET/PATCH /api/users/profile`, `POST /api/users/change-password`, `POST /api/size-recommendation`, `POST /api/newsletter`
- **Admin (`/api/admin/*`)**: Dashboard analytics, Product/Variant/Image/Category/Brand CRUD, Order & Customer management.

---

## Testing

Run the automated `pytest` suite (uses an isolated in-memory SQLite database so your MySQL data is untouched):
```powershell
pytest -v
```

---

## Screenshots

Save captured screenshots inside `docs/screenshots/`:
1. `01_homepage_desktop.png`
2. `02_catalog_filters_desktop.png`
3. `03_product_detail_size_recommender.png`
4. `04_cart_and_checkout.png`
5. `05_orders_timeline.png`
6. `06_admin_dashboard_and_variants.png`
7. `07_mobile_responsive_storefront.png`

---

## Security Notes & Demo Limitations

- Passwords are hashed using `bcrypt` with per-password random salts; JWT tokens expire automatically (`ACCESS_TOKEN_EXPIRE_MINUTES`).
- All prices, discounts, shipping thresholds, and GST calculations are computed exclusively on the backend using Python `Decimal` and SQL `DECIMAL(10,2)`.
- **Demo Limitations**: Online Payment uses a clearly labeled **Demo Mode (Simulated Payment)** without processing real credit cards or connecting to third-party payment gateways. Size recommendations are transparent rule-based estimates rather than ML predictions.

## Future Improvements

- Real payment gateway integration (Razorpay / Stripe webhooks)
- Cloud object storage (S3 / Cloudinary) for admin image uploads
- Automated email dispatch for order confirmations and password resets
- Coupon codes and multi-currency display support

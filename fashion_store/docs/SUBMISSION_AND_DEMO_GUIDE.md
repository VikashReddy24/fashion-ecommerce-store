# VÉLORA — Internship Submission, Screenshots & Demo Video Guide

## 1. Screenshots Checklist (Minimum 7 Required)
Capture at `1440x900` (Desktop) and `390x844` (Mobile) after seeding (`python scripts/seed.py`):

- [ ] **01 — Homepage (Desktop)**: Hero banner, announcement bar, navigation, category edit cards.
- [ ] **02 — Product Catalog & Filters (Desktop)**: Sidebar filters, sorting dropdown, product cards with color swatches & pricing.
- [ ] **03 — Product Detail & Size Recommender (Desktop)**: Main photo + thumbnails, size/color selection, stock indicator, and Size Recommendation modal result.
- [ ] **04 — Shopping Bag & Checkout (Desktop)**: Bag items, server-calculated GST/shipping summary, and 4-step checkout.
- [ ] **05 — Order History & Tracking Timeline (Desktop)**: 5-stage progress tracker and item snapshots.
- [ ] **06 — Admin Dashboard & Variant Manager (Desktop)**: KPI overview, low-stock table, and variant stock editor.
- [ ] **07 — Mobile Responsive Views (390px)**: Mobile drawer menu, responsive 2-column product grid, and mobile cart/checkout with zero horizontal scroll.

---

## 2. Database SQL Dump Command (MySQL 8)
Export the migrated and seeded schema + sample data for submission:
```powershell
mysqldump -u root -p velora_db > docs\velora_db_dump.sql
```

---

## 3. Demo Video Script (3–5 Minutes)

### [0:00 – 0:25] 1. Homepage & Brand Intro
- Show `http://127.0.0.1:8000`. Point out the VÉLORA editorial aesthetic, announcement bar (free shipping above ₹2,499), responsive navbar, hero CTAs, category edits, featured products, and newsletter signup.

### [0:25 – 0:55] 2–3. Product Catalog, Filtering & Search
- Navigate to `/products`. Filter by category (`Streetwear` or `Men's Essentials`), select a price sort (`Price: Low to High`), toggle `On Sale`, and use the header search bar (`"Linen"`) to demonstrate live backend search results.

### [0:55 – 1:40] 4–6. Product Detail, Variants & Size Recommendation
- Open a product detail page (`/products/classic-european-linen-shirt`).
- Switch color swatches to show image/variant updates and select a size to display SKU and live stock count.
- Open **Find My Size**, enter height (`176 cm`), weight (`72 kg`), and fit preference (`regular`), submit, and highlight the transparent rule-based recommendation and disclaimer.

### [1:40 – 2:30] 7–10. Auth, Cart, Checkout & Order History
- Register or sign in as a customer (`/login` or `/register`).
- Add the selected variant to the shopping bag, adjust quantity in `/cart` (showing live GST & free-shipping threshold updates), and proceed to `/checkout`.
- Reuse saved profile address, select **Online Payment (Demo Mode)**, place the order, and inspect the generated `VLR-...` order number and 5-stage tracking timeline in `/orders/{id}`.

### [2:30 – 3:30] 11–13. Admin Dashboard, Inventory & Order Management
- Sign in as the administrator (`/admin`).
- Show KPI cards (Revenue, Total Orders, Pending Orders, Low-Stock Variants).
- Open **Products & Variants** (`/admin/products`), inspect or update a variant's stock quantity, and open **Orders** (`/admin/orders`) to update the customer's order status from `Confirmed` to `Shipped`.

### [3:30 – 4:00] 14. Database & Test Suite Overview
- Briefly show MySQL tables (`SHOW TABLES;` in `velora_db`) and run `pytest -v` in PowerShell to demonstrate automated verification, then wrap up.

---

## 4. Final Submission Checklist
- [ ] Public GitHub repository pushed (verify `.env` is NOT committed via `.gitignore`)
- [ ] Complete `fashion_store/` source code + `README.md`
- [ ] `docs/velora_db_dump.sql` exported from MySQL 8
- [ ] 7+ Desktop & Mobile screenshots in `docs/screenshots/`
- [ ] `docs/PROJECT_REPORT.md` exported to PDF if required
- [ ] 3–5 minute demo video uploaded (YouTube link ready)

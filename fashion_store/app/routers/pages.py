from decimal import Decimal
from typing import Optional, Set
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import HTMLResponse, RedirectResponse
from sqlalchemy.orm import Session, joinedload

from app.core.dependencies import get_optional_user
from app.core.templating import templates
from app.database.database import get_db
from app.models.brand import Brand
from app.models.category import Category
from app.models.order import Order
from app.models.product import Product
from app.models.review import Review
from app.models.user import User
from app.models.wishlist import Wishlist, WishlistItem
from app.services.cart_service import build_cart_summary, get_or_create_cart
from app.services.product_service import (
    get_filter_facets,
    list_products,
    serialize_product_detail,
    serialize_product_list_item,
)

router = APIRouter(tags=["Storefront Pages"])


def _wishlist_product_ids(db: Session, user: Optional[User]) -> Set[int]:
    if not user:
        return set()
    wishlist = db.query(Wishlist).filter(Wishlist.user_id == user.id).first()
    if not wishlist:
        return set()
    rows = db.query(WishlistItem.product_id).filter(WishlistItem.wishlist_id == wishlist.id).all()
    return {row[0] for row in rows}


def _annotate_wishlist(items, saved_ids: Set[int]):
    enriched = []
    for item in items:
        data = item.model_dump()
        data["in_wishlist"] = item.id in saved_ids
        enriched.append(data)
    return enriched


def _sanitize_next_url(next_url: Optional[str]) -> str:
    """Permit only safe internal relative redirect paths (prevent open redirects)."""
    if not next_url:
        return "/"
    candidate = next_url.strip()
    if not candidate or "\\" in candidate:
        return "/"
    parsed = urlsplit(candidate)
    if parsed.scheme or parsed.netloc:
        return "/"
    if not candidate.startswith("/") or candidate.startswith("//"):
        return "/"
    return candidate


@router.get("/", response_class=HTMLResponse)
def home_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    saved_ids = _wishlist_product_ids(db, current_user)
    categories = (
        db.query(Category)
        .filter(Category.is_active.is_(True))
        .order_by(Category.display_order.asc())
        .limit(6)
        .all()
    )
    brands = (
        db.query(Brand)
        .filter(Brand.is_active.is_(True))
        .order_by(Brand.name.asc())
        .all()
    )
    featured = list_products(db, featured=True, page=1, page_size=4)
    bestsellers = list_products(db, bestseller=True, sort="popular", page=1, page_size=4)
    new_arrivals = list_products(db, sort="newest", page=1, page_size=4)

    return templates.TemplateResponse(
        request,
        "index.html",
        {
            "current_user": current_user,
            "categories": categories,
            "brands": brands,
            "featured_products": _annotate_wishlist(featured.items, saved_ids),
            "bestseller_products": _annotate_wishlist(bestsellers.items, saved_ids),
            "new_arrival_products": _annotate_wishlist(new_arrivals.items, saved_ids),
        },
    )


@router.get("/products", response_class=HTMLResponse)
def catalog_page(
    request: Request,
    q: Optional[str] = None,
    category: Optional[str] = None,
    gender: Optional[str] = None,
    brand: Optional[str] = None,
    size: Optional[str] = None,
    color: Optional[str] = None,
    min_price: Optional[str] = None,
    max_price: Optional[str] = None,
    min_rating: Optional[str] = None,
    in_stock_only: bool = False,
    on_sale: bool = False,
    bestseller: Optional[bool] = None,
    sort: str = "newest",
    page: int = Query(default=1, ge=1),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    parsed_min = Decimal(min_price) if min_price and min_price.strip() else None
    parsed_max = Decimal(max_price) if max_price and max_price.strip() else None
    parsed_rating = float(min_rating) if min_rating and min_rating.strip() else None

    result = list_products(
        db,
        q=q,
        category=category,
        gender=gender,
        brand=brand,
        size=size,
        color=color,
        min_price=parsed_min,
        max_price=parsed_max,
        min_rating=parsed_rating,
        in_stock_only=in_stock_only,
        on_sale=on_sale,
        bestseller=bestseller,
        sort=sort,
        page=page,
        page_size=12,
    )

    saved_ids = _wishlist_product_ids(db, current_user)
    categories = db.query(Category).filter(Category.is_active.is_(True)).order_by(Category.display_order.asc()).all()
    brands = db.query(Brand).filter(Brand.is_active.is_(True)).order_by(Brand.name.asc()).all()
    sizes, colors = get_filter_facets(db)

    return templates.TemplateResponse(
        request,
        "products.html",
        {
            "current_user": current_user,
            "products": _annotate_wishlist(result.items, saved_ids),
            "pagination": result,
            "categories": categories,
            "brands": brands,
            "sizes": sizes,
            "colors": colors,
            "filters": {
                "q": q or "",
                "category": category or "",
                "gender": gender or "",
                "brand": brand or "",
                "size": size or "",
                "color": color or "",
                "min_price": min_price or "",
                "max_price": max_price or "",
                "min_rating": min_rating or "",
                "in_stock_only": in_stock_only,
                "on_sale": on_sale,
                "bestseller": bestseller,
                "sort": sort,
            },
        },
    )


@router.get("/products/{slug}", response_class=HTMLResponse)
def product_detail_page(
    request: Request,
    slug: str,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    product = (
        db.query(Product)
        .options(
            joinedload(Product.category),
            joinedload(Product.brand),
            joinedload(Product.variants),
            joinedload(Product.images),
            joinedload(Product.reviews).joinedload(Review.user),
        )
        .filter(Product.slug == slug, Product.is_active.is_(True))
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    saved_ids = _wishlist_product_ids(db, current_user)
    detail = serialize_product_detail(product)
    detail_dict = detail.model_dump(mode="json")
    detail_dict["in_wishlist"] = product.id in saved_ids

    related_raw = (
        db.query(Product)
        .options(
            joinedload(Product.category),
            joinedload(Product.brand),
            joinedload(Product.variants),
            joinedload(Product.images),
        )
        .filter(
            Product.is_active.is_(True),
            Product.id != product.id,
            Product.category_id == product.category_id,
        )
        .limit(4)
        .all()
    )
    related_products = _annotate_wishlist([serialize_product_list_item(r) for r in related_raw], saved_ids)

    return templates.TemplateResponse(
        request,
        "product_detail.html",
        {
            "current_user": current_user,
            "product": detail_dict,
            "reviews": product.reviews,
            "related_products": related_products,
        },
    )


@router.get("/cart", response_class=HTMLResponse)
def cart_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    cart_summary = None
    if current_user:
        cart = get_or_create_cart(db, current_user.id)
        cart_summary = build_cart_summary(cart)
    return templates.TemplateResponse(
        request,
        "cart.html",
        {"current_user": current_user, "cart": cart_summary},
    )


@router.get("/checkout", response_class=HTMLResponse)
def checkout_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if not current_user:
        return RedirectResponse(url="/login?next=/checkout", status_code=status.HTTP_302_FOUND)

    cart = get_or_create_cart(db, current_user.id)
    cart_summary = build_cart_summary(cart)
    return templates.TemplateResponse(
        request,
        "checkout.html",
        {"current_user": current_user, "cart": cart_summary},
    )


@router.get("/login", response_class=HTMLResponse)
def login_page(
    request: Request,
    next: str = "/",
    current_user: Optional[User] = Depends(get_optional_user),
):
    safe_next = _sanitize_next_url(next)
    if current_user:
        return RedirectResponse(url=safe_next, status_code=status.HTTP_302_FOUND)
    return templates.TemplateResponse(request, "login.html", {"current_user": None, "next_url": safe_next})


@router.get("/register", response_class=HTMLResponse)
def register_page(
    request: Request,
    next: str = "/",
    current_user: Optional[User] = Depends(get_optional_user),
):
    safe_next = _sanitize_next_url(next)
    if current_user:
        return RedirectResponse(url=safe_next, status_code=status.HTTP_302_FOUND)
    return templates.TemplateResponse(request, "register.html", {"current_user": None, "next_url": safe_next})


@router.get("/profile", response_class=HTMLResponse)
def profile_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
):
    if not current_user:
        return RedirectResponse(url="/login?next=/profile", status_code=status.HTTP_302_FOUND)
    return templates.TemplateResponse(request, "profile.html", {"current_user": current_user})


@router.get("/wishlist", response_class=HTMLResponse)
def wishlist_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if not current_user:
        return RedirectResponse(url="/login?next=/wishlist", status_code=status.HTTP_302_FOUND)

    wishlist = (
        db.query(Wishlist)
        .options(
            joinedload(Wishlist.items).joinedload(WishlistItem.product).joinedload(Product.category),
            joinedload(Wishlist.items).joinedload(WishlistItem.product).joinedload(Product.brand),
            joinedload(Wishlist.items).joinedload(WishlistItem.product).joinedload(Product.variants),
            joinedload(Wishlist.items).joinedload(WishlistItem.product).joinedload(Product.images),
        )
        .filter(Wishlist.user_id == current_user.id)
        .first()
    )
    items = []
    if wishlist:
        raw_items = [
            serialize_product_list_item(wi.product)
            for wi in wishlist.items
            if wi.product and wi.product.is_active
        ]
        items = _annotate_wishlist(raw_items, {p.id for p in raw_items})

    return templates.TemplateResponse(
        request,
        "wishlist.html",
        {"current_user": current_user, "products": items},
    )


@router.get("/orders", response_class=HTMLResponse)
def orders_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if not current_user:
        return RedirectResponse(url="/login?next=/orders", status_code=status.HTTP_302_FOUND)
    orders = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return templates.TemplateResponse(
        request,
        "orders.html",
        {"current_user": current_user, "orders": orders},
    )


@router.get("/orders/{order_id}", response_class=HTMLResponse)
def order_detail_page(
    request: Request,
    order_id: int,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if not current_user:
        return RedirectResponse(url=f"/login?next=/orders/{order_id}", status_code=status.HTTP_302_FOUND)
    order = db.query(Order).options(joinedload(Order.items)).filter(Order.id == order_id).first()
    if not order or order.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return templates.TemplateResponse(
        request,
        "order_detail.html",
        {"current_user": current_user, "order": order},
    )


@router.get("/about", response_class=HTMLResponse)
def about_page(request: Request, current_user: Optional[User] = Depends(get_optional_user)):
    return templates.TemplateResponse(
        request,
        "info_page.html",
        {"current_user": current_user, "page_key": "about", "page_title": "About VÉLORA"},
    )


@router.get("/contact", response_class=HTMLResponse)
def contact_page(request: Request, current_user: Optional[User] = Depends(get_optional_user)):
    return templates.TemplateResponse(
        request,
        "info_page.html",
        {"current_user": current_user, "page_key": "contact", "page_title": "Client Care & Contact"},
    )


@router.get("/shipping-returns", response_class=HTMLResponse)
def shipping_returns_page(request: Request, current_user: Optional[User] = Depends(get_optional_user)):
    return templates.TemplateResponse(
        request,
        "info_page.html",
        {"current_user": current_user, "page_key": "shipping", "page_title": "Shipping & Returns"},
    )


@router.get("/privacy", response_class=HTMLResponse)
def privacy_page(request: Request, current_user: Optional[User] = Depends(get_optional_user)):
    return templates.TemplateResponse(
        request,
        "info_page.html",
        {"current_user": current_user, "page_key": "privacy", "page_title": "Privacy Policy"},
    )


@router.get("/terms", response_class=HTMLResponse)
def terms_page(request: Request, current_user: Optional[User] = Depends(get_optional_user)):
    return templates.TemplateResponse(
        request,
        "info_page.html",
        {"current_user": current_user, "page_key": "terms", "page_title": "Terms of Service"},
    )

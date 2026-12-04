from decimal import Decimal
import math
from typing import List, Optional, Set, Tuple

from sqlalchemy import and_, asc, desc, func, or_
from sqlalchemy.orm import Session, joinedload

from app.models.brand import Brand
from app.models.category import Category
from app.models.product import Product, ProductVariant
from app.schemas.product import (
    ColorSwatchOut,
    ProductDetailOut,
    ProductImageOut,
    ProductListItemOut,
    ProductListResponse,
    ProductVariantOut,
)


def serialize_product_list_item(product: Product) -> ProductListItemOut:
    swatches: List[ColorSwatchOut] = []
    seen_colors: Set[str] = set()
    total_stock = 0

    for variant in product.variants:
        if not variant.is_active:
            continue
        total_stock += max(0, variant.stock_quantity)
        if variant.color not in seen_colors:
            seen_colors.add(variant.color)
            swatches.append(ColorSwatchOut(color=variant.color, color_hex=variant.color_hex))

    return ProductListItemOut(
        id=product.id,
        name=product.name,
        slug=product.slug,
        price=product.price,
        discount_price=product.discount_price,
        effective_price=product.effective_price,
        gender=product.gender,
        category_id=product.category_id,
        category_name=product.category.name if product.category else "",
        category_slug=product.category.slug if product.category else "",
        brand_id=product.brand_id,
        brand_name=product.brand.name if product.brand else "",
        brand_slug=product.brand.slug if product.brand else "",
        rating_avg=product.rating_avg,
        review_count=product.review_count,
        is_featured=product.is_featured,
        is_bestseller=product.is_bestseller,
        is_active=product.is_active,
        primary_image=product.primary_image_url,
        in_stock=total_stock > 0,
        total_stock=total_stock,
        color_swatches=swatches,
        created_at=product.created_at,
    )


def serialize_product_detail(product: Product) -> ProductDetailOut:
    base = serialize_product_list_item(product)
    return ProductDetailOut(
        **base.model_dump(),
        description=product.description,
        variants=[ProductVariantOut.model_validate(v) for v in product.variants],
        images=[ProductImageOut.model_validate(img) for img in product.images],
    )


def list_products(
    db: Session,
    *,
    q: Optional[str] = None,
    category: Optional[str] = None,
    gender: Optional[str] = None,
    brand: Optional[str] = None,
    size: Optional[str] = None,
    color: Optional[str] = None,
    min_price: Optional[Decimal] = None,
    max_price: Optional[Decimal] = None,
    min_rating: Optional[float] = None,
    in_stock_only: bool = False,
    on_sale: bool = False,
    featured: Optional[bool] = None,
    bestseller: Optional[bool] = None,
    sort: str = "newest",
    page: int = 1,
    page_size: int = 12,
    include_inactive: bool = False,
) -> ProductListResponse:
    query = db.query(Product).options(
        joinedload(Product.category),
        joinedload(Product.brand),
        joinedload(Product.variants),
        joinedload(Product.images),
    )

    if not include_inactive:
        query = query.filter(Product.is_active.is_(True))

    if q:
        term = f"%{q.strip()}%"
        query = query.join(Product.category).join(Product.brand).filter(
            or_(
                Product.name.ilike(term),
                Product.description.ilike(term),
                Category.name.ilike(term),
                Brand.name.ilike(term),
            )
        )

    if category:
        query = query.filter(Product.category.has(Category.slug == category))

    if gender and gender in {"men", "women", "unisex"}:
        if gender in {"men", "women"}:
            query = query.filter(Product.gender.in_([gender, "unisex"]))
        else:
            query = query.filter(Product.gender == gender)

    if brand:
        query = query.filter(Product.brand.has(Brand.slug == brand))

    if size or color or in_stock_only:
        variant_conditions = [ProductVariant.is_active.is_(True)]
        if size:
            variant_conditions.append(ProductVariant.size == size)
        if color:
            variant_conditions.append(func.lower(ProductVariant.color) == color.strip().lower())
        if in_stock_only:
            variant_conditions.append(ProductVariant.stock_quantity > 0)
        query = query.filter(Product.variants.any(and_(*variant_conditions)))

    effective_price_expr = func.coalesce(Product.discount_price, Product.price)

    if min_price is not None:
        query = query.filter(effective_price_expr >= min_price)
    if max_price is not None:
        query = query.filter(effective_price_expr <= max_price)

    if min_rating is not None and min_rating > 0:
        query = query.filter(Product.rating_avg >= Decimal(str(min_rating)))

    if on_sale:
        query = query.filter(
            Product.discount_price.is_not(None),
            Product.discount_price < Product.price,
        )

    if featured is not None:
        query = query.filter(Product.is_featured.is_(featured))

    if bestseller is not None:
        query = query.filter(Product.is_bestseller.is_(bestseller))

    # Ordering
    if sort == "price_asc":
        query = query.order_by(asc(effective_price_expr), desc(Product.id))
    elif sort == "price_desc":
        query = query.order_by(desc(effective_price_expr), desc(Product.id))
    elif sort == "rating":
        query = query.order_by(desc(Product.rating_avg), desc(Product.review_count), desc(Product.id))
    elif sort == "popular":
        query = query.order_by(desc(Product.is_bestseller), desc(Product.review_count), desc(Product.id))
    else:
        query = query.order_by(desc(Product.created_at), desc(Product.id))

    all_matching: List[Product] = query.all()
    # Deduplicate when joinedload or relationships return multiple rows
    unique_products: List[Product] = []
    seen_ids: Set[int] = set()
    for p in all_matching:
        if p.id not in seen_ids:
            seen_ids.add(p.id)
            unique_products.append(p)

    total = len(unique_products)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    safe_page = max(1, min(page, total_pages))
    start = (safe_page - 1) * page_size
    end = start + page_size

    serialized = [serialize_product_list_item(p) for p in unique_products[start:end]]

    return ProductListResponse(
        items=serialized,
        total=total,
        page=safe_page,
        page_size=page_size,
        total_pages=total_pages,
    )


def get_filter_facets(db: Session) -> Tuple[List[str], List[dict]]:
    """Return distinct available sizes and colors from active variants."""
    variants = (
        db.query(ProductVariant)
        .join(ProductVariant.product)
        .filter(Product.is_active.is_(True), ProductVariant.is_active.is_(True))
        .all()
    )
    size_order = ["XS", "S", "M", "L", "XL", "30", "32", "34", "36", "UK 7", "UK 8", "UK 9", "UK 10", "One Size"]
    sizes_set = {v.size for v in variants}
    sizes = sorted(sizes_set, key=lambda s: size_order.index(s) if s in size_order else 999)

    colors_map = {}
    for v in variants:
        key = v.color.strip()
        if key not in colors_map:
            colors_map[key] = v.color_hex
    colors = [{"color": k, "color_hex": v} for k, v in sorted(colors_map.items())]
    return sizes, colors

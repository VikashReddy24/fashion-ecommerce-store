from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database.database import get_db
from app.models.brand import Brand
from app.models.category import Category
from app.models.product import Product
from app.schemas.product import BrandOut, CategoryOut, ProductDetailOut, ProductListResponse
from app.services.product_service import list_products, serialize_product_detail

router = APIRouter(prefix="/api", tags=["Catalog"])


@router.get("/products", response_model=ProductListResponse)
def get_products(
    q: Optional[str] = None,
    category: Optional[str] = None,
    gender: Optional[str] = None,
    brand: Optional[str] = None,
    size: Optional[str] = None,
    color: Optional[str] = None,
    min_price: Optional[Decimal] = Query(default=None, ge=0),
    max_price: Optional[Decimal] = Query(default=None, ge=0),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    in_stock_only: bool = False,
    on_sale: bool = False,
    featured: Optional[bool] = None,
    bestseller: Optional[bool] = None,
    sort: str = "newest",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=48),
    db: Session = Depends(get_db),
):
    return list_products(
        db,
        q=q,
        category=category,
        gender=gender,
        brand=brand,
        size=size,
        color=color,
        min_price=min_price,
        max_price=max_price,
        min_rating=min_rating,
        in_stock_only=in_stock_only,
        on_sale=on_sale,
        featured=featured,
        bestseller=bestseller,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/products/search", response_model=ProductListResponse)
def search_products(
    q: str = Query(min_length=1, max_length=120),
    limit: int = Query(default=12, ge=1, le=30),
    db: Session = Depends(get_db),
):
    return list_products(db, q=q, page=1, page_size=limit)


@router.get("/products/slug/{slug}", response_model=ProductDetailOut)
def get_product_by_slug(slug: str, db: Session = Depends(get_db)):
    product = (
        db.query(Product)
        .options(
            joinedload(Product.category),
            joinedload(Product.brand),
            joinedload(Product.variants),
            joinedload(Product.images),
        )
        .filter(Product.slug == slug, Product.is_active.is_(True))
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return serialize_product_detail(product)


@router.get("/products/{product_id}", response_model=ProductDetailOut)
def get_product_by_id(product_id: int, db: Session = Depends(get_db)):
    product = (
        db.query(Product)
        .options(
            joinedload(Product.category),
            joinedload(Product.brand),
            joinedload(Product.variants),
            joinedload(Product.images),
        )
        .filter(Product.id == product_id, Product.is_active.is_(True))
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return serialize_product_detail(product)


@router.get("/categories", response_model=List[CategoryOut])
def get_categories(db: Session = Depends(get_db)):
    return (
        db.query(Category)
        .filter(Category.is_active.is_(True))
        .order_by(Category.display_order.asc(), Category.name.asc())
        .all()
    )


@router.get("/brands", response_model=List[BrandOut])
def get_brands(db: Session = Depends(get_db)):
    return (
        db.query(Brand)
        .filter(Brand.is_active.is_(True))
        .order_by(Brand.name.asc())
        .all()
    )

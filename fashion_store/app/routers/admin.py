from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.core.dependencies import get_current_admin
from app.database.database import get_db
from app.models.brand import Brand
from app.models.category import Category
from app.models.order import Order, OrderStatus
from app.models.product import Product, ProductImage, ProductVariant
from app.models.user import User, UserRole
from app.schemas.admin import CustomerAdminOut, CustomerStatusUpdate, DashboardMetricsOut, LowStockVariantOut
from app.schemas.order import OrderAdminUpdate, OrderOut
from app.schemas.product import (
    BrandCreate,
    BrandOut,
    BrandUpdate,
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
    ProductCreate,
    ProductDetailOut,
    ProductImageCreate,
    ProductImageOut,
    ProductListResponse,
    ProductUpdate,
    ProductVariantCreate,
    ProductVariantOut,
    ProductVariantUpdate,
)
from app.services.product_service import list_products, serialize_product_detail
from app.utils.formatting import slugify

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"],
    dependencies=[Depends(get_current_admin)],
)


# --- Dashboard Analytics ---
@router.get("/dashboard", response_model=DashboardMetricsOut)
def get_dashboard_metrics(db: Session = Depends(get_db)):
    total_products = db.query(func.count(Product.id)).scalar() or 0
    total_orders = db.query(func.count(Order.id)).scalar() or 0
    total_customers = (
        db.query(func.count(User.id))
        .filter(User.role == UserRole.CUSTOMER.value)
        .scalar()
        or 0
    )
    total_revenue = (
        db.query(func.coalesce(func.sum(Order.total_amount), Decimal("0.00")))
        .filter(Order.status != OrderStatus.CANCELLED.value)
        .scalar()
        or Decimal("0.00")
    )
    pending_orders = (
        db.query(func.count(Order.id))
        .filter(Order.status == OrderStatus.PENDING.value)
        .scalar()
        or 0
    )

    low_stock_variants = (
        db.query(ProductVariant)
        .options(joinedload(ProductVariant.product))
        .filter(
            ProductVariant.is_active.is_(True),
            ProductVariant.stock_quantity <= settings.LOW_STOCK_THRESHOLD,
        )
        .order_by(ProductVariant.stock_quantity.asc())
        .limit(20)
        .all()
    )

    low_stock_out = [
        LowStockVariantOut(
            variant_id=v.id,
            product_id=v.product_id,
            product_name=v.product.name if v.product else "",
            sku=v.sku,
            size=v.size,
            color=v.color,
            stock_quantity=v.stock_quantity,
        )
        for v in low_stock_variants
    ]

    return DashboardMetricsOut(
        total_products=int(total_products),
        total_orders=int(total_orders),
        total_customers=int(total_customers),
        total_revenue=Decimal(str(total_revenue)),
        pending_orders=int(pending_orders),
        low_stock_products=low_stock_out,
    )


# --- Products CRUD ---
@router.get("/products", response_model=ProductListResponse)
def admin_list_products(
    q: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return list_products(db, q=q, page=page, page_size=page_size, include_inactive=True)


@router.get("/products/{product_id}", response_model=ProductDetailOut)
def admin_get_product(product_id: int, db: Session = Depends(get_db)):
    product = (
        db.query(Product)
        .options(
            joinedload(Product.category),
            joinedload(Product.brand),
            joinedload(Product.variants),
            joinedload(Product.images),
        )
        .filter(Product.id == product_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return serialize_product_detail(product)


@router.post("/products", response_model=ProductDetailOut, status_code=status.HTTP_201_CREATED)
def admin_create_product(payload: ProductCreate, db: Session = Depends(get_db)):
    if not db.query(Category).filter(Category.id == payload.category_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    if not db.query(Brand).filter(Brand.id == payload.brand_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brand not found.")

    if payload.discount_price is not None and payload.discount_price >= payload.price:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Discount price must be lower than the regular price.",
        )

    slug = slugify(payload.slug or payload.name)
    base_slug = slug
    counter = 1
    while db.query(Product).filter(Product.slug == slug).first():
        slug = f"{base_slug}-{counter}"
        counter += 1

    product = Product(
        name=payload.name.strip(),
        slug=slug,
        description=payload.description.strip(),
        price=payload.price,
        discount_price=payload.discount_price,
        gender=payload.gender,
        category_id=payload.category_id,
        brand_id=payload.brand_id,
        is_featured=payload.is_featured,
        is_bestseller=payload.is_bestseller,
        is_active=payload.is_active,
    )
    db.add(product)
    db.flush()

    if payload.primary_image_url:
        db.add(
            ProductImage(
                product_id=product.id,
                image_url=payload.primary_image_url.strip(),
                alt_text=product.name,
                is_primary=True,
                sort_order=0,
            )
        )

    db.commit()
    created = (
        db.query(Product)
        .options(
            joinedload(Product.category),
            joinedload(Product.brand),
            joinedload(Product.variants),
            joinedload(Product.images),
        )
        .filter(Product.id == product.id)
        .first()
    )
    return serialize_product_detail(created)


@router.patch("/products/{product_id}", response_model=ProductDetailOut)
def admin_update_product(product_id: int, payload: ProductUpdate, db: Session = Depends(get_db)):
    product = (
        db.query(Product)
        .options(
            joinedload(Product.category),
            joinedload(Product.brand),
            joinedload(Product.variants),
            joinedload(Product.images),
        )
        .filter(Product.id == product_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    data = payload.model_dump(exclude_unset=True)
    if "slug" in data and data["slug"]:
        new_slug = slugify(data["slug"])
        conflict = db.query(Product).filter(Product.slug == new_slug, Product.id != product_id).first()
        if conflict:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Product slug already exists.")
        data["slug"] = new_slug

    new_price = data.get("price", product.price)
    new_discount = data.get("discount_price", product.discount_price)
    if new_discount is not None and new_discount >= new_price:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Discount price must be lower than the regular price.",
        )

    for key, val in data.items():
        setattr(product, key, val)

    db.commit()
    db.refresh(product)
    return serialize_product_detail(product)


@router.delete("/products/{product_id}", status_code=status.HTTP_200_OK)
def admin_delete_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    db.delete(product)
    db.commit()
    return {"message": "Product deleted."}


# --- Variants CRUD ---
@router.post("/products/{product_id}/variants", response_model=ProductVariantOut, status_code=status.HTTP_201_CREATED)
def admin_add_variant(product_id: int, payload: ProductVariantCreate, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    if db.query(ProductVariant).filter(ProductVariant.sku == payload.sku.strip()).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="SKU already exists.")

    dup = (
        db.query(ProductVariant)
        .filter(
            ProductVariant.product_id == product_id,
            ProductVariant.size == payload.size.strip(),
            ProductVariant.color == payload.color.strip(),
        )
        .first()
    )
    if dup:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Variant for this size and color already exists.")

    variant = ProductVariant(
        product_id=product_id,
        size=payload.size.strip(),
        color=payload.color.strip(),
        color_hex=payload.color_hex,
        stock_quantity=payload.stock_quantity,
        sku=payload.sku.strip().upper(),
        is_active=payload.is_active,
    )
    db.add(variant)
    db.commit()
    db.refresh(variant)
    return variant


@router.patch("/variants/{variant_id}", response_model=ProductVariantOut)
def admin_update_variant(variant_id: int, payload: ProductVariantUpdate, db: Session = Depends(get_db)):
    variant = db.query(ProductVariant).filter(ProductVariant.id == variant_id).first()
    if not variant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Variant not found.")

    data = payload.model_dump(exclude_unset=True)
    if "sku" in data and data["sku"]:
        sku_clean = data["sku"].strip().upper()
        conflict = db.query(ProductVariant).filter(ProductVariant.sku == sku_clean, ProductVariant.id != variant_id).first()
        if conflict:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="SKU already exists.")
        data["sku"] = sku_clean

    for key, val in data.items():
        setattr(variant, key, val)

    db.commit()
    db.refresh(variant)
    return variant


@router.delete("/variants/{variant_id}")
def admin_delete_variant(variant_id: int, db: Session = Depends(get_db)):
    variant = db.query(ProductVariant).filter(ProductVariant.id == variant_id).first()
    if not variant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Variant not found.")
    db.delete(variant)
    db.commit()
    return {"message": "Variant deleted."}


# --- Product Images ---
@router.post("/products/{product_id}/images", response_model=ProductImageOut, status_code=status.HTTP_201_CREATED)
def admin_add_product_image(product_id: int, payload: ProductImageCreate, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    if payload.is_primary:
        db.query(ProductImage).filter(ProductImage.product_id == product_id).update({"is_primary": False})

    image = ProductImage(
        product_id=product_id,
        image_url=payload.image_url.strip(),
        alt_text=payload.alt_text.strip() if payload.alt_text else product.name,
        color=payload.color.strip() if payload.color else None,
        is_primary=payload.is_primary,
        sort_order=payload.sort_order,
    )
    db.add(image)
    db.commit()
    db.refresh(image)
    return image


@router.delete("/images/{image_id}")
def admin_delete_product_image(image_id: int, db: Session = Depends(get_db)):
    image = db.query(ProductImage).filter(ProductImage.id == image_id).first()
    if not image:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found.")
    db.delete(image)
    db.commit()
    return {"message": "Image deleted."}


# --- Categories CRUD ---
@router.get("/categories", response_model=List[CategoryOut])
def admin_list_categories(db: Session = Depends(get_db)):
    return db.query(Category).order_by(Category.display_order.asc(), Category.name.asc()).all()


@router.post("/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def admin_create_category(payload: CategoryCreate, db: Session = Depends(get_db)):
    slug = slugify(payload.slug or payload.name)
    if db.query(Category).filter(or_(Category.name == payload.name.strip(), Category.slug == slug)).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Category name or slug already exists.")
    cat = Category(
        name=payload.name.strip(),
        slug=slug,
        description=payload.description,
        image_url=payload.image_url,
        display_order=payload.display_order,
        is_active=payload.is_active,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.patch("/categories/{category_id}", response_model=CategoryOut)
def admin_update_category(category_id: int, payload: CategoryUpdate, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    data = payload.model_dump(exclude_unset=True)
    if "slug" in data and data["slug"]:
        data["slug"] = slugify(data["slug"])
    for key, val in data.items():
        setattr(cat, key, val)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{category_id}")
def admin_delete_category(category_id: int, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    if db.query(Product).filter(Product.category_id == category_id).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot delete a category with assigned products.")
    db.delete(cat)
    db.commit()
    return {"message": "Category deleted."}


# --- Brands CRUD ---
@router.get("/brands", response_model=List[BrandOut])
def admin_list_brands(db: Session = Depends(get_db)):
    return db.query(Brand).order_by(Brand.name.asc()).all()


@router.post("/brands", response_model=BrandOut, status_code=status.HTTP_201_CREATED)
def admin_create_brand(payload: BrandCreate, db: Session = Depends(get_db)):
    slug = slugify(payload.slug or payload.name)
    if db.query(Brand).filter(or_(Brand.name == payload.name.strip(), Brand.slug == slug)).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Brand name or slug already exists.")
    brand = Brand(
        name=payload.name.strip(),
        slug=slug,
        description=payload.description,
        is_active=payload.is_active,
    )
    db.add(brand)
    db.commit()
    db.refresh(brand)
    return brand


@router.patch("/brands/{brand_id}", response_model=BrandOut)
def admin_update_brand(brand_id: int, payload: BrandUpdate, db: Session = Depends(get_db)):
    brand = db.query(Brand).filter(Brand.id == brand_id).first()
    if not brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brand not found.")
    data = payload.model_dump(exclude_unset=True)
    if "slug" in data and data["slug"]:
        data["slug"] = slugify(data["slug"])
    for key, val in data.items():
        setattr(brand, key, val)
    db.commit()
    db.refresh(brand)
    return brand


@router.delete("/brands/{brand_id}")
def admin_delete_brand(brand_id: int, db: Session = Depends(get_db)):
    brand = db.query(Brand).filter(Brand.id == brand_id).first()
    if not brand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brand not found.")
    if db.query(Product).filter(Product.brand_id == brand_id).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot delete a brand with assigned products.")
    db.delete(brand)
    db.commit()
    return {"message": "Brand deleted."}


# --- Orders Management ---
@router.get("/orders", response_model=List[OrderOut])
def admin_list_orders(
    q: Optional[str] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
):
    query = db.query(Order).options(joinedload(Order.items))
    if status_filter:
        query = query.filter(Order.status == status_filter)
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Order.order_number.ilike(term),
                Order.shipping_full_name.ilike(term),
                Order.shipping_city.ilike(term),
            )
        )
    return query.order_by(Order.created_at.desc()).all()


@router.get("/orders/{order_id}", response_model=OrderOut)
def admin_get_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).options(joinedload(Order.items)).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return order


@router.patch("/orders/{order_id}", response_model=OrderOut)
def admin_update_order(order_id: int, payload: OrderAdminUpdate, db: Session = Depends(get_db)):
    order_query = db.query(Order).options(joinedload(Order.items)).filter(Order.id == order_id)
    if db.bind and db.bind.dialect.name != "sqlite":
        order_query = order_query.with_for_update()

    order = order_query.first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    previous_status = order.status
    if (
        previous_status == OrderStatus.CANCELLED.value
        and payload.status is not None
        and payload.status != OrderStatus.CANCELLED.value
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cancelled orders cannot be reopened once inventory has been restored.",
        )

    should_restore_stock = (
        payload.status == OrderStatus.CANCELLED.value
        and previous_status != OrderStatus.CANCELLED.value
    )

    if should_restore_stock:
        for item in order.items:
            if item.variant_id is None:
                continue
            variant_query = db.query(ProductVariant).filter(ProductVariant.id == item.variant_id)
            if db.bind and db.bind.dialect.name != "sqlite":
                variant_query = variant_query.with_for_update()
            variant = variant_query.first()
            if variant:
                variant.stock_quantity += item.quantity

    if payload.status is not None:
        order.status = payload.status
    if payload.payment_status is not None:
        order.payment_status = payload.payment_status

    try:
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update order status due to a database error.",
        ) from exc

    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.id == order.id)
        .first()
    )


# --- Customers Management ---
@router.get("/customers", response_model=List[CustomerAdminOut])
def admin_list_customers(db: Session = Depends(get_db)):
    customers = (
        db.query(User)
        .filter(User.role == UserRole.CUSTOMER.value)
        .order_by(User.created_at.desc())
        .all()
    )

    result: List[CustomerAdminOut] = []
    for c in customers:
        order_stats = (
            db.query(func.count(Order.id), func.coalesce(func.sum(Order.total_amount), Decimal("0.00")))
            .filter(Order.user_id == c.id, Order.status != OrderStatus.CANCELLED.value)
            .first()
        )
        result.append(
            CustomerAdminOut(
                id=c.id,
                first_name=c.first_name,
                last_name=c.last_name,
                username=c.username,
                email=c.email,
                phone=c.phone,
                role=c.role,
                is_active=c.is_active,
                order_count=int(order_stats[0] or 0),
                total_spent=Decimal(str(order_stats[1] or "0.00")),
                created_at=c.created_at,
            )
        )
    return result


@router.get("/customers/{customer_id}/orders", response_model=List[OrderOut])
def admin_customer_orders(customer_id: int, db: Session = Depends(get_db)):
    customer = db.query(User).filter(User.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found.")
    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.user_id == customer_id)
        .order_by(Order.created_at.desc())
        .all()
    )


@router.patch("/customers/{customer_id}/status", response_model=CustomerAdminOut)
def admin_toggle_customer_status(
    customer_id: int,
    payload: CustomerStatusUpdate,
    db: Session = Depends(get_db),
):
    customer = db.query(User).filter(User.id == customer_id, User.role == UserRole.CUSTOMER.value).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found.")

    customer.is_active = payload.is_active
    db.commit()
    db.refresh(customer)

    order_stats = (
        db.query(func.count(Order.id), func.coalesce(func.sum(Order.total_amount), Decimal("0.00")))
        .filter(Order.user_id == customer.id, Order.status != OrderStatus.CANCELLED.value)
        .first()
    )
    return CustomerAdminOut(
        id=customer.id,
        first_name=customer.first_name,
        last_name=customer.last_name,
        username=customer.username,
        email=customer.email,
        phone=customer.phone,
        role=customer.role,
        is_active=customer.is_active,
        order_count=int(order_stats[0] or 0),
        total_spent=Decimal(str(order_stats[1] or "0.00")),
        created_at=customer.created_at,
    )

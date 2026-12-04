from decimal import Decimal, ROUND_HALF_UP
from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.models.cart import Cart, CartItem
from app.models.product import Product, ProductVariant
from app.schemas.cart import CartItemOut, CartSummaryOut


def _money(val: Decimal) -> Decimal:
    return val.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def get_or_create_cart(db: Session, user_id: int) -> Cart:
    cart = (
        db.query(Cart)
        .options(
            joinedload(Cart.items)
            .joinedload(CartItem.variant)
            .joinedload(ProductVariant.product)
            .joinedload(Product.brand),
            joinedload(Cart.items)
            .joinedload(CartItem.variant)
            .joinedload(ProductVariant.product)
            .joinedload(Product.images),
        )
        .filter(Cart.user_id == user_id)
        .first()
    )
    if cart:
        return cart

    cart = Cart(user_id=user_id)
    db.add(cart)
    db.commit()
    db.refresh(cart)
    return cart


def build_cart_summary(cart: Cart) -> CartSummaryOut:
    items_out: List[CartItemOut] = []
    subtotal = Decimal("0.00")
    original_subtotal = Decimal("0.00")
    total_items = 0

    for item in cart.items:
        variant = item.variant
        if not variant or not variant.product or not variant.product.is_active or not variant.is_active:
            continue

        product = variant.product
        unit_price = _money(product.effective_price)
        original_price = _money(product.price)
        line_total = _money(unit_price * item.quantity)
        original_line_total = _money(original_price * item.quantity)

        # Pick color-specific image if available
        image_url = product.primary_image_url
        for img in product.images:
            if img.color and img.color.lower() == variant.color.lower():
                image_url = img.image_url
                break

        subtotal += line_total
        original_subtotal += original_line_total
        total_items += item.quantity

        items_out.append(
            CartItemOut(
                id=item.id,
                variant_id=variant.id,
                product_id=product.id,
                product_name=product.name,
                product_slug=product.slug,
                brand_name=product.brand.name if product.brand else "",
                image_url=image_url,
                size=variant.size,
                color=variant.color,
                color_hex=variant.color_hex,
                sku=variant.sku,
                unit_price=unit_price,
                original_price=original_price,
                quantity=item.quantity,
                available_stock=variant.stock_quantity,
                line_total=line_total,
            )
        )

    subtotal = _money(subtotal)
    discount_total = _money(max(Decimal("0.00"), original_subtotal - subtotal))

    if subtotal == Decimal("0.00"):
        shipping_fee = Decimal("0.00")
        tax_amount = Decimal("0.00")
        amount_to_free = settings.FREE_SHIPPING_THRESHOLD
    else:
        if subtotal >= settings.FREE_SHIPPING_THRESHOLD:
            shipping_fee = Decimal("0.00")
            amount_to_free = Decimal("0.00")
        else:
            shipping_fee = _money(settings.STANDARD_SHIPPING_FEE)
            amount_to_free = _money(settings.FREE_SHIPPING_THRESHOLD - subtotal)
        tax_amount = _money(subtotal * settings.TAX_RATE)

    total_amount = _money(subtotal + shipping_fee + tax_amount)

    return CartSummaryOut(
        items=items_out,
        total_items=total_items,
        subtotal=subtotal,
        discount_total=discount_total,
        shipping_fee=shipping_fee,
        tax_amount=tax_amount,
        total_amount=total_amount,
        free_shipping_threshold=settings.FREE_SHIPPING_THRESHOLD,
        amount_to_free_shipping=amount_to_free,
    )


def add_item_to_cart(db: Session, user_id: int, variant_id: int, quantity: int) -> CartSummaryOut:
    variant = (
        db.query(ProductVariant)
        .options(joinedload(ProductVariant.product))
        .filter(ProductVariant.id == variant_id)
        .first()
    )
    if not variant or not variant.is_active or not variant.product or not variant.product.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected product variant is unavailable.")

    if variant.stock_quantity <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This variant is currently out of stock.")

    cart = get_or_create_cart(db, user_id)
    existing_item = (
        db.query(CartItem)
        .filter(CartItem.cart_id == cart.id, CartItem.variant_id == variant_id)
        .first()
    )

    new_qty = quantity + (existing_item.quantity if existing_item else 0)
    if new_qty > variant.stock_quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {variant.stock_quantity} unit(s) available for {variant.size} / {variant.color}.",
        )

    if existing_item:
        existing_item.quantity = new_qty
    else:
        db.add(CartItem(cart_id=cart.id, variant_id=variant_id, quantity=quantity))

    db.commit()
    refreshed_cart = get_or_create_cart(db, user_id)
    return build_cart_summary(refreshed_cart)


def update_cart_item_quantity(db: Session, user_id: int, item_id: int, quantity: int) -> CartSummaryOut:
    cart = get_or_create_cart(db, user_id)
    item = (
        db.query(CartItem)
        .options(joinedload(CartItem.variant))
        .filter(CartItem.id == item_id, CartItem.cart_id == cart.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found.")

    if not item.variant or not item.variant.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Variant is no longer available.")

    if quantity > item.variant.stock_quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {item.variant.stock_quantity} unit(s) available in stock.",
        )

    item.quantity = quantity
    db.commit()
    refreshed_cart = get_or_create_cart(db, user_id)
    return build_cart_summary(refreshed_cart)


def remove_cart_item(db: Session, user_id: int, item_id: int) -> CartSummaryOut:
    cart = get_or_create_cart(db, user_id)
    item = db.query(CartItem).filter(CartItem.id == item_id, CartItem.cart_id == cart.id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found.")

    db.delete(item)
    db.commit()
    refreshed_cart = get_or_create_cart(db, user_id)
    return build_cart_summary(refreshed_cart)

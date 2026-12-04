from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
import secrets

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.cart import Cart, CartItem
from app.models.order import Order, OrderItem, OrderStatus, PaymentMethod, PaymentStatus
from app.models.product import ProductVariant
from app.schemas.order import CheckoutRequest
from app.services.cart_service import build_cart_summary, get_or_create_cart


def _generate_order_number() -> str:
    date_part = datetime.now(timezone.utc).strftime("%Y%m%d")
    random_part = secrets.token_hex(3).upper()
    return f"VLR-{date_part}-{random_part}"


def create_order_from_cart(db: Session, user_id: int, payload: CheckoutRequest) -> Order:
    """Atomically validate cart stock, create order with snapshots, deduct stock, and clear cart."""
    cart = get_or_create_cart(db, user_id)
    if not cart.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your shopping bag is empty.",
        )

    summary = build_cart_summary(cart)
    if not summary.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No available items found in your shopping bag.",
        )

    # Validate & lock variants before deducting inventory
    locked_variants = {}
    for cart_item in cart.items:
        variant_query = db.query(ProductVariant).filter(ProductVariant.id == cart_item.variant_id)
        if db.bind and db.bind.dialect.name != "sqlite":
            variant_query = variant_query.with_for_update()

        variant = variant_query.first()
        if not variant or not variant.is_active or not variant.product or not variant.product.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An item in your bag is no longer available.",
            )

        if variant.stock_quantity < cart_item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Insufficient stock for {variant.product.name} "
                    f"({variant.size} / {variant.color}). Available: {variant.stock_quantity}."
                ),
            )
        locked_variants[variant.id] = variant

    is_online_demo = payload.payment_method == PaymentMethod.ONLINE_DEMO.value
    order = Order(
        order_number=_generate_order_number(),
        user_id=user_id,
        status=OrderStatus.CONFIRMED.value if is_online_demo else OrderStatus.PENDING.value,
        payment_method=payload.payment_method,
        payment_status=PaymentStatus.PAID.value if is_online_demo else PaymentStatus.PENDING.value,
        subtotal=summary.subtotal,
        discount_amount=summary.discount_total,
        shipping_fee=summary.shipping_fee,
        tax_amount=summary.tax_amount,
        total_amount=summary.total_amount,
        shipping_full_name=payload.shipping_full_name.strip(),
        shipping_phone=payload.shipping_phone.strip(),
        shipping_address=payload.shipping_address.strip(),
        shipping_city=payload.shipping_city.strip(),
        shipping_state=payload.shipping_state.strip(),
        shipping_postal_code=payload.shipping_postal_code.strip(),
        shipping_country=payload.shipping_country.strip(),
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(order)
    db.flush()

    for item_summary in summary.items:
        variant = locked_variants[item_summary.variant_id]
        variant.stock_quantity -= item_summary.quantity
        if variant.stock_quantity < 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Stock validation failed during checkout.",
            )

        db.add(
            OrderItem(
                order_id=order.id,
                product_id=item_summary.product_id,
                variant_id=item_summary.variant_id,
                product_name_snapshot=item_summary.product_name,
                brand_name_snapshot=item_summary.brand_name,
                size_snapshot=item_summary.size,
                color_snapshot=item_summary.color,
                sku_snapshot=item_summary.sku,
                image_url_snapshot=item_summary.image_url,
                unit_price=item_summary.unit_price.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
                quantity=item_summary.quantity,
                line_total=item_summary.line_total.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP),
            )
        )

    # Clear cart items after successful order creation
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    db.commit()

    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.id == order.id)
        .first()
    )

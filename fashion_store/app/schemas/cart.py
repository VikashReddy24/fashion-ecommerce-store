from decimal import Decimal
from typing import List

from pydantic import BaseModel, Field


class CartItemAddRequest(BaseModel):
    variant_id: int
    quantity: int = Field(default=1, ge=1, le=20)


class CartItemUpdateRequest(BaseModel):
    quantity: int = Field(ge=1, le=20)


class CartItemOut(BaseModel):
    id: int
    variant_id: int
    product_id: int
    product_name: str
    product_slug: str
    brand_name: str
    image_url: str
    size: str
    color: str
    color_hex: str
    sku: str
    unit_price: Decimal
    original_price: Decimal
    quantity: int
    available_stock: int
    line_total: Decimal


class CartSummaryOut(BaseModel):
    items: List[CartItemOut]
    total_items: int
    subtotal: Decimal
    discount_total: Decimal
    shipping_fee: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    free_shipping_threshold: Decimal
    amount_to_free_shipping: Decimal

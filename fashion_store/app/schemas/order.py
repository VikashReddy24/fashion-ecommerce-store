from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class CheckoutRequest(BaseModel):
    shipping_full_name: str = Field(min_length=2, max_length=160)
    shipping_phone: str = Field(min_length=7, max_length=25)
    shipping_address: str = Field(min_length=5, max_length=500)
    shipping_city: str = Field(min_length=2, max_length=100)
    shipping_state: str = Field(min_length=2, max_length=100)
    shipping_postal_code: str = Field(min_length=4, max_length=20)
    shipping_country: str = Field(default="India", min_length=2, max_length=100)
    payment_method: str = Field(pattern=r"^(cod|online_demo)$")
    notes: Optional[str] = Field(default=None, max_length=500)


class OrderItemOut(BaseModel):
    id: int
    product_id: Optional[int] = None
    variant_id: Optional[int] = None
    product_name_snapshot: str
    brand_name_snapshot: str
    size_snapshot: str
    color_snapshot: str
    sku_snapshot: str
    image_url_snapshot: str
    unit_price: Decimal
    quantity: int
    line_total: Decimal

    model_config = ConfigDict(from_attributes=True)


class OrderOut(BaseModel):
    id: int
    order_number: str
    user_id: int
    status: str
    payment_method: str
    payment_status: str
    subtotal: Decimal
    discount_amount: Decimal
    shipping_fee: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    shipping_full_name: str
    shipping_phone: str
    shipping_address: str
    shipping_city: str
    shipping_state: str
    shipping_postal_code: str
    shipping_country: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    items: List[OrderItemOut] = []

    model_config = ConfigDict(from_attributes=True)


class OrderAdminUpdate(BaseModel):
    status: Optional[str] = Field(
        default=None,
        pattern=r"^(Pending|Confirmed|Processing|Shipped|Delivered|Cancelled)$",
    )
    payment_status: Optional[str] = Field(
        default=None,
        pattern=r"^(Pending|Paid|Failed|Refunded)$",
    )

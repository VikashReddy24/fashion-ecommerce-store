from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, ConfigDict


class LowStockVariantOut(BaseModel):
    variant_id: int
    product_id: int
    product_name: str
    sku: str
    size: str
    color: str
    stock_quantity: int


class DashboardMetricsOut(BaseModel):
    total_products: int
    total_orders: int
    total_customers: int
    total_revenue: Decimal
    pending_orders: int
    low_stock_products: List[LowStockVariantOut]


class CustomerAdminOut(BaseModel):
    id: int
    first_name: str
    last_name: str
    username: str
    email: str
    phone: Optional[str] = None
    role: str
    is_active: bool
    order_count: int
    total_spent: Decimal
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class CustomerStatusUpdate(BaseModel):
    is_active: bool

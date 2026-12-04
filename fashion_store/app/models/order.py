from decimal import Decimal
import enum
from typing import List, Optional

from sqlalchemy import DECIMAL, Enum, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin


class OrderStatus(str, enum.Enum):
    PENDING = "Pending"
    CONFIRMED = "Confirmed"
    PROCESSING = "Processing"
    SHIPPED = "Shipped"
    DELIVERED = "Delivered"
    CANCELLED = "Cancelled"


class PaymentMethod(str, enum.Enum):
    COD = "cod"
    ONLINE_DEMO = "online_demo"


class PaymentStatus(str, enum.Enum):
    PENDING = "Pending"
    PAID = "Paid"
    FAILED = "Failed"
    REFUNDED = "Refunded"


class Order(TimestampMixin, Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_number: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), index=True, nullable=False
    )

    status: Mapped[str] = mapped_column(
        Enum(
            OrderStatus.PENDING.value,
            OrderStatus.CONFIRMED.value,
            OrderStatus.PROCESSING.value,
            OrderStatus.SHIPPED.value,
            OrderStatus.DELIVERED.value,
            OrderStatus.CANCELLED.value,
            name="order_status_enum",
        ),
        default=OrderStatus.PENDING.value,
        nullable=False,
    )
    payment_method: Mapped[str] = mapped_column(
        Enum(
            PaymentMethod.COD.value,
            PaymentMethod.ONLINE_DEMO.value,
            name="payment_method_enum",
        ),
        nullable=False,
    )
    payment_status: Mapped[str] = mapped_column(
        Enum(
            PaymentStatus.PENDING.value,
            PaymentStatus.PAID.value,
            PaymentStatus.FAILED.value,
            PaymentStatus.REFUNDED.value,
            name="payment_status_enum",
        ),
        default=PaymentStatus.PENDING.value,
        nullable=False,
    )

    subtotal: Mapped[Decimal] = mapped_column(DECIMAL(10, 2), nullable=False)
    discount_amount: Mapped[Decimal] = mapped_column(DECIMAL(10, 2), default=Decimal("0.00"), nullable=False)
    shipping_fee: Mapped[Decimal] = mapped_column(DECIMAL(10, 2), default=Decimal("0.00"), nullable=False)
    tax_amount: Mapped[Decimal] = mapped_column(DECIMAL(10, 2), default=Decimal("0.00"), nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(DECIMAL(10, 2), nullable=False)

    shipping_full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    shipping_phone: Mapped[str] = mapped_column(String(25), nullable=False)
    shipping_address: Mapped[str] = mapped_column(Text, nullable=False)
    shipping_city: Mapped[str] = mapped_column(String(100), nullable=False)
    shipping_state: Mapped[str] = mapped_column(String(100), nullable=False)
    shipping_postal_code: Mapped[str] = mapped_column(String(20), nullable=False)
    shipping_country: Mapped[str] = mapped_column(String(100), default="India", nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    user: Mapped["User"] = relationship("User", back_populates="orders")
    items: Mapped[List["OrderItem"]] = relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan",
        order_by="OrderItem.id",
    )

    __table_args__ = (
        Index("ix_orders_user_created", "user_id", "created_at"),
        Index("ix_orders_status", "status"),
    )


class OrderItem(TimestampMixin, Base):
    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("orders.id", ondelete="CASCADE"), index=True, nullable=False
    )
    product_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("products.id", ondelete="SET NULL"), nullable=True
    )
    variant_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("product_variants.id", ondelete="SET NULL"), nullable=True
    )

    # Immutable snapshots so historical orders remain accurate if catalog changes
    product_name_snapshot: Mapped[str] = mapped_column(String(200), nullable=False)
    brand_name_snapshot: Mapped[str] = mapped_column(String(100), nullable=False)
    size_snapshot: Mapped[str] = mapped_column(String(20), nullable=False)
    color_snapshot: Mapped[str] = mapped_column(String(50), nullable=False)
    sku_snapshot: Mapped[str] = mapped_column(String(80), nullable=False)
    image_url_snapshot: Mapped[str] = mapped_column(String(500), nullable=False)

    unit_price: Mapped[Decimal] = mapped_column(DECIMAL(10, 2), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    line_total: Mapped[Decimal] = mapped_column(DECIMAL(10, 2), nullable=False)

    order: Mapped["Order"] = relationship("Order", back_populates="items")

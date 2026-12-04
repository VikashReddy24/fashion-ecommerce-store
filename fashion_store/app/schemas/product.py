from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator


def validate_image_reference(value: Optional[str]) -> Optional[str]:
    """Allow safe site-relative image paths (/static/...) or valid http(s) URLs."""
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if "\\" in cleaned or ".." in cleaned:
        raise ValueError("Image URL or path contains invalid characters.")
    lower = cleaned.lower()
    if lower.startswith(("javascript:", "data:", "vbscript:")):
        raise ValueError("Unsupported image URI scheme.")
    if cleaned.startswith("/"):
        if cleaned.startswith("//"):
            raise ValueError("Relative image path must start with a single '/'.")
        return cleaned
    parsed = urlsplit(cleaned)
    if parsed.scheme in {"http", "https"} and parsed.netloc:
        return cleaned
    raise ValueError("Provide a valid http(s) URL or site-relative path starting with '/'.")


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    display_order: int
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class CategoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    slug: Optional[str] = Field(default=None, max_length=120)
    description: Optional[str] = None
    image_url: Optional[str] = None
    display_order: int = 0
    is_active: bool = True

    @field_validator("image_url")
    @classmethod
    def check_image_url(cls, v: Optional[str]) -> Optional[str]:
        return validate_image_reference(v)


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    slug: Optional[str] = Field(default=None, max_length=120)
    description: Optional[str] = None
    image_url: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None

    @field_validator("image_url")
    @classmethod
    def check_image_url(cls, v: Optional[str]) -> Optional[str]:
        return validate_image_reference(v)


class BrandOut(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class BrandCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    slug: Optional[str] = Field(default=None, max_length=120)
    description: Optional[str] = None
    is_active: bool = True


class BrandUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    slug: Optional[str] = Field(default=None, max_length=120)
    description: Optional[str] = None
    is_active: Optional[bool] = None


class ProductVariantOut(BaseModel):
    id: int
    product_id: int
    size: str
    color: str
    color_hex: str
    stock_quantity: int
    sku: str
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class ProductVariantCreate(BaseModel):
    size: str = Field(min_length=1, max_length=20)
    color: str = Field(min_length=1, max_length=50)
    color_hex: str = Field(default="#171717", pattern=r"^#[0-9A-Fa-f]{6}$")
    stock_quantity: int = Field(ge=0)
    sku: str = Field(min_length=2, max_length=80)
    is_active: bool = True


class ProductVariantUpdate(BaseModel):
    size: Optional[str] = Field(default=None, min_length=1, max_length=20)
    color: Optional[str] = Field(default=None, min_length=1, max_length=50)
    color_hex: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    stock_quantity: Optional[int] = Field(default=None, ge=0)
    sku: Optional[str] = Field(default=None, min_length=2, max_length=80)
    is_active: Optional[bool] = None


class ProductImageOut(BaseModel):
    id: int
    product_id: int
    image_url: str
    alt_text: Optional[str] = None
    color: Optional[str] = None
    is_primary: bool
    sort_order: int

    model_config = ConfigDict(from_attributes=True)


class ProductImageCreate(BaseModel):
    image_url: str = Field(min_length=2, max_length=500)
    alt_text: Optional[str] = Field(default=None, max_length=255)
    color: Optional[str] = Field(default=None, max_length=50)
    is_primary: bool = False
    sort_order: int = 0

    @field_validator("image_url")
    @classmethod
    def check_image_url(cls, v: str) -> str:
        validated = validate_image_reference(v)
        if not validated:
            raise ValueError("Image URL is required.")
        return validated


class ColorSwatchOut(BaseModel):
    color: str
    color_hex: str


class ProductListItemOut(BaseModel):
    id: int
    name: str
    slug: str
    price: Decimal
    discount_price: Optional[Decimal] = None
    effective_price: Decimal
    gender: str
    category_id: int
    category_name: str
    category_slug: str
    brand_id: int
    brand_name: str
    brand_slug: str
    rating_avg: Decimal
    review_count: int
    is_featured: bool
    is_bestseller: bool
    is_active: bool
    primary_image: str
    in_stock: bool
    total_stock: int
    color_swatches: List[ColorSwatchOut] = []
    created_at: datetime


class ProductDetailOut(ProductListItemOut):
    description: str
    variants: List[ProductVariantOut] = []
    images: List[ProductImageOut] = []


class ProductListResponse(BaseModel):
    items: List[ProductListItemOut]
    total: int
    page: int
    page_size: int
    total_pages: int


class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    slug: Optional[str] = Field(default=None, max_length=220)
    description: str = Field(min_length=10)
    price: Decimal = Field(gt=0)
    discount_price: Optional[Decimal] = Field(default=None, ge=0)
    gender: str = Field(default="unisex", pattern=r"^(men|women|unisex)$")
    category_id: int
    brand_id: int
    is_featured: bool = False
    is_bestseller: bool = False
    is_active: bool = True
    primary_image_url: Optional[str] = None

    @field_validator("primary_image_url")
    @classmethod
    def check_primary_image_url(cls, v: Optional[str]) -> Optional[str]:
        return validate_image_reference(v)


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    slug: Optional[str] = Field(default=None, max_length=220)
    description: Optional[str] = Field(default=None, min_length=10)
    price: Optional[Decimal] = Field(default=None, gt=0)
    discount_price: Optional[Decimal] = Field(default=None, ge=0)
    gender: Optional[str] = Field(default=None, pattern=r"^(men|women|unisex)$")
    category_id: Optional[int] = None
    brand_id: Optional[int] = None
    is_featured: Optional[bool] = None
    is_bestseller: Optional[bool] = None
    is_active: Optional[bool] = None

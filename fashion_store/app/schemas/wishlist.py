from typing import List

from pydantic import BaseModel

from app.schemas.product import ProductListItemOut


class WishlistAddRequest(BaseModel):
    product_id: int


class WishlistOut(BaseModel):
    items: List[ProductListItemOut]

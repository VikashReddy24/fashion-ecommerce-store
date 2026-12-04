from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class ReviewCreateRequest(BaseModel):
    rating: int = Field(ge=1, le=5)
    title: Optional[str] = Field(default=None, max_length=150)
    comment: str = Field(min_length=5, max_length=2000)


class ReviewOut(BaseModel):
    id: int
    product_id: int
    user_id: int
    author_name: str
    rating: int
    title: Optional[str] = None
    comment: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

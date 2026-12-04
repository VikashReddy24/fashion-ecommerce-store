from typing import List, Optional

from pydantic import BaseModel, Field


class SizeRecommendationRequest(BaseModel):
    product_id: Optional[int] = None
    category_slug: Optional[str] = None
    height_cm: float = Field(ge=120, le=230)
    weight_kg: float = Field(ge=30, le=200)
    chest_cm: Optional[float] = Field(default=None, ge=60, le=160)
    waist_cm: Optional[float] = Field(default=None, ge=50, le=150)
    hip_cm: Optional[float] = Field(default=None, ge=60, le=165)
    fit_preference: str = Field(default="regular", pattern=r"^(slim|regular|relaxed)$")


class SizeRecommendationOut(BaseModel):
    recommended_size: str
    confidence_note: str
    explanation: str
    disclaimer: str
    available_sizes: List[str]

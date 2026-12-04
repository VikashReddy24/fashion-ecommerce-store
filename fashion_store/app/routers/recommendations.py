from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.schemas.size import SizeRecommendationOut, SizeRecommendationRequest
from app.services.size_recommendation import recommend_size

router = APIRouter(prefix="/api", tags=["Size Recommendation"])


@router.post("/size-recommendation", response_model=SizeRecommendationOut)
def get_size_recommendation(
    payload: SizeRecommendationRequest,
    db: Session = Depends(get_db),
):
    return recommend_size(db, payload)

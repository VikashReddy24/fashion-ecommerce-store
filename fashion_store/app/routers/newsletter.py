from fastapi import APIRouter, Depends, Request, status
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.newsletter import NewsletterSubscription
from app.schemas.newsletter import NewsletterRequest, NewsletterResponse

router = APIRouter(prefix="/api", tags=["Newsletter"])
limiter = Limiter(key_func=get_remote_address)


@router.post("/newsletter", response_model=NewsletterResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
def subscribe_newsletter(
    request: Request,
    payload: NewsletterRequest,
    db: Session = Depends(get_db),
):
    existing = (
        db.query(NewsletterSubscription)
        .filter(NewsletterSubscription.email == payload.email)
        .first()
    )
    if existing:
        if not existing.is_active:
            existing.is_active = True
            db.commit()
        return NewsletterResponse(
            message="You are already subscribed to VÉLORA Private Dispatch.",
            email=payload.email,
        )

    db.add(NewsletterSubscription(email=payload.email, is_active=True))
    db.commit()
    return NewsletterResponse(
        message="Welcome to VÉLORA Private Dispatch.",
        email=payload.email,
    )

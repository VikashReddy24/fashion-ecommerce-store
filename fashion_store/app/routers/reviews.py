from decimal import Decimal, ROUND_HALF_UP
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.dependencies import get_current_user
from app.database.database import get_db
from app.models.product import Product
from app.models.review import Review
from app.models.user import User
from app.schemas.review import ReviewCreateRequest, ReviewOut

router = APIRouter(prefix="/api/products", tags=["Reviews"])


def _serialize_review(review: Review) -> ReviewOut:
    author_name = review.user.full_name if review.user else "VÉLORA Client"
    return ReviewOut(
        id=review.id,
        product_id=review.product_id,
        user_id=review.user_id,
        author_name=author_name,
        rating=review.rating,
        title=review.title,
        comment=review.comment,
        created_at=review.created_at,
        updated_at=review.updated_at,
    )


def _recalculate_product_rating(db: Session, product: Product) -> None:
    avg_val, count_val = (
        db.query(func.avg(Review.rating), func.count(Review.id))
        .filter(Review.product_id == product.id)
        .first()
    )
    product.review_count = int(count_val or 0)
    if avg_val is not None:
        product.rating_avg = Decimal(str(avg_val)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    else:
        product.rating_avg = Decimal("0.00")


@router.get("/{product_id}/reviews", response_model=List[ReviewOut])
def get_product_reviews(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id, Product.is_active.is_(True)).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    reviews = (
        db.query(Review)
        .options(joinedload(Review.user))
        .filter(Review.product_id == product_id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return [_serialize_review(r) for r in reviews]


@router.post("/{product_id}/reviews", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def upsert_product_review(
    product_id: int,
    payload: ReviewCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == product_id, Product.is_active.is_(True)).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    existing = (
        db.query(Review)
        .filter(Review.product_id == product_id, Review.user_id == current_user.id)
        .first()
    )
    if existing:
        existing.rating = payload.rating
        existing.title = payload.title.strip() if payload.title else None
        existing.comment = payload.comment.strip()
        review = existing
    else:
        review = Review(
            product_id=product_id,
            user_id=current_user.id,
            rating=payload.rating,
            title=payload.title.strip() if payload.title else None,
            comment=payload.comment.strip(),
        )
        db.add(review)

    db.flush()
    _recalculate_product_rating(db, product)
    db.commit()
    db.refresh(review)

    review = (
        db.query(Review)
        .options(joinedload(Review.user))
        .filter(Review.id == review.id)
        .first()
    )
    return _serialize_review(review)

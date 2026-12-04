from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.database import get_db
from app.models.user import User
from app.schemas.cart import CartItemAddRequest, CartItemUpdateRequest, CartSummaryOut
from app.services.cart_service import (
    add_item_to_cart,
    build_cart_summary,
    get_or_create_cart,
    remove_cart_item,
    update_cart_item_quantity,
)

router = APIRouter(prefix="/api/cart", tags=["Cart"])


@router.get("", response_model=CartSummaryOut)
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = get_or_create_cart(db, current_user.id)
    return build_cart_summary(cart)


@router.post("/items", response_model=CartSummaryOut, status_code=status.HTTP_201_CREATED)
def add_cart_item(
    payload: CartItemAddRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return add_item_to_cart(db, current_user.id, payload.variant_id, payload.quantity)


@router.patch("/items/{item_id}", response_model=CartSummaryOut)
def update_cart_item(
    item_id: int,
    payload: CartItemUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return update_cart_item_quantity(db, current_user.id, item_id, payload.quantity)


@router.delete("/items/{item_id}", response_model=CartSummaryOut)
def delete_cart_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return remove_cart_item(db, current_user.id, item_id)

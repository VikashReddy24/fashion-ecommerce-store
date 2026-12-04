from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.dependencies import get_current_user
from app.database.database import get_db
from app.models.product import Product
from app.models.user import User
from app.models.wishlist import Wishlist, WishlistItem
from app.schemas.wishlist import WishlistAddRequest, WishlistOut
from app.services.product_service import serialize_product_list_item

router = APIRouter(prefix="/api/wishlist", tags=["Wishlist"])


def _get_or_create_wishlist(db: Session, user_id: int) -> Wishlist:
    wishlist = (
        db.query(Wishlist)
        .options(
            joinedload(Wishlist.items)
            .joinedload(WishlistItem.product)
            .joinedload(Product.category),
            joinedload(Wishlist.items)
            .joinedload(WishlistItem.product)
            .joinedload(Product.brand),
            joinedload(Wishlist.items)
            .joinedload(WishlistItem.product)
            .joinedload(Product.variants),
            joinedload(Wishlist.items)
            .joinedload(WishlistItem.product)
            .joinedload(Product.images),
        )
        .filter(Wishlist.user_id == user_id)
        .first()
    )
    if wishlist:
        return wishlist

    wishlist = Wishlist(user_id=user_id)
    db.add(wishlist)
    db.commit()
    db.refresh(wishlist)
    return wishlist


@router.get("", response_model=WishlistOut)
def get_wishlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    wishlist = _get_or_create_wishlist(db, current_user.id)
    items = [
        serialize_product_list_item(wi.product)
        for wi in wishlist.items
        if wi.product and wi.product.is_active
    ]
    return WishlistOut(items=items)


@router.post("", response_model=WishlistOut, status_code=status.HTTP_201_CREATED)
def add_to_wishlist(
    payload: WishlistAddRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = (
        db.query(Product)
        .filter(Product.id == payload.product_id, Product.is_active.is_(True))
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    wishlist = _get_or_create_wishlist(db, current_user.id)
    existing = (
        db.query(WishlistItem)
        .filter(WishlistItem.wishlist_id == wishlist.id, WishlistItem.product_id == product.id)
        .first()
    )
    if not existing:
        db.add(WishlistItem(wishlist_id=wishlist.id, product_id=product.id))
        db.commit()

    refreshed = _get_or_create_wishlist(db, current_user.id)
    items = [
        serialize_product_list_item(wi.product)
        for wi in refreshed.items
        if wi.product and wi.product.is_active
    ]
    return WishlistOut(items=items)


@router.delete("/{product_id}", response_model=WishlistOut)
def remove_from_wishlist(
    product_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    wishlist = _get_or_create_wishlist(db, current_user.id)
    item = (
        db.query(WishlistItem)
        .filter(WishlistItem.wishlist_id == wishlist.id, WishlistItem.product_id == product_id)
        .first()
    )
    if item:
        db.delete(item)
        db.commit()

    refreshed = _get_or_create_wishlist(db, current_user.id)
    items = [
        serialize_product_list_item(wi.product)
        for wi in refreshed.items
        if wi.product and wi.product.is_active
    ]
    return WishlistOut(items=items)

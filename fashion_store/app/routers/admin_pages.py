from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import HTMLResponse, RedirectResponse
from sqlalchemy.orm import Session

from app.core.dependencies import get_optional_user
from app.core.templating import templates
from app.database.database import get_db
from app.models.brand import Brand
from app.models.category import Category
from app.models.user import User, UserRole

router = APIRouter(prefix="/admin", tags=["Admin Pages"])


def _require_admin_html(request: Request, user: Optional[User]):
    if not user:
        return RedirectResponse(url=f"/login?next={request.url.path}", status_code=status.HTTP_302_FOUND)
    if user.role != UserRole.ADMIN.value:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Administrator access required.")
    return None


@router.get("", response_class=HTMLResponse)
def admin_dashboard_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
):
    guard = _require_admin_html(request, current_user)
    if guard:
        return guard
    return templates.TemplateResponse(
        request,
        "admin/dashboard.html",
        {"current_user": current_user, "active_nav": "dashboard"},
    )


@router.get("/products", response_class=HTMLResponse)
def admin_products_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    guard = _require_admin_html(request, current_user)
    if guard:
        return guard
    categories = db.query(Category).order_by(Category.name.asc()).all()
    brands = db.query(Brand).order_by(Brand.name.asc()).all()
    return templates.TemplateResponse(
        request,
        "admin/products.html",
        {
            "current_user": current_user,
            "active_nav": "products",
            "categories": categories,
            "brands": brands,
        },
    )


@router.get("/categories", response_class=HTMLResponse)
def admin_categories_brands_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
):
    guard = _require_admin_html(request, current_user)
    if guard:
        return guard
    return templates.TemplateResponse(
        request,
        "admin/categories_brands.html",
        {"current_user": current_user, "active_nav": "categories"},
    )


@router.get("/orders", response_class=HTMLResponse)
def admin_orders_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
):
    guard = _require_admin_html(request, current_user)
    if guard:
        return guard
    return templates.TemplateResponse(
        request,
        "admin/orders.html",
        {"current_user": current_user, "active_nav": "orders"},
    )


@router.get("/customers", response_class=HTMLResponse)
def admin_customers_page(
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
):
    guard = _require_admin_html(request, current_user)
    if guard:
        return guard
    return templates.TemplateResponse(
        request,
        "admin/customers.html",
        {"current_user": current_user, "active_nav": "customers"},
    )

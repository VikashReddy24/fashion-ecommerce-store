from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.core.config import settings
from app.core.security import decode_access_token
from app.core.templating import templates
from app.database.database import get_db
from app.models.user import User
from app.routers import (
    admin,
    admin_pages,
    auth,
    cart,
    newsletter,
    orders,
    pages,
    products,
    recommendations,
    reviews,
    users,
    wishlist,
)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

limiter = Limiter(key_func=get_remote_address)


def _extract_request_token(request: Request) -> str | None:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        if token:
            return token
    return request.cookies.get(settings.COOKIE_NAME)


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    application = FastAPI(
        title=f"{settings.APP_NAME} Fashion E-Commerce",
        description="Editorial fashion e-commerce platform with FastAPI, SQLAlchemy, and MySQL.",
        version="1.0.0",
        docs_url="/api/docs",
        redoc_url="/api/redoc",
    )

    application.state.limiter = limiter
    application.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    STATIC_DIR.mkdir(parents=True, exist_ok=True)
    (STATIC_DIR / "uploads").mkdir(parents=True, exist_ok=True)
    application.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

    @application.get("/health", tags=["Health"])
    def health_check():
        return {"status": "ok", "brand": settings.APP_NAME}

    # Register REST API routers
    application.include_router(auth.router)
    application.include_router(products.router)
    application.include_router(cart.router)
    application.include_router(orders.router)
    application.include_router(wishlist.router)
    application.include_router(reviews.router)
    application.include_router(users.router)
    application.include_router(recommendations.router)
    application.include_router(newsletter.router)
    application.include_router(admin.router)

    # Register HTML Jinja2 page routers
    application.include_router(admin_pages.router)
    application.include_router(pages.router)

    @application.exception_handler(HTTPException)
    async def custom_http_exception_handler(request: Request, exc: HTTPException):
        if request.url.path.startswith("/api/"):
            return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

        token = _extract_request_token(request)
        user_id: int | None = None
        if token:
            payload = decode_access_token(token)
            if payload:
                try:
                    user_id = int(payload["sub"])
                except (ValueError, KeyError, TypeError):
                    user_id = None

        if not user_id:
            return templates.TemplateResponse(
                request,
                "info_page.html",
                {
                    "current_user": None,
                    "page_key": "error",
                    "page_title": f"Error {exc.status_code}",
                    "error_code": exc.status_code,
                    "error_detail": exc.detail,
                },
                status_code=exc.status_code,
            )

        db_provider = request.app.dependency_overrides.get(get_db, get_db)
        db_gen = db_provider()
        try:
            db = next(db_gen)
            user = db.query(User).filter(User.id == user_id).first()
            current_user = user if user and user.is_active else None
            return templates.TemplateResponse(
                request,
                "info_page.html",
                {
                    "current_user": current_user,
                    "page_key": "error",
                    "page_title": f"Error {exc.status_code}",
                    "error_code": exc.status_code,
                    "error_detail": exc.detail,
                },
                status_code=exc.status_code,
            )
        finally:
            try:
                next(db_gen)
            except StopIteration:
                pass

    return application


app = create_app()

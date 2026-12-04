from decimal import Decimal
from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env file."""

    APP_NAME: str = "VÉLORA"
    APP_ENV: str = "development"
    DEBUG: bool = True

    DATABASE_URL: str = "mysql+pymysql://root:password@localhost:3306/velora_db"

    SECRET_KEY: str = "dev-insecure-change-me-in-production-env"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    COOKIE_NAME: str = "velora_access_token"

    ADMIN_EMAIL: str = "admin@velora.example"
    ADMIN_PASSWORD: str = ""
    ADMIN_FIRST_NAME: str = "Velora"
    ADMIN_LAST_NAME: str = "Administrator"

    CORS_ORIGINS: str = "http://127.0.0.1:8000,http://localhost:8000"

    # Storefront Commerce Rules (all monetary math uses Decimal)
    FREE_SHIPPING_THRESHOLD: Decimal = Decimal("2499.00")
    STANDARD_SHIPPING_FEE: Decimal = Decimal("149.00")
    TAX_RATE: Decimal = Decimal("0.05")
    LOW_STOCK_THRESHOLD: int = 5

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

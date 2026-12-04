from pydantic import BaseModel, EmailStr, field_validator


class NewsletterRequest(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class NewsletterResponse(BaseModel):
    message: str
    email: str

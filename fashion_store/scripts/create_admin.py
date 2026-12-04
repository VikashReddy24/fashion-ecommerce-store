import getpass
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from app.core.config import settings
from app.core.security import hash_password, validate_password_strength
from app.database.database import SessionLocal
from app.models.user import User, UserRole


def create_admin_user() -> None:
    email = (settings.ADMIN_EMAIL or "").strip().lower()
    if not email or "@" not in email:
        email = input("Enter admin email: ").strip().lower()

    password = settings.ADMIN_PASSWORD or ""
    if not password:
        password = getpass.getpass("Enter admin password (min 8 chars, letters + numbers): ")
        confirm = getpass.getpass("Confirm admin password: ")
        if password != confirm:
            print("Error: Passwords do not match.")
            sys.exit(1)

    strength_error = validate_password_strength(password)
    if strength_error:
        print(f"Error: {strength_error}")
        sys.exit(1)

    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            existing.role = UserRole.ADMIN.value
            existing.is_active = True
            existing.password_hash = hash_password(password)
            db.commit()
            print(f"Updated existing account '{email}' with administrator privileges.")
            return

        username_base = email.split("@")[0][:40] or "admin"
        username = username_base
        counter = 1
        while db.query(User).filter(User.username == username).first():
            username = f"{username_base}{counter}"
            counter += 1

        admin = User(
            first_name=settings.ADMIN_FIRST_NAME or "Velora",
            last_name=settings.ADMIN_LAST_NAME or "Administrator",
            username=username,
            email=email,
            password_hash=hash_password(password),
            role=UserRole.ADMIN.value,
            is_active=True,
        )
        db.add(admin)
        db.commit()
        print(f"Administrator account '{email}' created successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    create_admin_user()

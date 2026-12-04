import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from app.database.database import SessionLocal
from app.utils.seed_data import seed_catalog


def main() -> None:
    db = SessionLocal()
    try:
        counts = seed_catalog(db)
        print(
            f"Seed complete: {counts['categories']} categories, "
            f"{counts['brands']} brands, {counts['products']} products, "
            f"{counts['variants']} variants added."
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()

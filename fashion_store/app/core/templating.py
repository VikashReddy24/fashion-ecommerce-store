from pathlib import Path

from fastapi.templating import Jinja2Templates

from app.core.config import settings
from app.utils.formatting import format_inr

BASE_DIR = Path(__file__).resolve().parent.parent
TEMPLATES_DIR = BASE_DIR / "templates"

templates = Jinja2Templates(directory=str(TEMPLATES_DIR))
templates.env.globals["format_inr"] = format_inr
templates.env.globals["app_name"] = settings.APP_NAME
templates.env.filters["inr"] = format_inr

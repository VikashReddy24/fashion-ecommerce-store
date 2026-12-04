from decimal import Decimal, ROUND_HALF_UP
import re
from typing import Union


def format_inr(amount: Union[Decimal, int, float, str, None]) -> str:
    """Format a numeric amount in Indian Rupee notation (e.g. ₹2,499)."""
    if amount is None:
        return "₹0"
    dec = Decimal(str(amount)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    is_negative = dec < 0
    dec = abs(dec)

    integer_part, fractional_part = f"{dec:.2f}".split(".")
    if len(integer_part) > 3:
        last_three = integer_part[-3:]
        remaining = integer_part[:-3]
        groups = []
        while len(remaining) > 2:
            groups.append(remaining[-2:])
            remaining = remaining[:-2]
        if remaining:
            groups.append(remaining)
        formatted_int = ",".join(reversed(groups)) + "," + last_three
    else:
        formatted_int = integer_part

    sign = "-" if is_negative else ""
    if fractional_part == "00":
        return f"{sign}₹{formatted_int}"
    return f"{sign}₹{formatted_int}.{fractional_part}"


def slugify(value: str) -> str:
    """Convert text into a clean URL-safe slug."""
    text = value.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[-\s]+", "-", text)
    return text.strip("-")

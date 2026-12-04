from typing import List, Optional

from sqlalchemy.orm import Session, joinedload

from app.models.product import Product
from app.schemas.size import SizeRecommendationOut, SizeRecommendationRequest

ALPHA_SIZES = ["XS", "S", "M", "L", "XL"]
WAIST_SIZES = ["30", "32", "34", "36"]
SHOE_SIZES = ["UK 7", "UK 8", "UK 9", "UK 10"]


def _nearest_available(target: str, ordered_scale: List[str], available: List[str]) -> str:
    if target in available:
        return target
    if not available:
        return target
    if target in ordered_scale:
        target_idx = ordered_scale.index(target)
        available_with_dist = []
        for s in available:
            if s in ordered_scale:
                available_with_dist.append((abs(ordered_scale.index(s) - target_idx), s))
        if available_with_dist:
            available_with_dist.sort(key=lambda pair: pair[0])
            return available_with_dist[0][1]
    return available[0]


def recommend_size(db: Session, payload: SizeRecommendationRequest) -> SizeRecommendationOut:
    """
    Transparent rule-based size recommendation engine.
    Computes an estimated fit from height, weight, optional body measurements,
    clothing category logic, and fit preference, constrained to available stock.
    """
    category_slug = (payload.category_slug or "").lower().strip()
    available_sizes: List[str] = []

    if payload.product_id is not None:
        product = (
            db.query(Product)
            .options(joinedload(Product.variants), joinedload(Product.category))
            .filter(Product.id == payload.product_id, Product.is_active.is_(True))
            .first()
        )
        if product:
            if not category_slug and product.category:
                category_slug = product.category.slug.lower()
            available_sizes = [
                v.size for v in product.variants if v.is_active and v.stock_quantity > 0
            ]
            # Deduplicate preserving order
            seen = set()
            available_sizes = [s for s in available_sizes if not (s in seen or seen.add(s))]

    disclaimer = (
        "This recommendation is a rule-based estimate derived from standard garment grading "
        "and your provided measurements. Please review the Size Guide for exact garment dimensions."
    )

    # Case 1: One Size accessories
    if available_sizes == ["One Size"] or category_slug == "accessories":
        rec = "One Size" if not available_sizes else available_sizes[0]
        return SizeRecommendationOut(
            recommended_size=rec,
            confidence_note="Universal Sizing",
            explanation="Accessories in this collection are tailored in a universal One Size proportion.",
            disclaimer=disclaimer,
            available_sizes=available_sizes or ["One Size"],
        )

    # Case 2: Footwear
    if category_slug == "footwear" or any(s.startswith("UK ") for s in available_sizes):
        if payload.height_cm < 168:
            base = "UK 7"
        elif payload.height_cm < 176:
            base = "UK 8"
        elif payload.height_cm < 184:
            base = "UK 9"
        else:
            base = "UK 10"

        chosen = _nearest_available(base, SHOE_SIZES, available_sizes)
        note = "Estimated from stature" if chosen == base else f"Closest in-stock alternative to {base}"
        return SizeRecommendationOut(
            recommended_size=chosen,
            confidence_note=note,
            explanation=f"Based on {payload.height_cm:.0f} cm height, {base} is the standard footwear estimate (adjusted for current stock).",
            disclaimer=disclaimer,
            available_sizes=available_sizes or SHOE_SIZES,
        )

    # Case 3: Numeric Waist Bottoms (e.g., Denim / Chinos: 30, 32, 34, 36)
    is_numeric_waist = any(s in WAIST_SIZES for s in available_sizes)
    if is_numeric_waist:
        if payload.waist_cm is not None:
            if payload.waist_cm < 79:
                idx = 0
            elif payload.waist_cm < 84:
                idx = 1
            elif payload.waist_cm < 90:
                idx = 2
            else:
                idx = 3
            basis = f"waist measurement ({payload.waist_cm:.0f} cm)"
        else:
            bmi = payload.weight_kg / ((payload.height_cm / 100.0) ** 2)
            if bmi < 21.0 and payload.weight_kg < 66:
                idx = 0
            elif bmi < 24.5 and payload.weight_kg < 78:
                idx = 1
            elif bmi < 27.5:
                idx = 2
            else:
                idx = 3
            basis = f"height ({payload.height_cm:.0f} cm) and weight ({payload.weight_kg:.0f} kg)"

        if payload.fit_preference == "relaxed":
            idx = min(len(WAIST_SIZES) - 1, idx + 1)
        elif payload.fit_preference == "slim":
            idx = max(0, idx - 1)

        base = WAIST_SIZES[idx]
        chosen = _nearest_available(base, WAIST_SIZES, available_sizes)
        return SizeRecommendationOut(
            recommended_size=chosen,
            confidence_note="Direct waist rule" if payload.waist_cm else "BMI proportion rule",
            explanation=(
                f"Calculated from your {basis} with a {payload.fit_preference} fit preference. "
                + (
                    f"Size {chosen} is currently available."
                    if chosen == base
                    else f"Ideal size {base} is out of stock, so {chosen} is the closest available size."
                )
            ),
            disclaimer=disclaimer,
            available_sizes=available_sizes or WAIST_SIZES,
        )

    # Case 4: Alpha Clothing Sizes (XS, S, M, L, XL)
    height_m = payload.height_cm / 100.0
    bmi = payload.weight_kg / (height_m ** 2)

    # Base score on 0..4 scale (XS=0, S=1, M=2, L=3, XL=4)
    if payload.chest_cm is not None:
        if payload.chest_cm < 86:
            score = 0
        elif payload.chest_cm < 94:
            score = 1
        elif payload.chest_cm < 102:
            score = 2
        elif payload.chest_cm < 110:
            score = 3
        else:
            score = 4
        basis_detail = f"chest measurement ({payload.chest_cm:.0f} cm)"
    else:
        if payload.weight_kg < 54 and payload.height_cm < 166:
            score = 0
        elif payload.weight_kg < 65 and bmi < 23.0:
            score = 1
        elif payload.weight_kg < 78 and bmi < 25.5:
            score = 2
        elif payload.weight_kg < 90 and bmi < 28.5:
            score = 3
        else:
            score = 4
        basis_detail = f"height ({payload.height_cm:.0f} cm) and weight ({payload.weight_kg:.0f} kg)"

    # Hip adjustment for dresses/bottoms/womenswear if provided
    if payload.hip_cm is not None and payload.hip_cm >= 106 and score < 3:
        score += 1

    # Category-specific drape rules
    category_note = ""
    if category_slug == "streetwear":
        # Streetwear is cut boxy; slim-fit seekers often size down one step
        if payload.fit_preference == "slim":
            score = max(0, score - 1)
            category_note = " Adjusted down for streetwear's naturally boxy drape."
    elif category_slug == "outerwear":
        if payload.fit_preference == "relaxed":
            score = min(4, score + 1)
            category_note = " Sized with room for knitwear layering."
    else:
        if payload.fit_preference == "slim":
            score = max(0, score - 1)
        elif payload.fit_preference == "relaxed":
            score = min(4, score + 1)

    base = ALPHA_SIZES[score]
    chosen = _nearest_available(base, ALPHA_SIZES, available_sizes)

    if chosen == base:
        explain = (
            f"Based on your {basis_detail} and {payload.fit_preference} fit preference, "
            f"size {chosen} matches your proportions.{category_note}"
        )
        confidence = "Good match" if payload.chest_cm else "Standard estimate"
    else:
        explain = (
            f"Your ideal estimate is {base} based on {basis_detail}, which is currently out of stock. "
            f"Size {chosen} is the closest available in-stock option.{category_note}"
        )
        confidence = f"Closest available to {base}"

    return SizeRecommendationOut(
        recommended_size=chosen,
        confidence_note=confidence,
        explanation=explain,
        disclaimer=disclaimer,
        available_sizes=available_sizes or ALPHA_SIZES,
    )

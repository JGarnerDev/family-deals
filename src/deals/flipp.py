"""Flipp (backflipp.wishabi.com): unofficial public endpoints, the same ones Cooking uses.

One item search per query returns this week's flyer items near a postal code (`items`) and
online shop listings (`ecom_items`, mostly Walmart.ca). The search needs a full postal code;
a three-character FSA returns nothing.
"""

from __future__ import annotations

from dataclasses import dataclass

import requests

BASE = "https://backflipp.wishabi.com/flipp"
HEADERS = {"User-Agent": "Mozilla/5.0"}
QUERIES = ("diapers", "couches", "pampers", "huggies")
DIAPERING = "Diapering"  # Flipp's category for flyer items: diapers, wipes, training pants

FLYER_FIELDS = (
    "id",
    "merchant_name",
    "name",
    "current_price",
    "original_price",
    "pre_price_text",
    "post_price_text",
    "sale_story",
    "valid_from",
    "valid_to",
    "_L1",
    "_L2",
)
ONLINE_FIELDS = ("id", "merchant", "name", "current_price", "original_price", "sku")


@dataclass(frozen=True)
class Listing:
    """One flyer item or online listing, before parsing."""

    source: str  # flyer | online
    merchant: str
    name: str
    price: float | None
    original_price: float | None
    sale_story: str
    valid_from: str  # YYYY-MM-DD, "" when unknown
    valid_to: str
    diapering: bool  # Flipp filed it under Diapering (flyer items only)
    flipp_id: str


def fix_text(s: str | None) -> str:
    """Flipp double-encodes UTF-8 for some merchants ('Ã©' for 'é')."""
    if not s:
        return ""
    try:
        return s.encode("cp1252").decode("utf-8")
    except UnicodeEncodeError, UnicodeDecodeError:
        return s


def search(query: str, *, postal_code: str, timeout_s: float = 30) -> dict:
    """The raw search response, trimmed to the fields `listings` reads."""
    r = requests.get(
        f"{BASE}/items/search",
        params={"locale": "en", "postal_code": postal_code.replace(" ", ""), "q": query},
        headers=HEADERS,
        timeout=timeout_s,
    )
    r.raise_for_status()
    data = r.json()
    return {
        "items": [{k: it.get(k) for k in FLYER_FIELDS} for it in data.get("items", [])],
        "ecom_items": [{k: it.get(k) for k in ONLINE_FIELDS} for it in data.get("ecom_items", [])],
    }


def _price(v) -> float | None:
    try:
        return float(v) if v not in (None, "") else None
    except TypeError, ValueError:
        return None


def _date(v: str | None) -> str:
    return (v or "")[:10]


def listings(responses: dict[str, dict]) -> list[Listing]:
    """Flyer items and online listings from several searches, each listed once."""
    seen: dict[tuple, Listing] = {}
    for data in responses.values():
        for it in data.get("items", []):
            name = fix_text(it.get("name"))
            if not name:
                continue
            ls = Listing(
                source="flyer",
                merchant=fix_text(it.get("merchant_name")),
                name=name,
                price=_price(it.get("current_price")),
                original_price=_price(it.get("original_price")),
                sale_story=fix_text(it.get("sale_story")),
                valid_from=_date(it.get("valid_from")),
                valid_to=_date(it.get("valid_to")),
                diapering=it.get("_L2") == DIAPERING,
                flipp_id=str(it.get("id") or ""),
            )
            seen.setdefault((ls.source, ls.merchant, ls.name, ls.price), ls)
        for it in data.get("ecom_items", []):
            name = fix_text(it.get("name"))
            if not name:
                continue
            ls = Listing(
                source="online",
                merchant=fix_text(it.get("merchant")),
                name=name,
                price=_price(it.get("current_price")),
                original_price=_price(it.get("original_price")),
                sale_story="",
                valid_from="",
                valid_to="",
                diapering=False,
                flipp_id=str(it.get("id") or ""),
            )
            seen.setdefault((ls.source, ls.merchant, ls.name, ls.price), ls)
    return list(seen.values())

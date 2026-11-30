"""Read brand, line, size and count out of a product name, in English or French.

Flyer and shop names are free text ("HUGGIES Super Boxed Diapers", "Pampers Swaddlers Newborn
Diapers, Size N, 84 Count White"), so every field may be missing. A missing count or a range of
counts is kept as such; the offer is then flagged "count unclear" rather than guessed.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass

SIZES = ("P", "N", "1", "2", "3", "4", "5", "6", "7", "8")  # P = preemie, N = newborn

# Matched where they appear earliest in the text; a longer name wins a tie.
BRANDS = (
    "Parent's Choice",
    "Seventh Generation",
    "Bambo Nature",
    "Hello Bello",
    "Millie Moon",
    "Personnelle",
    "Life Brand",
    "Kirkland",
    "Attitude",
    "Pampers",
    "Huggies",
    "Rascals",
    "Honest",
    "Aleva",
    "Kudos",
    "Terra",
    "Naty",
    "Nest",
)
LINES = (
    "Little Snugglers",
    "Little Movers",
    "Skin Essentials",
    "Special Delivery",
    "Snug & Dry",
    "Baby-Dry",
    "Swaddlers",
    "Cruisers",
    "Amore",
    "Pure",
)

_OTHER = re.compile(
    r"\b(bags?|sacs?|cream|creme|mat|kit|coveralls?|backpack|pail|liners?|caddy|organi[sz]er"
    r"|rash|cloth|inserts?|reusable|swim)\b"
)
_WIPES = re.compile(r"\b(wipes?|lingettes?)\b")
_PANTS = re.compile(
    r"\b(training pants?|pull-?ups|easy ups|goodnites|ninjamas|culottes|sous-vetements de nuit)\b"
)
_DIAPER = re.compile(r"\b(diapers?|nappies|nappy)\b")
_COUCHE = re.compile(r"\bcouches?\b")
_BABYISH = re.compile(r"\b(bebe|baby|pampers|huggies|taille|format)\b")

# Size tokens: N, Nb, Newborn, a digit, and Walmart's S0-S8 (S0 = newborn) and P1 (preemie).
_TOK = r"(?:n|nb|newborn|nouveau-ne|preemie|[sp]?\d)"
_SIZE_WORD = r"\b(?:sizes?|tailles?)[:| ]+"
_VARIANT_SIZE = re.compile(rf"\bsize ({_TOK})\s*$")  # Walmart adds the picked size at the end
_SIZE_RANGE = re.compile(rf"{_SIZE_WORD}({_TOK})\s*-\s*({_TOK})\b|\b(nb?)-(\d)\b")
_SIZE_ONE = re.compile(rf"{_SIZE_WORD}({_TOK})\b")
_NEWBORN = re.compile(r"\b(newborn|nouveau-ne)\b")
# Removed before counting, so "Size 1 - 82 Pack" and "(8-14 Lbs)" don't read as counts.
_NOT_COUNT = re.compile(
    rf"{_SIZE_WORD}{_TOK}(?:\s*-\s*{_TOK})?\b|\b\d+\s*-\s*\d+\s*(?:lbs?|kg)\b|\bnb?-\d\b"
)

_UNIT = r"(?:counts?|ct|un|units|unites|pk|pack|s|diapers|couches)\b"
_COUNT = re.compile(rf"\b(\d+)\s*(?:-\s*(\d+)\s*)?{_UNIT}")
_COUNT_AFTER = re.compile(r"\bcount\s+(\d+)(?:\s*-\s*(\d+))?\b")  # "Count 198", "Count 108-198"


@dataclass(frozen=True)
class Parsed:
    kind: str  # diaper | pants | wipes | other
    brand: str | None
    line: str | None
    sizes: tuple[str, ...]  # () when the text names no size ("selected sizes")
    count_min: int | None
    count_max: int | None

    @property
    def count(self) -> int | None:
        """The pack count when the text gives exactly one."""
        return self.count_min if self.count_min == self.count_max else None


def plain(text: str) -> str:
    """Lowercase, accents and odd spacing removed: 'Bébé' -> 'bebe'."""
    s = unicodedata.normalize("NFKD", text.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", s.replace("®", " ").replace("™", " ")).strip()


def kind_of(text: str, *, diapering: bool = False) -> str:
    """diaper, pants, wipes or other. `diapering`: Flipp filed it under Diapering, so a bare
    "couches" is a diaper there, not a sofa."""
    s = plain(text)
    if _OTHER.search(s):
        return "other"
    if _WIPES.search(s):
        return "wipes"
    if _PANTS.search(s):
        return "pants"
    if diapering or _DIAPER.search(s) or (_COUCHE.search(s) and _BABYISH.search(s)):
        return "diaper"
    return "other"


def _earliest(names: tuple[str, ...], s: str) -> str | None:
    hits = []
    for n in names:
        if m := re.search(rf"\b{re.escape(plain(n))}\b", s):
            hits.append((m.start(), -len(n), n))
    return min(hits)[2] if hits else None


def brand_of(text: str) -> str | None:
    return _earliest(BRANDS, plain(text))


def line_of(text: str) -> str | None:
    return _earliest(LINES, plain(text).replace("baby dry", "baby-dry"))


def size_of(token: str) -> str:
    """One size token to a SIZES value: 'nb' -> 'N', 's0' -> 'N', 's3' -> '3', 'p1' -> 'P'."""
    if token in ("n", "nb", "newborn", "nouveau-ne", "s0"):
        return "N"
    if token == "preemie" or token.startswith("p"):
        return "P"
    return token.removeprefix("s")


def _span(lo: str, hi: str) -> tuple[str, ...]:
    a, b = SIZES.index(size_of(lo)), SIZES.index(size_of(hi))
    return SIZES[min(a, b) : max(a, b) + 1]


def body_sizes(s: str) -> tuple[str, ...]:
    """Sizes the (plain) text names."""
    if m := _SIZE_RANGE.search(s):
        lo, hi = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
        return _span(lo, hi)
    if m := _SIZE_ONE.search(s):
        return (size_of(m.group(1)),)
    if _NEWBORN.search(s):
        return ("N",)
    return ()


def counts_of(s: str) -> tuple[int | None, int | None]:
    """(min, max) pack count from the (plain) text; equal for one count, None when absent."""
    s = _NOT_COUNT.sub(" ", s)
    m = _COUNT_AFTER.search(s) or _COUNT.search(s)
    if not m:
        return None, None
    a = int(m.group(1))
    b = int(m.group(2)) if m.group(2) else a
    return min(a, b), max(a, b)


def parse(text: str, *, diapering: bool = False) -> Parsed:
    s = plain(text)
    picked = _VARIANT_SIZE.search(s)
    sizes = body_sizes(_VARIANT_SIZE.sub("", s).strip(" ,-"))
    lo, hi = counts_of(_VARIANT_SIZE.sub("", s))
    if picked:
        size = size_of(picked.group(1))
        if sizes and size not in sizes:
            lo = hi = None  # the count shown belongs to another size than the one picked
        sizes = (size,)
    return Parsed(
        kind=kind_of(text, diapering=diapering),
        brand=brand_of(text),
        line=line_of(text),
        sizes=sizes,
        count_min=lo,
        count_max=hi,
    )

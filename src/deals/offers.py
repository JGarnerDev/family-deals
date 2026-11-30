"""Offers: Flipp listings and hand prices turned into ranked diaper deals, in cents per diaper."""

from __future__ import annotations

import datetime as dt
import hashlib
from dataclasses import asdict, dataclass

from .flipp import Listing
from .parse import parse
from .prices import RegularPrice
from .profile import Store, store_by_flipp_name

COUNT_UNCLEAR = "count unclear"
SIZE_UNCLEAR = "size unclear"
MEMBERS_ONLY = "members only"
UNKNOWN_STORE = "unknown store"


@dataclass(frozen=True)
class Offer:
    source: str  # flyer | online | regular
    store_id: str | None  # None when the merchant has no note in stores/
    merchant: str
    name: str
    brand: str | None
    line: str | None
    sizes: tuple[str, ...]
    count_min: int | None
    count_max: int | None
    price: float
    original_price: float | None
    sale_story: str
    valid_from: str
    valid_to: str
    cents_min: float | None  # per diaper; equal to cents_max for an exact count
    cents_max: float | None
    flags: tuple[str, ...]

    @property
    def id(self) -> str:
        """Stable across refreshes while the store, source, name and price stay the same."""
        key = f"{self.store_id or self.merchant}|{self.source}|{self.name}|{self.price}"
        return hashlib.sha1(key.encode("utf-8")).hexdigest()[:10]

    def to_json(self) -> dict:
        d = {"id": self.id, **asdict(self)}
        d["sizes"] = list(self.sizes)
        d["flags"] = list(self.flags)
        return d


def _cents(*, price: float, count: int | None) -> float | None:
    return round(price / count * 100, 1) if count else None


def _flags(
    *, count_min: int | None, count_max: int | None, sizes: tuple, store: Store | None
) -> tuple[str, ...]:
    flags = []
    if count_min is None or count_min != count_max:
        flags.append(COUNT_UNCLEAR)
    if not sizes:
        flags.append(SIZE_UNCLEAR)
    if store is None:
        flags.append(UNKNOWN_STORE)
    elif store.members_only:
        flags.append(MEMBERS_ONLY)
    return tuple(flags)


def from_listing(ls: Listing, *, store: Store | None) -> Offer | None:
    """The diaper offer in one listing, or None when it isn't a priced diaper pack."""
    p = parse(ls.name, diapering=ls.diapering)
    if p.kind != "diaper" or not ls.price:
        return None
    return Offer(
        source=ls.source,
        store_id=store.id if store else None,
        merchant=store.name if store else ls.merchant,
        name=ls.name,
        brand=p.brand,
        line=p.line,
        sizes=p.sizes,
        count_min=p.count_min,
        count_max=p.count_max,
        price=ls.price,
        original_price=ls.original_price,
        sale_story=ls.sale_story,
        valid_from=ls.valid_from,
        valid_to=ls.valid_to,
        # Fewer diapers per pack means more cents each, so the max count gives the min price.
        cents_min=_cents(price=ls.price, count=p.count_max),
        cents_max=_cents(price=ls.price, count=p.count_min),
        flags=_flags(count_min=p.count_min, count_max=p.count_max, sizes=p.sizes, store=store),
    )


def from_regular(rp: RegularPrice, *, store: Store) -> Offer:
    p = parse(rp.name)
    cents = _cents(price=rp.price, count=rp.count)
    return Offer(
        source="regular",
        store_id=store.id,
        merchant=store.name,
        name=rp.name,
        brand=p.brand,
        line=p.line,
        sizes=(rp.size,),
        count_min=rp.count,
        count_max=rp.count,
        price=rp.price,
        original_price=None,
        sale_story=rp.notes,
        valid_from=rp.date.isoformat(),
        valid_to="",
        cents_min=cents,
        cents_max=cents,
        flags=_flags(count_min=rp.count, count_max=rp.count, sizes=(rp.size,), store=store),
    )


def is_current(o: Offer, *, today: dt.date) -> bool:
    """False for a flyer that ended before today."""
    return not o.valid_to or o.valid_to >= today.isoformat()


@dataclass(frozen=True)
class Built:
    offers: list[Offer]
    unknown_merchants: list[str]  # with diaper listings but no store note


def build(
    *,
    listings: list[Listing],
    regular: list[RegularPrice],
    stores: dict[str, Store],
    today: dt.date,
) -> Built:
    """Ranked current diaper offers, each listed once per store."""
    by_name = store_by_flipp_name(stores)
    seen: dict[tuple, Offer] = {}
    unknown: set[str] = set()
    for ls in listings:
        store = by_name.get(ls.merchant.lower())
        o = from_listing(ls, store=store)
        if o is None or not is_current(o, today=today):
            continue
        if store is None:
            unknown.add(ls.merchant)
        seen.setdefault((o.store_id or o.merchant, o.source, o.name, o.price), o)
    for rp in regular:
        o = from_regular(rp, store=stores[rp.store])
        seen.setdefault((o.store_id, o.source, o.name, o.price), o)
    return Built(offers=rank(list(seen.values())), unknown_merchants=sorted(unknown))


def _rank_key(o: Offer) -> tuple:
    if o.cents_max is None:
        return (2, o.price, o.name)
    exact = o.cents_min == o.cents_max
    return (0 if exact else 1, o.cents_max, o.name)


def rank(offers: list[Offer]) -> list[Offer]:
    """Exact counts first by cents per diaper, then ranges by their worst case, then no count."""
    return sorted(offers, key=_rank_key)


def for_size(offers: list[Offer], size: str) -> list[Offer]:
    """Offers for that size, plus those that don't say (flyer "selected sizes")."""
    return [o for o in offers if not o.sizes or size in o.sizes]

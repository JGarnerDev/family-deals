"""Laura and Joe's profile (`profile.yaml`) and the store notes (`stores/`)."""

from __future__ import annotations

import datetime as dt
import math
from dataclasses import dataclass
from pathlib import Path

import yaml
from notes_kit import split_frontmatter

from .parse import SIZES

ROOT = Path(__file__).resolve().parents[2]
MEMBERSHIP = ("yes", "no", "unknown")


class ProfileError(ValueError):
    pass


@dataclass(frozen=True)
class Profile:
    lat: float
    lon: float
    postal_code: str
    max_km: float
    due_date: dt.date
    sizes: tuple[str, ...] | None  # None = suggest from the due date
    costco: str  # yes | no | unknown
    amazon_prime: bool

    def sizes_on(self, today: dt.date) -> tuple[str, ...]:
        return self.sizes or suggest_sizes(due_date=self.due_date, today=today)


@dataclass(frozen=True)
class Store:
    id: str
    name: str
    channels: tuple[str, ...]
    flipp_names: tuple[str, ...]
    members_only: bool
    lat: float | None
    lon: float | None
    free_shipping_over: float | None
    website: str | None


def suggest_sizes(*, due_date: dt.date, today: dt.date) -> tuple[str, ...]:
    """Sizes worth watching: Newborn and 1 until three weeks after the due date, then 1 and 2
    to three months, then 2 and 3. Babies outgrow Newborn in weeks, so don't stock up on it."""
    weeks = (today - due_date).days / 7
    if weeks < 3:
        return ("N", "1")
    if weeks < 13:
        return ("1", "2")
    return ("2", "3")


def _require(d: dict, key: str, kind: type | tuple[type, ...], where: str):
    if key not in d:
        raise ProfileError(f"{where}: missing `{key}`")
    if not isinstance(d[key], kind):
        raise ProfileError(f"{where}: `{key}` is {d[key]!r}, wanted {kind}")
    return d[key]


def load_profile(path: Path = ROOT / "profile.yaml") -> Profile:
    d = yaml.safe_load(path.read_text(encoding="utf-8"))
    where = path.name
    known = {"home", "postal_code", "max_km", "due_date", "sizes", "brands", "memberships"}
    if extra := set(d) - known:
        raise ProfileError(f"{where}: unknown keys {sorted(extra)}")
    home = _require(d, "home", dict, where)
    members = _require(d, "memberships", dict, where)
    sizes = d.get("sizes", "auto")
    if sizes != "auto":
        sizes = tuple(str(s).upper() for s in sizes)
        if bad := [s for s in sizes if s not in SIZES]:
            raise ProfileError(f"{where}: unknown sizes {bad}; use {list(SIZES)} or auto")
    costco = _require(members, "costco", str, f"{where} memberships")
    if costco not in MEMBERSHIP:
        raise ProfileError(f"{where}: memberships.costco is {costco!r}, wanted one of {MEMBERSHIP}")
    return Profile(
        lat=float(_require(home, "lat", (int, float), f"{where} home")),
        lon=float(_require(home, "lon", (int, float), f"{where} home")),
        postal_code=_require(d, "postal_code", str, where),
        max_km=float(_require(d, "max_km", (int, float), where)),
        due_date=_require(d, "due_date", dt.date, where),
        sizes=None if sizes == "auto" else sizes,
        costco=costco,
        amazon_prime=_require(members, "amazon_prime", bool, f"{where} memberships"),
    )


def load_stores(folder: Path = ROOT / "stores") -> dict[str, Store]:
    """Store notes by id. `deals validate` checks them against schemas/store.schema.yaml."""
    stores = {}
    for path in sorted(folder.glob("*.md")):
        fm, _ = split_frontmatter(path.read_text(encoding="utf-8"))
        if not fm or fm.get("type") != "store":
            continue
        stores[fm["id"]] = Store(
            id=fm["id"],
            name=fm["name"],
            channels=tuple(fm["channels"]),
            flipp_names=tuple(fm.get("flipp_names") or ()),
            members_only=bool(fm.get("members_only", False)),
            lat=fm.get("lat"),
            lon=fm.get("lon"),
            free_shipping_over=fm.get("free_shipping_over"),
            website=fm.get("website"),
        )
    return stores


def store_by_flipp_name(stores: dict[str, Store]) -> dict[str, Store]:
    """Flipp merchant name (lowercase) -> store."""
    return {n.lower(): s for s in stores.values() for n in s.flipp_names}


def distance_km(*, lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Straight-line (haversine) distance."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 6371.0 * 2 * math.asin(math.sqrt(a))

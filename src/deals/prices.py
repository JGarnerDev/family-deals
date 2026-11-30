"""Hand-entered everyday prices (`prices/regular.csv`), for stores Flipp doesn't cover (Costco, Amazon)."""

from __future__ import annotations

import csv
import datetime as dt
from dataclasses import dataclass
from pathlib import Path

from .parse import SIZES

ROOT = Path(__file__).resolve().parents[2]
COLUMNS = ("date", "store", "name", "price", "count", "size", "url", "notes")


class PriceError(ValueError):
    pass


@dataclass(frozen=True)
class RegularPrice:
    date: dt.date
    store: str
    name: str
    price: float
    count: int
    size: str
    url: str
    notes: str


def _row(row: dict[str, str], *, line: int, store_ids: set[str]) -> RegularPrice:
    where = f"regular.csv line {line}"
    try:
        date = dt.date.fromisoformat(row["date"])
    except ValueError:
        raise PriceError(f"{where}: date {row['date']!r} is not YYYY-MM-DD") from None
    if row["store"] not in store_ids:
        raise PriceError(f"{where}: store {row['store']!r} has no note in stores/")
    if not row["name"].strip():
        raise PriceError(f"{where}: name is empty")
    try:
        price = float(row["price"])
        count = int(row["count"])
    except ValueError:
        raise PriceError(f"{where}: price must be a number and count a whole number") from None
    if price <= 0 or count <= 0:
        raise PriceError(f"{where}: price and count must be positive")
    size = row["size"].strip().upper()
    if size not in SIZES:
        raise PriceError(f"{where}: size {row['size']!r} is not one of {list(SIZES)}")
    return RegularPrice(
        date=date,
        store=row["store"],
        name=row["name"].strip(),
        price=price,
        count=count,
        size=size,
        url=row["url"].strip(),
        notes=row["notes"].strip(),
    )


def load_regular(
    *, store_ids: set[str], path: Path = ROOT / "prices" / "regular.csv"
) -> list[RegularPrice]:
    """Every row, checked whole; the first bad row stops the load with its line number."""
    with path.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        if tuple(reader.fieldnames or ()) != COLUMNS:
            raise PriceError(f"regular.csv: header must be {','.join(COLUMNS)}")
        return [_row(row, line=i, store_ids=store_ids) for i, row in enumerate(reader, start=2)]

"""`deals` command line. Run `uv run deals --help`."""

from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
from pathlib import Path

from notes_kit import report

from . import flipp
from .offers import Offer, build, for_size
from .parse import SIZES
from .prices import load_regular
from .profile import ROOT, load_profile, load_stores
from .validate import validate

DEALS_JSON = ROOT / "app" / "public" / "data" / "deals.json"
RAW = ROOT / "data" / "raw"


def cmd_validate(args) -> int:
    return report(*validate(), quiet=args.quiet)


def _fetch(*, postal_code: str, today: dt.date) -> dict[str, dict]:
    out = RAW / today.isoformat()
    out.mkdir(parents=True, exist_ok=True)
    responses = {}
    for q in flipp.QUERIES:
        responses[q] = flipp.search(q, postal_code=postal_code)
        (out / f"{q}.json").write_text(
            json.dumps(responses[q], ensure_ascii=False, indent=1), "utf-8"
        )
    print(f"saved raw responses to {out.relative_to(ROOT)}")
    return responses


def _read(folder: Path) -> dict[str, dict]:
    files = sorted(folder.glob("*.json"))
    if not files:
        raise SystemExit(f"no .json files in {folder}")
    return {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in files}


def _offers(args) -> tuple[list[Offer], list[str]]:
    profile = load_profile()
    stores = load_stores()
    responses = (
        _read(args.from_dir)
        if args.from_dir
        else _fetch(postal_code=profile.postal_code, today=args.today)
    )
    built = build(
        listings=flipp.listings(responses),
        regular=load_regular(store_ids=set(stores)),
        stores=stores,
        today=args.today,
    )
    return built.offers, built.unknown_merchants


def cmd_refresh(args) -> int:
    offers, unknown = _offers(args)
    profile = load_profile()
    data = {
        "updated_at": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "due_date": profile.due_date.isoformat(),
        "sizes": list(profile.sizes_on(args.today)),
        "stores": {
            s.id: {
                "name": s.name,
                "channels": list(s.channels),
                "members_only": s.members_only,
                "website": s.website,
                "free_shipping_over": s.free_shipping_over,
            }
            for s in load_stores().values()
        },
        "offers": [o.to_json() for o in offers],
    }
    DEALS_JSON.parent.mkdir(parents=True, exist_ok=True)
    DEALS_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(f"wrote {len(offers)} offers to {DEALS_JSON.relative_to(ROOT)}")
    for m in unknown:
        print(f"warning: no store note for Flipp merchant {m!r}; add it to a note's flipp_names")
    return 0


def _count(o: Offer) -> str:
    if o.count_min is None:
        return "?"
    return str(o.count_min) if o.count_min == o.count_max else f"{o.count_min}-{o.count_max}"


def _cents(o: Offer) -> str:
    if o.cents_max is None:
        return "?"
    return (
        f"{o.cents_max:.1f}"
        if o.cents_min == o.cents_max
        else f"~{o.cents_min:.1f}-{o.cents_max:.1f}"
    )


def cmd_best(args) -> int:
    offers, _ = _offers(args)
    sizes = [args.size] if args.size else list(load_profile().sizes_on(args.today))
    for size in sizes:
        rows = for_size(offers, size)[: args.limit]
        print(f"\nSize {size}: {len(rows)} best (¢/diaper, worst case first for ranges)")
        for o in rows:
            sz = (
                "-".join((o.sizes[0], o.sizes[-1]))
                if len(o.sizes) > 1
                else (o.sizes[0] if o.sizes else "?")
            )
            tags = f"  [{', '.join(o.flags)}]" if o.flags else ""
            until = f" until {o.valid_to}" if o.valid_to else ""
            print(
                f"  {_cents(o):>12}  ${o.price:>6.2f}  x{_count(o):<7} {o.merchant:<20} "
                f"{o.source:<7} size {sz:<4} {o.name[:60]}{until}{tags}"
            )
    return 0


def _date(s: str) -> dt.date:
    return dt.date.fromisoformat(s)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="deals",
        description="Finds the cheapest diapers (and later other baby and household items) near Laura and Joe in Montreal, ranked by unit price, as a phone app.",
    )
    sub = parser.add_subparsers(dest="command", required=True)
    v = sub.add_parser("validate", help="check notes and docs against schemas/")
    v.add_argument("--quiet", action="store_true", help="print errors only, not warnings")
    v.set_defaults(func=cmd_validate)

    def offer_args(p: argparse.ArgumentParser) -> None:
        p.add_argument(
            "--from",
            dest="from_dir",
            type=Path,
            help="read saved Flipp responses from this folder instead of fetching",
        )
        p.add_argument(
            "--today",
            type=_date,
            default=dt.date.today(),
            help="date to check flyer validity against (YYYY-MM-DD)",
        )

    r = sub.add_parser("refresh", help="fetch Flipp, rank offers, write app/public/data/deals.json")
    offer_args(r)
    r.set_defaults(func=cmd_refresh)
    b = sub.add_parser("best", help="print the cheapest diapers per size")
    offer_args(b)
    b.add_argument(
        "--size", type=str.upper, choices=SIZES, help="one size (default: the profile's sizes)"
    )
    b.add_argument("--limit", type=int, default=10)
    b.set_defaults(func=cmd_best)
    args = parser.parse_args(argv)
    sys.stdout.reconfigure(encoding="utf-8")  # ¢ and French accents on a Windows console
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())

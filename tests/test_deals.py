import datetime as dt
import json
from pathlib import Path

import pytest

from deals import flipp
from deals.offers import COUNT_UNCLEAR, MEMBERS_ONLY, SIZE_UNCLEAR, build, for_size, rank
from deals.parse import parse
from deals.prices import PriceError, RegularPrice, load_regular
from deals.profile import load_profile, load_stores, suggest_sizes

FIXTURES = Path(__file__).parent / "fixtures" / "flipp-2026-11-29"
TODAY = dt.date(2026, 11, 29)


def responses() -> dict[str, dict]:
    return {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in FIXTURES.glob("*.json")}


@pytest.mark.parametrize(
    ("text", "sizes", "count"),
    [
        ("Pampers Swaddlers Newborn Diapers, Size N, 84 Count White", ("N",), 84),
        ("Huggies Snug & Dry Baby Diapers, Size 1 (8-14 Lbs), 256 Count Light Blue", ("1",), 256),
        ("Rascals Premium Absorbent Baby Diapers, Size 1 - 82 Pack", ("1",), 82),
        ("Pampers Swaddlers Diapers, Size S0 (0-10 Lbs), 136 Count", ("N",), 136),
        ("Pampers Baby-Dry Ultra baby diapers Size 6 (over 35lb) - 72un", ("6",), 72),
        ("Huggies Little Snugglers Diapers, Econo Pack, Size 1, Count 198", ("1",), 198),
        ("HUGGIES Couches sélectionnées", (), None),
    ],
)
def test_parse_sizes_and_counts(text, sizes, count):
    p = parse(text, diapering=True)
    assert (p.kind, p.sizes, p.count) == ("diaper", sizes, count)


def test_parse_range_keeps_both_ends():
    p = parse("Huggies Skin Essentials Baby Diapers, Size Nb-6, 84-42 Count")
    assert p.sizes == ("N", "1", "2", "3", "4", "5", "6")
    assert (p.count_min, p.count_max, p.count) == (42, 84, None)


def test_parse_drops_count_of_another_variant():
    p = parse("Special Delivery Diapers, Size 2, 64 Ct White Size 1")
    assert p.sizes == ("1",)
    assert p.count is None


@pytest.mark.parametrize(
    ("text", "kind"),
    [
        ("Pampers Sensitive Wipes, 336 count", "wipes"),
        ("Huggies Pull-Ups Training Pants, Size 3T-4T", "pants"),
        ("Reusable Cloth Diapers, 6 Pack", "other"),
        ("Diaper Bag Backpack", "other"),
        ("Sectional sofa with couches", "other"),
        ("Couches pour bébé Personnelle, taille 3", "diaper"),
    ],
)
def test_kind(text, kind):
    assert parse(text).kind == kind


def test_brand_and_line_are_the_earliest_named():
    p = parse("Huggies Little Snugglers Baby Diapers vs Pampers Swaddlers")
    assert (p.brand, p.line) == ("Huggies", "Little Snugglers")


def test_listings_lists_each_item_once():
    rs = responses()
    once = flipp.listings(rs)
    twice = flipp.listings({**rs, "again": rs["diapers"]})
    assert len(once) == len(twice)


def test_build_from_fixtures():
    stores = load_stores()
    built = build(listings=flipp.listings(responses()), regular=[], stores=stores, today=TODAY)
    assert built.offers
    assert built.unknown_merchants == []
    assert all(o.store_id in stores for o in built.offers)
    familiprix = [o for o in built.offers if o.store_id == "familiprix"]
    assert [(o.sizes, o.count_max, o.price) for o in familiprix if o.sizes == ("6",)] == [
        (("6",), 72, 20.99)
    ]


def test_ranking_puts_exact_then_ranges_then_unknown():
    stores = load_stores()
    offers = build(
        listings=flipp.listings(responses()), regular=[], stores=stores, today=TODAY
    ).offers
    groups = [
        0 if o.cents_min == o.cents_max and o.cents_max else 1 if o.cents_max else 2 for o in offers
    ]
    assert groups == sorted(groups)
    exact = [o.cents_max for o in offers if groups[offers.index(o)] == 0]
    assert exact == sorted(exact)
    assert rank(list(reversed(offers))) == offers


def test_expired_flyers_are_dropped():
    stores = load_stores()
    later = build(
        listings=flipp.listings(responses()), regular=[], stores=stores, today=dt.date(2027, 1, 1)
    )
    assert not [o for o in later.offers if o.source == "flyer"]


def test_unclear_offers_are_flagged_and_kept_for_every_size():
    stores = load_stores()
    offers = build(
        listings=flipp.listings(responses()), regular=[], stores=stores, today=TODAY
    ).offers
    unsized = [o for o in offers if not o.sizes]
    assert unsized
    assert all(SIZE_UNCLEAR in o.flags and COUNT_UNCLEAR in o.flags for o in unsized)
    assert all(o in for_size(offers, "3") for o in unsized)


def test_regular_prices_join_the_ranking_tagged():
    stores = load_stores()
    rp = RegularPrice(
        date=TODAY,
        store="costco",
        name="Kirkland Signature Diapers Size 1, 192 count",
        price=40.0,
        count=192,
        size="1",
        url="",
        notes="",
    )
    offers = build(listings=[], regular=[rp], stores=stores, today=TODAY).offers
    assert [(o.source, o.cents_max, o.flags) for o in offers] == [
        ("regular", 20.8, (MEMBERS_ONLY,))
    ]


def test_regular_csv_rejects_bad_rows_with_line_number(tmp_path):
    p = tmp_path / "regular.csv"
    p.write_text(
        "date,store,name,price,count,size,url,notes\n"
        "2026-11-29,costco,Kirkland Size 1,40,192,1,,\n"
        "2026-11-29,costco,Kirkland Size 9,40,192,9,,\n",
        encoding="utf-8",
    )
    with pytest.raises(PriceError, match="line 3"):
        load_regular(store_ids={"costco"}, path=p)


def test_checked_in_regular_csv_and_profile_load():
    stores = load_stores()
    load_regular(store_ids=set(stores))
    assert load_profile().due_date == dt.date(2026, 12, 25)


@pytest.mark.parametrize(
    ("today", "sizes"),
    [
        (dt.date(2026, 12, 1), ("N", "1")),
        (dt.date(2027, 1, 20), ("1", "2")),
        (dt.date(2027, 6, 1), ("2", "3")),
    ],
)
def test_suggest_sizes(today, sizes):
    assert suggest_sizes(due_date=dt.date(2026, 12, 25), today=today) == sizes

"""`deals` command line. Run `uv run deals --help`."""

from __future__ import annotations

import argparse
import sys

from notes_kit import report

from .validate import validate


def cmd_validate(args) -> int:
    return report(*validate(), quiet=args.quiet)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="deals",
        description="Finds the cheapest diapers (and later other baby and household items) near Laura and Joe in Montreal, ranked by unit price, as a phone app.",
    )
    sub = parser.add_subparsers(dest="command", required=True)
    v = sub.add_parser("validate", help="check notes and docs against schemas/")
    v.add_argument("--quiet", action="store_true", help="print errors only, not warnings")
    v.set_defaults(func=cmd_validate)
    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())

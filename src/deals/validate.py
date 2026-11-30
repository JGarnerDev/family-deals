"""Validate notes and docs, using notes-kit (configured under [tool.notes-kit] in pyproject.toml).

Notes in the configured `dirs` get every notes-kit check. The docs (CLAUDE.md, README.md and the
other markdown outside the notes) are checked against schemas/doc.schema.yaml only: they carry no id.
"""

from __future__ import annotations

from dataclasses import replace
from pathlib import Path

from notes_kit import Config
from notes_kit import validate as run

ROOT = Path(__file__).resolve().parents[2]
NO_FRONTMATTER = ["TODO.md", "CHANGELOG.md", "AGENTS.md"]  # docs that have none by design


def validate(root: Path = ROOT) -> tuple[dict, list]:
    """(notes, problems) for the notes and the docs together."""
    cfg = Config.load(root)
    notes, problems = run(cfg)
    docs = replace(
        cfg,
        dirs=["."],
        exclude=[
            *cfg.exclude,
            *(Path(d).parts[0] for d in cfg.dirs),
            ".claude",
            ".pytest_cache",
            "data",
            "templates",
            "tasks",
        ],
        skip=NO_FRONTMATTER,
        id_field="",
        warnings=[
            *cfg.warnings,
            "frontmatter",
        ],  # a doc without frontmatter is a nudge, not a failure
        refs={},
        folders={},
        wikilinks=False,
    )
    doc_notes, doc_problems = run(docs)
    return {**notes, **doc_notes}, problems + doc_problems

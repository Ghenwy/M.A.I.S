#!/usr/bin/env python3
"""
Release Notes Generator - MAIS+ Framework v1.0.0

Genera release notes formateados desde git log entre dos tags o commits.
Uso: python release_notes.py --from=TAG --to=HEAD [--output=RELEASE.md]
"""

import argparse
import io
import json
import re
import subprocess
import sys
from dataclasses import dataclass
from datetime import datetime
from enum import Enum
from pathlib import Path
from typing import Optional


class OutputFormat(Enum):
    """Formatos de salida soportados."""

    MARKDOWN = "markdown"
    JSON = "json"
    HTML = "html"


@dataclass(frozen=True)
class Commit:
    """Representa un commit."""

    hash: str
    date: str
    author: str
    subject: str
    body: str
    category: str
    scope: Optional[str] = None


@dataclass(frozen=True)
class ReleaseNotes:
    """Contenido de las release notes."""

    version: str
    from_ref: str
    to_ref: str
    date: str
    total_commits: int
    features: list[Commit]
    fixes: list[Commit]
    breaking_changes: list[Commit]
    other: list[Commit]
    contributors: list[str]


# Regex compilados
BREAKING_PATTERN = re.compile(r"BREAKING CHANGE:", re.IGNORECASE)
BREAKING_EXCLAMATION = re.compile(
    r"feat!|fix!|refactor!|perf!|test!|chore!|docs!|style!", re.IGNORECASE
)

# Categorías
CATEGORIES = {
    "feat": "Features",
    "fix": "Bug Fixes",
    "refactor": "Refactoring",
    "perf": "Performance",
    "docs": "Documentation",
    "test": "Tests",
    "chore": "Maintenance",
    "style": "Style",
    "build": "Build",
    "ci": "CI/CD",
}


def get_git_commits(from_ref: str, to_ref: str, repo_root: Path) -> list[dict]:
    """Obtiene commits entre dos refs usando git log.

    Args:
        from_ref: Ref inicial (tag, branch, commit)
        to_ref: Ref final
        repo_root: Raíz del repositorio

    Returns:
        Lista de diccionarios con commits
    """
    cmd = ["git", "log", f"{from_ref}..{to_ref}", "--pretty=format:%H|%ai|%an|%s|%b", "--reverse"]

    result = subprocess.run(cmd, capture_output=True, text=True, cwd=repo_root, check=False)

    if result.returncode != 0:
        print(f"Error getting git log: {result.stderr}", file=sys.stderr)
        return []

    commits = []
    for line in result.stdout.strip().split("\n"):
        if not line:
            continue
        parts = line.split("|", 4)
        if len(parts) >= 4:
            commits.append(
                {
                    "hash": parts[0][:8],
                    "date": parts[1],
                    "author": parts[2],
                    "subject": parts[3],
                    "body": parts[4] if len(parts) > 4 else "",
                }
            )

    return commits


def parse_commit(commit_dict: dict) -> Commit:
    """Parsea un commit y extrae metadata.

    Args:
        commit_dict: Diccionario con datos del commit

    Returns:
        Commit con categoría y scope extraídos
    """
    subject = commit_dict["subject"]
    category = "Other"
    scope = None

    # Detectar tipo y scope
    for prefix, name in CATEGORIES.items():
        if subject.lower().startswith(f"{prefix}("):
            # Formato: type(scope): subject
            try:
                scope_end = subject.index(")")
                scope = subject[len(prefix) + 1 : scope_end]
                category = name
                break
            except (ValueError, IndexError):
                pass
        elif subject.lower().startswith(f"{prefix}:"):
            category = name
            break

    return Commit(
        hash=commit_dict["hash"],
        date=commit_dict["date"],
        author=commit_dict["author"],
        subject=subject,
        body=commit_dict["body"],
        category=category,
        scope=scope,
    )


def detect_breaking_change(commit: Commit) -> bool:
    """Detecta si un commit contiene un breaking change.

    Args:
        commit: Commit a analizar

    Returns:
        True si es breaking change
    """
    return (
        BREAKING_PATTERN.search(commit.body) is not None
        or BREAKING_EXCLAMATION.search(commit.subject) is not None
    )


def generate_release_notes(
    commits: list[dict], version: str, from_ref: str, to_ref: str
) -> ReleaseNotes:
    """Genera release notes estructuradas.

    Args:
        commits: Lista de commits sin procesar
        version: Versión del release
        from_ref: Ref inicial
        to_ref: Ref final

    Returns:
        ReleaseNotes estructuradas
    """
    parsed_commits = [parse_commit(c) for c in commits]

    features = []
    fixes = []
    breaking_changes = []
    other = []
    contributors = set()

    for commit in parsed_commits:
        contributors.add(commit.author)

        if detect_breaking_change(commit):
            breaking_changes.append(commit)

        if commit.category == "Features":
            features.append(commit)
        elif commit.category == "Bug Fixes":
            fixes.append(commit)
        else:
            other.append(commit)

    # Fecha actual
    date = datetime.now().strftime("%Y-%m-%d")

    return ReleaseNotes(
        version=version,
        from_ref=from_ref,
        to_ref=to_ref,
        date=date,
        total_commits=len(commits),
        features=features,
        fixes=fixes,
        breaking_changes=breaking_changes,
        other=other,
        contributors=sorted(contributors),
    )


def render_markdown(notes: ReleaseNotes) -> str:
    """Genera release notes en formato Markdown.

    Args:
        notes: ReleaseNotes estructuradas

    Returns:
        String con las release notes en Markdown
    """
    lines = []

    # Header
    lines.append(f"# Release {notes.version}")
    lines.append(f"**Date:** {notes.date}")
    lines.append(f"**Commits:** {notes.total_commits}")
    lines.append(f"**Range:** `{notes.from_ref}...{notes.to_ref}`")
    lines.append("")

    # Breaking Changes (si hay)
    if notes.breaking_changes:
        lines.append("## ⚠️ Breaking Changes")
        lines.append("")
        for bc in notes.breaking_changes:
            lines.append(f"- **{bc.subject}** ({bc.hash})")
            if bc.body:
                # Extraer descripción del breaking change
                match = BREAKING_PATTERN.search(bc.body)
                if match:
                    desc = bc.body[match.end() :].strip()
                    desc = desc[:200] + "..." if len(desc) > 200 else desc
                    lines.append(f"  - {desc}")
        lines.append("")

    # Features
    if notes.features:
        lines.append("## ✨ New Features")
        lines.append("")
        for feat in notes.features:
            scope_prefix = f"**{feat.scope}**: " if feat.scope else ""
            lines.append(f"- {scope_prefix}{feat.subject[len('feat'):].lstrip(':(')} ({feat.hash})")
        lines.append("")

    # Bug Fixes
    if notes.fixes:
        lines.append("## 🐛 Bug Fixes")
        lines.append("")
        for fix in notes.fixes:
            scope_prefix = f"**{fix.scope}**: " if fix.scope else ""
            lines.append(f"- {scope_prefix}{fix.subject[len('fix'):].lstrip(':(')} ({fix.hash})")
        lines.append("")

    # Other (resumido)
    if notes.other:
        lines.append("## 📝 Other Changes")
        lines.append("")
        for cat in set(c.category for c in notes.other):
            cat_commits = [c for c in notes.other if c.category == cat]
            if cat_commits:
                lines.append(f"### {cat}")
                lines.append("")
                for commit in cat_commits[:10]:  # Max 10 por categoría
                    lines.append(f"- {commit.subject} ({commit.hash})")
                if len(cat_commits) > 10:
                    lines.append(f"  ... and {len(cat_commits) - 10} more")
                lines.append("")

    # Contributors
    if notes.contributors:
        lines.append("## 👥 Contributors")
        lines.append("")
        lines.append(f"Thanks to our {len(notes.contributors)} contributors:")
        for contributor in notes.contributors:
            lines.append(f"- @{contributor}")
        lines.append("")

    return "\n".join(lines)


def render_json(notes: ReleaseNotes) -> str:
    """Genera release notes en formato JSON.

    Args:
        notes: ReleaseNotes estructuradas

    Returns:
        String con las release notes en JSON
    """
    data = {
        "version": notes.version,
        "date": notes.date,
        "from_ref": notes.from_ref,
        "to_ref": notes.to_ref,
        "total_commits": notes.total_commits,
        "features": [
            {"hash": c.hash, "subject": c.subject, "author": c.author, "scope": c.scope}
            for c in notes.features
        ],
        "fixes": [
            {"hash": c.hash, "subject": c.subject, "author": c.author, "scope": c.scope}
            for c in notes.fixes
        ],
        "breaking_changes": [
            {"hash": c.hash, "subject": c.subject, "description": c.body}
            for c in notes.breaking_changes
        ],
        "contributors": notes.contributors,
    }

    return json.dumps(data, indent=2, ensure_ascii=False)


def render_html(notes: ReleaseNotes) -> str:
    """Genera release notes en formato HTML.

    Args:
        notes: ReleaseNotes estructuradas

    Returns:
        String con las release notes en HTML
    """
    md_content = render_markdown(notes)

    # HTML template básico
    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Release {notes.version}</title>
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; line-height: 1.6; }}
        h1 {{ color: #333; border-bottom: 2px solid #007bff; padding-bottom: 10px; }}
        h2 {{ color: #555; margin-top: 30px; }}
        .meta {{ color: #666; font-size: 0.9em; }}
        ul {{ padding-left: 20px; }}
        li {{ margin-bottom: 8px; }}
        .breaking {{ background: #fff3cd; padding: 15px; border-radius: 5px; border-left: 4px solid #ffc107; }}
        .feature {{ color: #28a745; }}
        .fix {{ color: #dc3545; }}
    </style>
</head>
<body>
    <div id="content">
        <!-- Markdown content would be converted to HTML here -->
        <pre style="white-space: pre-wrap; font-family: inherit;">{md_content}</pre>
    </div>
</body>
</html>"""

    return html


def main() -> int:
    """Función principal.

    Returns:
        Código de salida
    """
    # Configurar encoding UTF-8 para Windows
    if sys.platform == "win32":
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
        sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(
        description="Generate release notes from git log",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python release_notes.py --from=v1.0.0 --to=HEAD --version=1.1.0
  python release_notes.py --from=main --to=develop --format=json
  python release_notes.py --last-tag --output=RELEASE.md
        """,
    )

    parser.add_argument(
        "--from",
        "-f",
        dest="from_ref",
        type=str,
        default=None,
        help="Starting reference (tag, branch, commit)",
    )
    parser.add_argument(
        "--to",
        "-t",
        dest="to_ref",
        type=str,
        default="HEAD",
        help="Ending reference (default: HEAD)",
    )
    parser.add_argument(
        "--version",
        "-v",
        type=str,
        default="unreleased",
        help="Release version (default: unreleased)",
    )
    parser.add_argument("--last-tag", action="store_true", help="Use the last tag as --from")
    parser.add_argument(
        "--format",
        choices=["markdown", "json", "html"],
        default="markdown",
        help="Output format (default: markdown)",
    )
    parser.add_argument(
        "--output", "-o", type=Path, default=None, help="Output file (default: stdout)"
    )

    args = parser.parse_args()

    # Obtener from_ref
    from_ref = args.from_ref
    if args.last_tag:
        # Obtener el último tag
        result = subprocess.run(
            ["git", "describe", "--tags", "--abbrev=0"], capture_output=True, text=True, check=False
        )
        if result.returncode == 0:
            from_ref = result.stdout.strip()
            print(f"Using last tag: {from_ref}")
        else:
            print("No tags found, using first commit", file=sys.stderr)
            from_ref = "$(git rev-list --max-parents=0 HEAD)"

    if not from_ref:
        print("Error: --from or --last-tag is required", file=sys.stderr)
        return 1

    # Obtener repo root
    repo_root = Path.cwd()
    while (repo_root / ".git").is_dir() is False and repo_root != repo_root.parent:
        repo_root = repo_root.parent

    # Obtener commits
    print(f"Generating release notes: {from_ref}...{args.to_ref}")
    commits = get_git_commits(from_ref, args.to_ref, repo_root)

    if not commits:
        print(f"No commits found between {from_ref} and {args.to_ref}", file=sys.stderr)
        return 1

    print(f"Found {len(commits)} commits")

    # Generar release notes
    notes = generate_release_notes(commits, args.version, from_ref, args.to_ref)

    # Renderizar según formato
    if args.format == "markdown":
        content = render_markdown(notes)
    elif args.format == "json":
        content = render_json(notes)
    else:  # html
        content = render_html(notes)

    # Escribir salida
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        with open(args.output, "w", encoding="utf-8") as f:
            f.write(content)
        print(f"Release notes saved to: {args.output}")
    else:
        print("\n" + content)

    return 0


if __name__ == "__main__":
    sys.exit(main())

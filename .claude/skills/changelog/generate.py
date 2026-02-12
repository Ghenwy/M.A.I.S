#!/usr/bin/env python3
"""
Changelog Generator - MAIS+ Framework v1.1.0

Genera changelog acumulativo desde git log con FIFO de 1000 líneas.
Template profesional para editores de texto (VS Code, etc)
"""

import argparse
import json
import os
import re
import subprocess
import sys
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Optional, TypedDict, Union

# Importar módulo de filtros
try:
    from changelog.filters import FilterConfig, apply_filters
except ImportError:
    from filters import FilterConfig, apply_filters

# Configurar encoding UTF-8 para Windows
if sys.platform == "win32":
    import io

    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

# Configuración
MAX_LINES = 1000
MAX_DETAIL_DAYS = 7
MAX_MEDIUM_DAYS = 30
OUTPUT_FILE = Path(__file__).parents[2] / "CHANGELOG.md"
CHECKPOINT_FILE = Path(__file__).parent / ".checkpoint"

# Categorías con emoji
CATEGORIES = {
    "feat": ("✨", "NEW"),
    "fix": ("🐛", "FIX"),
    "refactor": ("♻️", "REFACTOR"),
    "docs": ("📚", "DOCS"),
    "style": ("🎨", "STYLE"),
    "test": ("✅", "TEST"),
    "chore": ("🔧", "CHORE"),
    "perf": ("⚡", "PERF"),
}

# Regex compilado para detectar breaking changes
BREAKING_PATTERN = re.compile(r"BREAKING CHANGE:", re.IGNORECASE)
BREAKING_EXCLAMATION = re.compile(
    r"feat!|fix!|refactor!|perf!|test!|chore!|docs!|style!", re.IGNORECASE
)

# Constante para la leyenda de emojis
EMOJI_LEGEND = "Legend: ✨=NEW 🐛=FIX ♻️=REFACTOR 📚=DOCS 🔧=CHORE 📝=OTHER ⚡=PERF"


@dataclass(frozen=True)
class Stats:
    """Estadísticas de commits para TL;DR stats line."""

    total: int
    feat: int
    fix: int
    refactor: int
    docs: int
    test: int
    chore: int
    perf: int
    style: int
    other: int
    breaking: int
    last_commit_date: str


@dataclass(frozen=True)
class VersionInfo:
    """Información de versión del framework."""

    version: str
    released_date: str
    since_date: str


@dataclass(frozen=True)
class BreakingChange:
    """Representa un breaking change detectado."""

    commit_hash: str
    date: str
    subject: str
    description: str


@dataclass(frozen=True)
class VelocityMetrics:
    """Métricas de velocidad de desarrollo."""

    commits_last_7d: int
    commits_last_30d: int
    commits_last_90d: int
    avg_daily_7d: float
    avg_daily_30d: float
    avg_daily_90d: float
    trend_7d: str  # "↑", "↓", "→"
    trend_30d: str
    most_active_day: str
    most_active_count: int
    streak_days: int  # días consecutivos con commits


class HistoryMonthData(TypedDict):
    """Datos de un mes en el historial."""

    count: int
    items: list[str]


class Zones(TypedDict):
    """Zonas temporales de commits."""

    detail: list[dict[str, Any]]
    medium: dict[str, list[dict[str, Any]]]
    history: dict[str, HistoryMonthData]


def detect_breaking_changes(commits: list[dict]) -> list[BreakingChange]:
    """Detecta y extrae breaking changes desde la lista de commits.

    Busca patrones:
    - "BREAKING CHANGE:" en el body del commit
    - "feat!:", "fix!:", etc. en el subject del commit

    Args:
        commits: Lista de diccionarios con commits (hash, date, author, subject, body)

    Returns:
        Lista de BreakingChange ordenados por fecha descendente (más recientes primero)
    """
    breaking_list: list[BreakingChange] = []

    for commit in commits:
        subject = commit.get("subject", "")
        body = commit.get("body", "")
        commit_hash = commit.get("hash", "")
        commit_date = commit.get("date", "")

        # Detectar breaking change por "BREAKING CHANGE:" en body
        breaking_match = BREAKING_PATTERN.search(body)
        has_exclamations = BREAKING_EXCLAMATION.search(subject)

        if breaking_match or has_exclamations:
            # Extraer descripción
            description = ""

            if breaking_match:
                # Todo el texto después de "BREAKING CHANGE:"
                desc_start = breaking_match.end()
                description = body[desc_start:].strip()

            if has_exclamations and not description:
                # Si no hay descripción en body, usar el subject
                description = subject

            # Truncar descripción si es muy larga
            if len(description) > 100:
                description = description[:97] + "..."

            breaking_list.append(
                BreakingChange(
                    commit_hash=commit_hash,
                    date=commit_date,
                    subject=subject,
                    description=description,
                )
            )

    # Ordenar por fecha descendente (más recientes primero)
    breaking_list.sort(key=lambda b: b.date, reverse=True)

    return breaking_list


def render_breaking_box(count: int, breaking_changes: list[BreakingChange]) -> list[str]:
    """Genera un ASCII box prominente para breaking changes.

    Args:
        count: Número de breaking changes detectados
        breaking_changes: Lista de BreakingChange con detalles

    Returns:
        Lista de líneas del ASCII box
    """
    lines: list[str] = []

    if count == 0:
        return lines

    # Título con advertencia
    title = f"⚠️  BREAKING CHANGES DETECTED ({count}) ⚠️"

    # Línea superior del box
    lines.append("┌" + "═" * 76)
    lines.append("│")

    # Título centrado
    padding = (76 - len(title)) // 2
    lines.append("│" + " " * padding + title + " " * (76 - padding - len(title)))
    lines.append("│")
    lines.append("├" + "═" * 76)
    lines.append("│")

    # Mostrar hasta 5 breaking changes más recientes
    display_limit = min(5, len(breaking_changes))

    for i, bc in enumerate(breaking_changes[:display_limit]):
        # Formatear fecha
        try:
            dt = datetime.fromisoformat(bc.date)
            date_str = dt.strftime("%Y-%m-%d")
        except (ValueError, TypeError):
            date_str = "Unknown"

        # Hash + fecha
        header = f"[{bc.commit_hash}] {date_str}"
        lines.append("│" + " " * 2 + header)

        # Subject truncado
        subject_display = bc.subject[:70]
        if len(bc.subject) > 70:
            subject_display = subject_display[:67] + "..."
        lines.append("│" + " " * 4 + "→ " + subject_display)

        # Descripción (si existe)
        if bc.description:
            desc_display = bc.description[:66]
            if len(bc.description) > 66:
                desc_display = desc_display[:63] + "..."
            lines.append("│" + " " * 6 + "⚠ " + desc_display)

        # Separador entre items (pero no después del último)
        if i < display_limit - 1:
            lines.append("│")

    # Nota si hay más breaking changes
    if count > display_limit:
        remaining = count - display_limit
        note = f"... and {remaining} more breaking change(s) in history"
        lines.append("│")
        lines.append("│" + " " * 2 + note)

    lines.append("│")
    lines.append("└" + "═" * 76)
    lines.append("")

    return lines


def calculate_velocity_metrics(commits: list[dict], now: datetime) -> VelocityMetrics:
    """Calcula métricas de velocidad de desarrollo y tendencias.

    Args:
        commits: Lista de diccionarios con commits (hash, date, author, subject, body)
        now: Fecha actual para calcular deltas

    Returns:
        VelocityMetrics con contadores por periodo, promedios diarios y tendencias
    """
    if not commits:
        return VelocityMetrics(
            commits_last_7d=0,
            commits_last_30d=0,
            commits_last_90d=0,
            avg_daily_7d=0.0,
            avg_daily_30d=0.0,
            avg_daily_90d=0.0,
            trend_7d="→",
            trend_30d="→",
            most_active_day="",
            most_active_count=0,
            streak_days=0,
        )

    # Agrupar commits por día
    daily_counts: dict[str, int] = {}
    for commit in commits:
        try:
            dt = datetime.fromisoformat(commit["date"])
            # Normalizar a UTC si tiene timezone, o asumir UTC si no tiene
            if dt.tzinfo is not None:
                dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
            day_key = dt.strftime("%Y-%m-%d")
            daily_counts[day_key] = daily_counts.get(day_key, 0) + 1
        except (ValueError, KeyError, TypeError):
            continue

    # Calcular commits en las ventanas de tiempo (normalizar now a naive)
    now_naive = now.replace(tzinfo=None)
    cutoff_7d = now_naive - timedelta(days=7)
    cutoff_30d = now_naive - timedelta(days=30)
    cutoff_90d = now_naive - timedelta(days=90)

    commits_7d: list[tuple[str, int]] = []
    commits_30d: list[tuple[str, int]] = []
    commits_90d: list[tuple[str, int]] = []

    for day_key, count in sorted(daily_counts.items()):
        try:
            day_dt = datetime.strptime(day_key, "%Y-%m-%d")
            if day_dt >= cutoff_7d:
                commits_7d.append((day_key, count))
            if day_dt >= cutoff_30d:
                commits_30d.append((day_key, count))
            if day_dt >= cutoff_90d:
                commits_90d.append((day_key, count))
        except ValueError:
            continue

    total_7d = sum(c for _, c in commits_7d)
    total_30d = sum(c for _, c in commits_30d)
    total_90d = sum(c for _, c in commits_90d)

    # Promedios diarios
    avg_7d = total_7d / 7.0
    avg_30d = total_30d / 30.0
    avg_90d = total_90d / 90.0

    # Calcular tendencias (comparar primera vs segunda mitad del periodo)
    def calculate_trend(period: list[tuple[str, int]]) -> str:
        if len(period) < 2:
            return "→"
        mid = len(period) // 2
        first_half = sum(c for _, c in period[:mid])
        second_half = sum(c for _, c in period[mid:])
        if second_half > first_half * 1.2:
            return "↑"
        elif second_half < first_half * 0.8:
            return "↓"
        return "→"

    trend_7d = calculate_trend(commits_7d)
    trend_30d = calculate_trend(commits_30d)

    # Día más activo
    most_active_day = ""
    most_active_count = 0
    for day_key, count in daily_counts.items():
        if count > most_active_count:
            most_active_count = count
            most_active_day = day_key

    # Calcular streak actual (días consecutivos con commits)
    streak = 0
    today = now.date()
    for i in range(365):  # Máximo 1 año de streak
        check_date = today - timedelta(days=i)
        day_key = check_date.strftime("%Y-%m-%d")
        if day_key in daily_counts:
            streak += 1
        else:
            break

    return VelocityMetrics(
        commits_last_7d=total_7d,
        commits_last_30d=total_30d,
        commits_last_90d=total_90d,
        avg_daily_7d=round(avg_7d, 1),
        avg_daily_30d=round(avg_30d, 1),
        avg_daily_90d=round(avg_90d, 1),
        trend_7d=trend_7d,
        trend_30d=trend_30d,
        most_active_day=most_active_day,
        most_active_count=most_active_count,
        streak_days=streak,
    )


def render_velocity_box(metrics: VelocityMetrics) -> list[str]:
    """Genera un ASCII box con métricas de velocidad y tendencias.

    Args:
        metrics: VelocityMetrics con los datos calculados

    Returns:
        Lista de líneas del ASCII box
    """
    lines: list[str] = []

    # Título
    title = "⚡ VELOCITY & ACTIVITY METRICS"

    # Línea superior del box
    lines.append("┌" + "═" * 76)
    lines.append("│")
    lines.append("│" + " " * 20 + title + " " * (76 - 20 - len(title)))
    lines.append("│")
    lines.append("├" + "═" * 76)
    lines.append("│")

    # Sección de commits recientes
    lines.append("│  📊 COMMITS BY PERIOD")
    lines.append("│")

    # 7 días
    trend_7 = metrics.trend_7d
    line_7d = f"│     Last 7d:   {metrics.commits_last_7d:3d} commits  ({metrics.avg_daily_7d:4.1f}/day)  {trend_7}"
    lines.append(line_7d)

    # 30 días
    trend_30 = metrics.trend_30d
    line_30d = f"│     Last 30d:  {metrics.commits_last_30d:3d} commits  ({metrics.avg_daily_30d:4.1f}/day)  {trend_30}"
    lines.append(line_30d)

    # 90 días
    line_90d = f"│     Last 90d:  {metrics.commits_last_90d:3d} commits  ({metrics.avg_daily_90d:4.1f}/day)  →"
    lines.append(line_90d)

    lines.append("│")
    lines.append("├" + "─" * 76)
    lines.append("│")

    # Sección de actividad
    lines.append("│  🎯 ACTIVITY INSIGHTS")
    lines.append("│")

    # Streak actual
    streak_text = f"{metrics.streak_days} day(s)"
    if metrics.streak_days >= 7:
        streak_text += " 🔥"
    lines.append(f"│     Current streak:  {streak_text}")

    # Día más activo
    if metrics.most_active_day:
        lines.append(
            f"│     Most active day: {metrics.most_active_day} ({metrics.most_active_count} commits)"
        )
    else:
        lines.append("│     Most active day: N/A")

    # Densidad de actividad
    if metrics.commits_last_30d > 0:
        activity_days = min(30, metrics.commits_last_30d)
        density = (activity_days / 30.0) * 100
        density_bar = "█" * int(density / 10) + "░" * (10 - int(density / 10))
        lines.append(f"│     Activity density: [{density_bar}] {density:.0f}%")

    lines.append("│")
    lines.append("└" + "═" * 76)
    lines.append("")

    return lines


def get_version_info(commits: list[dict]) -> VersionInfo:
    """Obtiene información de versión desde version.json y commits.

    Args:
        commits: Lista de commits para calcular fechas

    Returns:
        VersionInfo con versión, fecha release y fecha desde
    """
    version = "unknown"
    released_date = ""
    since_date = ""

    # Leer version.json
    version_file = Path(__file__).parents[2] / "Framework" / "version.json"
    if version_file.exists():
        try:
            with open(version_file, encoding="utf-8") as f:
                data = json.load(f)
                version = data.get("framework", {}).get("version", "unknown")
        except (OSError, json.JSONDecodeError, KeyError):
            version = "unknown"

    # Calcular fechas desde commits
    if commits:
        # Released date: commit más reciente
        last_commit = commits[-1]
        if last_commit.get("date"):
            try:
                dt = datetime.fromisoformat(last_commit["date"])
                released_date = dt.strftime("%b %d, %Y")
            except (ValueError, TypeError):
                released_date = "Unknown"

        # Since date: commit más antiguo
        first_commit = commits[0]
        if first_commit.get("date"):
            try:
                dt = datetime.fromisoformat(first_commit["date"])
                since_date = dt.strftime("%b %Y")
            except (ValueError, TypeError):
                since_date = "Unknown"

    return VersionInfo(version=version, released_date=released_date, since_date=since_date)


def calculate_stats(commits: list[dict]) -> Stats:
    """Calcula estadísticas desde la lista de commits.

    Args:
        commits: Lista de diccionarios con commits (hash, date, author, subject, body)

    Returns:
        Stats con contadores por categoría y breaking changes
    """
    total = len(commits)
    feat = fix = refactor = docs = test = chore = perf = style = other = 0
    breaking = 0
    last_date = ""

    for commit in commits:
        # Categorizar commit
        _, cat_name, _ = categorize_commit(commit["subject"])

        # Incrementar contadores
        if cat_name == "NEW":
            feat += 1
        elif cat_name == "FIX":
            fix += 1
        elif cat_name == "REFACTOR":
            refactor += 1
        elif cat_name == "DOCS":
            docs += 1
        elif cat_name == "TEST":
            test += 1
        elif cat_name == "CHORE":
            chore += 1
        elif cat_name == "PERF":
            perf += 1
        elif cat_name == "STYLE":
            style += 1
        else:
            other += 1

        # Detectar breaking changes
        subject = commit.get("subject", "")
        body = commit.get("body", "")

        if BREAKING_PATTERN.search(body) or BREAKING_EXCLAMATION.search(subject):
            breaking += 1

        # Guardar última fecha
        if commit.get("date"):
            last_date = commit["date"]

    # Formatear última fecha para display
    last_formatted = ""
    if last_date:
        try:
            dt = datetime.fromisoformat(last_date)
            last_formatted = dt.strftime("%b %d, %Y")
        except (ValueError, TypeError):
            last_formatted = "Unknown"

    return Stats(
        total=total,
        feat=feat,
        fix=fix,
        refactor=refactor,
        docs=docs,
        test=test,
        chore=chore,
        perf=perf,
        style=style,
        other=other,
        breaking=breaking,
        last_commit_date=last_formatted,
    )


def load_checkpoint() -> dict:
    """Carga el último checkpoint."""
    if CHECKPOINT_FILE.exists():
        with open(CHECKPOINT_FILE, encoding="utf-8") as f:
            return json.load(f)
    return {"last_commit_hash": None, "last_commit_date": None}


def save_checkpoint(checkpoint: dict) -> None:
    """Guarda el checkpoint actual."""
    checkpoint["generated_at"] = datetime.now(timezone.utc).isoformat()
    with open(CHECKPOINT_FILE, "w", encoding="utf-8") as f:
        json.dump(checkpoint, f, indent=2, ensure_ascii=False)


def get_git_commits(since_hash: Optional[str] = None) -> list:
    """Obtiene commits desde el inicio o desde el último checkpoint."""
    cmd = ["git", "log", "--all", "--pretty=format:%H|%ai|%an|%s|%b", "--reverse"]
    if since_hash:
        result = subprocess.run(
            ["git", "rev-parse", f"{since_hash}^{{0}}"], capture_output=True, text=True, check=False
        )
        if result.returncode == 0:
            cmd.extend(["--ancestry-path", f"{since_hash}..HEAD"])

    result = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=Path(__file__).parents[3], check=False)

    if result.returncode != 0:
        print(f"Error getting git log: {result.stderr}")
        return []

    commits = []
    stdout = result.stdout or ""
    for line in stdout.strip().split("\n"):
        if not line:
            continue
        # Split with maxsplit=4 to preserve | in subject/body if present
        parts = line.split("|", 4)
        if len(parts) >= 4:
            # Validate date format before parsing
            date_str = parts[1].strip()
            try:
                # Test if date is valid ISO format
                datetime.fromisoformat(date_str)
            except ValueError:
                # Skip invalid entries
                continue

            commits.append(
                {
                    "hash": parts[0][:8],
                    "date": date_str,
                    "author": parts[2],
                    "subject": parts[3],
                    "body": parts[4] if len(parts) > 4 else "",
                }
            )

    return commits


def categorize_commit(subject: str) -> tuple:
    """Detecta la categoría del commit desde el mensaje."""
    for prefix, (emoji, name) in CATEGORIES.items():
        if subject.lower().startswith(f"{prefix}(") or subject.lower().startswith(f"{prefix}:"):
            return emoji, name, prefix
    return "📝", "OTHER", "other"


def format_commits_by_zone(commits: list, now: datetime) -> Zones:
    """Agrupa commits en las 3 zonas según su antigüedad."""
    zones: Zones = {
        "detail": [],  # Últimos 7 días - uno por uno
        "medium": {},  # Último mes - agrupado por día
        "history": {},  # Antiguo - agrupado por mes
    }

    for commit in commits:
        commit_date = datetime.fromisoformat(commit["date"])
        days_ago = (now - commit_date).days

        emoji, cat_name, cat_prefix = categorize_commit(commit["subject"])
        commit["emoji"] = emoji
        commit["category"] = cat_name
        commit["prefix"] = cat_prefix

        if days_ago <= MAX_DETAIL_DAYS:
            zones["detail"].append(commit)
        elif days_ago <= MAX_MEDIUM_DAYS:
            day_key = commit_date.strftime("%Y-%m-%d")
            if day_key not in zones["medium"]:
                zones["medium"][day_key] = []
            zones["medium"][day_key].append(commit)
        else:
            month_key = commit_date.strftime("%Y-%m")
            if month_key not in zones["history"]:
                zones["history"][month_key] = {"count": 0, "items": []}
            zones["history"][month_key]["count"] += 1
            if len(zones["history"][month_key]["items"]) < 5:
                # Limpiar el mensaje para historial
                clean_msg = commit["subject"]
                if "(" in clean_msg and ")" in clean_msg:
                    clean_msg = clean_msg.split(")", 1)[1].strip()
                zones["history"][month_key]["items"].append(clean_msg[:50])

    return zones


def render_header(
    now: datetime,
    total_commits: int,
    stats: Optional[Stats] = None,
    version_info: Optional[VersionInfo] = None,
) -> list:
    """Genera el header del changelog con TL;DR stats line y Version Banner.

    Args:
        now: Fecha actual
        total_commits: Número total de commits
        stats: Estadísticas calculadas (opcional)
        version_info: Información de versión (opcional)

    Returns:
        Lista de líneas del header
    """
    lines = []

    # Línea de separación superior
    lines.append("┌" + "─" * 76)
    lines.append("│" + " " * 76)

    # Título centrado
    title = "CHANGELOG - MAIS+ FRAMEWORK"
    padding = (76 - len(title)) // 2
    lines.append("│" + " " * padding + title + " " * (76 - padding - len(title)))

    lines.append("│" + " " * 76)

    # Info
    gen_str = f"Generated: {now.strftime('%Y-%m-%d %H:%M')} UTC"
    total_str = f"Total Commits: {total_commits}"

    lines.append(
        "│"
        + " " * 4
        + gen_str
        + " " * (76 - len(gen_str) - len(total_str) - 8)
        + total_str
        + " " * 4
    )
    lines.append("│" + " " * 76)
    lines.append("└" + "─" * 76)

    # TL;DR Stats Line (si hay stats)
    if stats:
        stats_parts = []
        stats_parts.append(f"🚀 {stats.total} commits")
        stats_parts.append(f"{stats.feat} features")
        stats_parts.append(f"{stats.fix} fixes")
        if stats.breaking > 0:
            stats_parts.append(f"{stats.breaking} breaking")
        stats_parts.append(f"Last: {stats.last_commit_date}")

        stats_line = " | ".join(stats_parts)
        lines.append("")
        lines.append(stats_line)

    # Version Banner (si hay version info)
    if version_info:
        version_parts = []
        version_parts.append(f"📦 v{version_info.version}")
        if version_info.released_date:
            version_parts.append(f"Released: {version_info.released_date}")
        if version_info.since_date:
            version_parts.append(f"Since: {version_info.since_date}")

        version_line = " | ".join(version_parts)
        lines.append(version_line)

    # Espacio final después de stats y version
    if stats or version_info:
        lines.append("")

    return lines


def render_section_box(title: str, icon: str = "") -> list:
    """Genera una caja de sección."""
    lines = []

    if icon:
        title_line = f"{icon} {title}"
    else:
        title_line = title

    lines.append("┌" + "─" * 76)
    lines.append("│" + " " * 3 + title_line + " " * (76 - len(title_line) - 3))
    lines.append("├" + "─" * 76)

    return lines


def render_section_bottom() -> list:
    """Genera el cierre de sección."""
    return ["└" + "─" * 76, ""]


def render_changelog(
    zones: Zones, now: datetime, total_commits: int, all_commits: list[dict]
) -> str:
    """Genera el markdown del changelog con template profesional.

    Args:
        zones: Diccionario con commits agrupados por zona
        now: Fecha actual
        total_commits: Número total de commits
        all_commits: Lista completa de commits para calcular stats

    Returns:
        String con el changelog formateado
    """
    lines = []

    # Calcular estadísticas para TL;DR stats line
    stats = calculate_stats(all_commits)

    # Calcular información de versión
    version_info = get_version_info(all_commits)

    # HEADER con TL;DR stats y Version Banner
    lines.extend(render_header(now, total_commits, stats, version_info))

    # BREAKING CHANGES ALERT BOX (si hay breaking changes)
    if stats.breaking > 0:
        breaking_changes = detect_breaking_changes(all_commits)
        lines.extend(render_breaking_box(stats.breaking, breaking_changes))

    # VELOCITY & ACTIVITY METRICS BOX
    velocity_metrics = calculate_velocity_metrics(all_commits, now)
    lines.extend(render_velocity_box(velocity_metrics))

    # ZONA DETALLE (últimos 7 días)
    if zones["detail"]:
        lines.extend(render_section_box("LATEST CHANGES - Last 7 Days", "📅"))

        # Agrupar por categoría
        by_category: dict[str, list[dict]] = {}
        for commit in zones["detail"]:
            cat = commit["category"]
            if cat not in by_category:
                by_category[cat] = []
            by_category[cat].append(commit)

        # Orden de categorías
        cat_order = ["NEW", "FIX", "REFACTOR", "DOCS", "TEST", "PERF", "STYLE", "CHORE", "OTHER"]

        first_cat = True
        for cat_key in cat_order:
            if cat_key not in by_category:
                continue

            commits = by_category[cat_key]
            emoji = CATEGORIES.get(commits[0]["prefix"], ("📝",))[0]

            # Separador entre categorías
            if not first_cat:
                lines.append("│" + " " * 76)
            first_cat = False

            # Header de categoría
            cat_line = f"{emoji} {cat_key}"
            if commits:
                cat_line += f" ({len(commits)})"
            lines.append("│" + " " * 76)
            lines.append("│" + " " * 3 + cat_line + " " * (76 - len(cat_line) - 3))
            lines.append("├" + "─" * 76)

            # Commits
            for commit in commits:
                date_str = datetime.fromisoformat(commit["date"]).strftime("%m/%d")
                hash_str = commit["hash"]
                subject = commit["subject"]
                author = commit["author"]

                # Formato: |   [HASH] date - subject
                line = f"│   [{hash_str}] {date_str} - {subject}"

                # Truncar si es muy largo
                if len(line) > 76:
                    line = line[:73] + "..."

                padding = 76 - len(line)
                lines.append(line + " " * padding)

        lines.extend(render_section_bottom())
        lines.append("")

    # ZONA MEDIA (último mes, agrupado por día)
    if zones["medium"]:
        lines.extend(render_section_box("RECENT HISTORY - Last 30 Days", "📊"))

        # Ordenar días descendente
        sorted_days = sorted(zones["medium"].keys(), reverse=True)

        for i, day_key in enumerate(sorted_days):
            commits = zones["medium"][day_key]

            # Formatear fecha
            day_date = datetime.strptime(day_key, "%Y-%m-%d")
            day_str = day_date.strftime("%A, %B %d, %Y")

            # Agrupar por categoría
            by_category_day: dict[str, list[dict]] = {}
            for commit in commits:
                cat = commit["category"]
                if cat not in by_category_day:
                    by_category_day[cat] = []
                by_category_day[cat].append(commit)

            # Línea del día
            day_line = f"📆 {day_str} - {len(commits)} commit(s)"
            lines.append("│" + " " * 3 + day_line + " " * (76 - len(day_line) - 3))

            # Categorías del día
            for cat_name in [
                "NEW",
                "FIX",
                "REFACTOR",
                "DOCS",
                "TEST",
                "PERF",
                "STYLE",
                "CHORE",
                "OTHER",
            ]:
                if cat_name not in by_category_day:
                    continue
                emoji = CATEGORIES.get(by_category_day[cat_name][0]["prefix"], ("📝",))[0]
                cat_line = f"      {emoji} {cat_name}: {len(by_category_day[cat_name])}"
                lines.append("│" + cat_line + " " * (76 - len(cat_line)))

            # Separador entre días (pero no después del último)
            if i < len(sorted_days) - 1:
                lines.append("│" + " " * 76)

        lines.extend(render_section_bottom())
        lines.append("")

    # ZONA HISTORIAL (antiguo, muy resumido)
    if zones["history"]:
        lines.extend(render_section_box("HISTORICAL ARCHIVE", "🗂️"))

        # Ordenar meses descendente
        sorted_months = sorted(zones["history"].keys(), reverse=True)

        for i, month_key in enumerate(sorted_months):
            data = zones["history"][month_key]

            # Formatear mes
            month_date = datetime.strptime(month_key, "%Y-%m")
            month_str = month_date.strftime("%B %Y")

            month_line = f"📅 {month_str}: {data['count']} commits"
            lines.append("│" + " " * 3 + month_line + " " * (76 - len(month_line) - 3))

            # Items destacados
            if data["items"]:
                for item in data["items"]:
                    item_line = f"      • {item}"
                    lines.append("│" + item_line + " " * (76 - len(item_line)))

            # Separador entre meses
            if i < len(sorted_months) - 1:
                lines.append("│" + " " * 76)

        lines.extend(render_section_bottom())
        lines.append("")

    # FOOTER
    line_count = len(lines)
    lines.append("┌" + "─" * 76)
    lines.append("│" + " " * 76)

    footer_info = f"This changelog is auto-generated from git log │ Lines: {line_count}/{MAX_LINES}"
    padding = (76 - len(footer_info)) // 2
    lines.append("│" + " " * padding + footer_info + " " * (76 - padding - len(footer_info)))
    lines.append("│" + " " * 76)
    lines.append(
        "│" + " " * 15 + "Oldest entries are removed when FIFO limit is reached" + " " * 15
    )
    lines.append("│" + " " * 76)

    # Emoji Legend
    legend_padding = (76 - len(EMOJI_LEGEND)) // 2
    lines.append(
        "│" + " " * legend_padding + EMOJI_LEGEND + " " * (76 - legend_padding - len(EMOJI_LEGEND))
    )
    lines.append("│" + " " * 76)
    lines.append("└" + "─" * 76)

    return "\n".join(lines)


def apply_fifo(content: str) -> str:
    """Aplica FIFO si excede MAX_LINES."""
    lines = content.split("\n")

    if len(lines) <= MAX_LINES:
        return content

    # Si hay sección Historical, reducirla primero
    historical_idx = -1
    for i, line in enumerate(lines):
        if "HISTORICAL ARCHIVE" in line:
            historical_idx = i
            break

    if historical_idx > 0:
        # Encontrar el final del archivo
        historical_lines = lines[historical_idx:]

        # Buscar dónde empezar a cortar (mitad del historial)
        mid_point = len(historical_lines) // 3
        reduced_historical = historical_lines[:mid_point]

        # Añadir nota de truncado
        insert_idx = historical_idx + mid_point - 3
        reduced_historical.insert(
            insert_idx, "│" + " " * 20 + "[... FIFO: older history truncated ...]" + " " * 20
        )

        new_lines = lines[:historical_idx] + reduced_historical

        if len(new_lines) <= MAX_LINES:
            return "\n".join(new_lines)

    # Si todavía excede, cortar desde el final manteniendo el footer
    footer_start = -1
    for i in range(len(lines) - 1, -1, -1):
        if lines[i].startswith("┌" + "─" * 76) and i > len(lines) - 20:
            footer_start = i
            break

    if footer_start > 0:
        # Cortar líneas del medio, mantener header y footer
        keep_lines = lines[:50] + lines[footer_start:]
        if len(keep_lines) <= MAX_LINES:
            return "\n".join(keep_lines)

    # Último recurso: cortar desde el final
    return "\n".join(lines[-MAX_LINES:])


def render_compact(commits: list[dict], now: datetime) -> str:
    """Genera changelog en modo compacto (denso) para power users.

    Formato: [HASH] date - subject (una línea por commit)
    Sin ASCII boxes, solo texto plano.

    Args:
        commits: Lista de diccionarios con commits
        now: Fecha actual

    Returns:
        String con el changelog compacto formateado
    """
    lines: list[str] = []

    # Header minimal
    lines.append(f"# CHANGELOG - Generated: {now.strftime('%Y-%m-%d %H:%M')} UTC")
    lines.append(f"# Total Commits: {len(commits)}")
    lines.append("")

    # Stats rápidas
    stats = calculate_stats(commits)
    lines.append(
        f"## Stats: {stats.total} commits | {stats.feat} feat | {stats.fix} fix | {stats.breaking} breaking"
    )
    lines.append("")

    # Commits en formato compacto (uno por línea)
    lines.append("## Commits")
    for commit in commits:
        commit_hash = commit.get("hash", "")
        date = commit.get("date", "")
        subject = commit.get("subject", "")

        # Formatear fecha corta
        try:
            dt = datetime.fromisoformat(date)
            date_str = dt.strftime("%Y-%m-%d")
        except (ValueError, TypeError):
            date_str = date[:10] if date else "Unknown"

        # Línea compacta: [HASH] date - subject
        compact_line = f"[{commit_hash}] {date_str} - {subject}"
        lines.append(compact_line)

    return "\n".join(lines)


def main() -> None:
    """Función principal con soporte para modo compacto y filtros."""
    # Parse argumentos CLI
    parser = argparse.ArgumentParser(
        description="Changelog Generator - MAIS+ Framework",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python generate.py                           # Generar changelog estándar
  python generate.py --compact                 # Generar changelog compacto (denso)
  python generate.py --component=dashboard     # Filtrar por componente
  python generate.py --scope=feat --limit=10   # Últimos 10 features
        """,
    )
    parser.add_argument(
        "--compact",
        "-c",
        action="store_true",
        help="Modo compacto: salida densa sin ASCII boxes (power users)",
    )
    parser.add_argument(
        "--output",
        "-o",
        type=Path,
        default=None,
        help="Archivo de salida (default: CHANGELOG.md o CHANGELOG-COMPACT.md)",
    )

    # Argumentos de filtros
    parser.add_argument(
        "--component", type=str, default=None, help="Filtrar por componente/scope: feat(dashboard):"
    )
    parser.add_argument(
        "--author", type=str, default=None, help="Filtrar por autor (exacto o substring)"
    )
    parser.add_argument(
        "--scope",
        type=str,
        default=None,
        choices=["feat", "fix", "refactor", "docs", "test", "chore", "perf", "style"],
        help="Filtrar por tipo de commit",
    )
    parser.add_argument(
        "--since", type=str, default=None, help="Filtrar desde fecha (ISO format: YYYY-MM-DD)"
    )
    parser.add_argument(
        "--until", type=str, default=None, help="Filtrar hasta fecha (ISO format: YYYY-MM-DD)"
    )
    parser.add_argument("--limit", "-n", type=int, default=None, help="Límite de commits a mostrar")

    args = parser.parse_args()

    # Crear configuración de filtros
    filter_config = FilterConfig(
        component=args.component,
        author=args.author,
        scope=args.scope,
        since=args.since,
        until=args.until,
        limit=args.limit,
    )

    print("Changelog Generator - MAIS+ Framework")
    if args.compact:
        print("Mode: COMPACT (dense output)")
    if filter_config.is_active():
        print(
            f"Filters: component={filter_config.component or 'None'}, "
            f"author={filter_config.author or 'None'}, "
            f"scope={filter_config.scope or 'None'}, "
            f"limit={filter_config.limit or 'None'}"
        )
    print("")

    repo_root = Path(__file__).parents[3]
    os.chdir(repo_root)

    # Obtener todos los commits
    all_commits = get_git_commits(None)
    now = datetime.now(timezone.utc)

    # Aplicar filtros si están activos
    if filter_config.is_active():
        original_count = len(all_commits)
        all_commits = apply_filters(all_commits, filter_config)
        filtered_count = len(all_commits)
        print(f"Commits: {original_count} total → {filtered_count} filtered")
    else:
        print(f"Commits: {len(all_commits)} total")

    # Seleccionar output file
    if args.output:
        output_file = args.output
    elif args.compact:
        output_file = OUTPUT_FILE.parent / "CHANGELOG-COMPACT.md"
    else:
        output_file = OUTPUT_FILE

    # Generar contenido según modo
    if args.compact:
        content = render_compact(all_commits, now)
    else:
        checkpoint = load_checkpoint()
        since_hash = checkpoint.get("last_commit_hash")

        print(f"Checkpoint: {since_hash or 'Desde inicio'}")

        commits = get_git_commits(since_hash)
        print(f"Commits nuevos: {len(commits)}")

        zones = format_commits_by_zone(all_commits, now)
        content = render_changelog(zones, now, len(all_commits), all_commits)
        content = apply_fifo(content)

        # Actualizar checkpoint si hay commits nuevos
        if commits:
            last_commit = commits[-1]
            save_checkpoint(
                {"last_commit_hash": last_commit["hash"], "last_commit_date": last_commit["date"]}
            )
            print(f"Checkpoint actualizado: {last_commit['hash']}")

    # Escribir archivo
    output_file.parent.mkdir(parents=True, exist_ok=True)
    with open(output_file, "w", encoding="utf-8") as f:
        f.write(content)

    print(f"Changelog guardado: {output_file}")
    print(f"Lineas: {len(content.split(chr(10)))}")


if __name__ == "__main__":
    main()

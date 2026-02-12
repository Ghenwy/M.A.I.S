#!/usr/bin/env python3
"""
Filter Module - MAIS+ Framework Changelog

Sistema de filtros para commits por componente, autor y scope.
"""

from dataclasses import dataclass
from typing import List, Optional


@dataclass(frozen=True)
class FilterConfig:
    """Configuración de filtros para commits.

    Todos los filtros son opcionos y se aplican en conjunto (AND lógico).
    """

    component: Optional[str] = None
    """Filtro por componente (scope del commit): feat(dashboard):"""

    author: Optional[str] = None
    """Filtro por autor (exacto o substring)"""

    scope: Optional[str] = None
    """Filtro por scope tipo: feat, fix, refactor, etc."""

    since: Optional[str] = None
    """Filtro por fecha desde (ISO format)"""

    until: Optional[str] = None
    """Filtro por fecha hasta (ISO format)"""

    limit: Optional[int] = None
    """Límite de commits a retornar"""

    def is_active(self) -> bool:
        """Verifica si hay algún filtro activo."""
        return any(
            [
                self.component is not None,
                self.author is not None,
                self.scope is not None,
                self.since is not None,
                self.until is not None,
                self.limit is not None,
            ]
        )


@dataclass
class ParseResult:
    """Resultado del parsing de conventional commit."""

    scope_type: Optional[str] = None  # feat, fix, etc.
    scope_name: Optional[str] = None  # dashboard, core, etc.
    is_valid: bool = False


def parse_conventional_commit(subject: str) -> ParseResult:
    """Parsea un subject de conventional commit.

    Formato esperado: scope_type(scope_name): description

    Args:
        subject: Subject del commit a parsear

    Returns:
        ParseResult con scope_type, scope_name y is_valid
    """
    if not subject:
        return ParseResult()

    # Patrones válidos:
    # - feat: description
    # - feat(scope): description
    # - feat(dashboard): description

    result = ParseResult()

    # Verificar si tiene formato type(scope):
    if "(" in subject and "):" in subject:
        try:
            # Extraer type y scope
            type_end = subject.index("(")
            scope_end = subject.index("):")

            scope_type = subject[:type_end]
            scope_name = subject[type_end + 1 : scope_end]

            # Validar que el type sea conocido
            known_types = {"feat", "fix", "refactor", "docs", "test", "chore", "perf", "style"}
            if scope_type in known_types:
                result = ParseResult(scope_type=scope_type, scope_name=scope_name, is_valid=True)
        except (ValueError, IndexError):
            pass
    elif ":" in subject:
        # Formato simple type: description
        try:
            type_end = subject.index(":")
            scope_type = subject[:type_end]

            known_types = {"feat", "fix", "refactor", "docs", "test", "chore", "perf", "style"}
            if scope_type in known_types:
                result = ParseResult(scope_type=scope_type, scope_name=None, is_valid=True)
        except (ValueError, IndexError):
            pass

    return result


def apply_filters(commits: List[dict], config: FilterConfig) -> List[dict]:
    """Aplica filtros a la lista de commits.

    Args:
        commits: Lista de diccionarios con commits
        config: FilterConfig con los filtros a aplicar

    Returns:
        Lista filtrada de commits (respeta orden original)
    """
    if not config.is_active():
        return commits

    filtered = commits

    # Filtro por component (scope_name del commit)
    if config.component:
        filtered = [
            c
            for c in filtered
            if config.component.lower()
            in (parse_conventional_commit(c.get("subject", "")).scope_name or "").lower()
        ]

    # Filtro por author
    if config.author:
        filtered = [c for c in filtered if config.author.lower() in c.get("author", "").lower()]

    # Filtro por scope (scope_type del commit)
    if config.scope:
        filtered = [
            c
            for c in filtered
            if config.scope.lower()
            == (parse_conventional_commit(c.get("subject", "")).scope_type or "").lower()
        ]

    # Filtro por fecha since
    if config.since:
        filtered = [c for c in filtered if c.get("date", "") >= config.since]

    # Filtro por fecha until
    if config.until:
        filtered = [c for c in filtered if c.get("date", "") <= config.until]

    # Aplicar límite
    if config.limit and config.limit > 0:
        filtered = filtered[: config.limit]

    return filtered

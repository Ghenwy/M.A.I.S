#!/usr/bin/env python3
"""
Commit Quality Gate - MAIS+ Framework v1.0.0

Pre-commit hook para validar mensajes de commit según Conventional Commits.
Uso: copiar a .git/hooks/commit-msg y hacer ejecutable,
     o ejecutar directamente: python commit_quality_gate.py <commit_file>
"""

import os
import re
import sys
from dataclasses import dataclass
from enum import Enum
from typing import Optional


class ExitCode(Enum):
    """Códigos de salida para el hook."""

    SUCCESS = 0
    INVALID_FORMAT = 1
    SUBJECT_TOO_SHORT = 2
    SUBJECT_TOO_LONG = 3
    BODY_LINE_TOO_LONG = 4
    FORBIDDEN_PATTERN = 5
    EMPTY_COMMIT = 6


@dataclass(frozen=True)
class ValidationResult:
    """Resultado de la validación del mensaje de commit."""

    is_valid: bool
    exit_code: int
    error_message: Optional[str] = None
    warning_message: Optional[str] = None


# Patrones de conventional commits
TYPE_PATTERN = r"^(feat|fix|refactor|docs|style|test|chore|perf|build|ci|revert)"
SCOPE_PATTERN = r"^\([^)]+\)$"
SUBJECT_PATTERN = r"^[a-z].*(?:\.|\!)?$"

# Tipos válidos de commits
VALID_TYPES = {
    "feat",
    "fix",
    "refactor",
    "docs",
    "style",
    "test",
    "chore",
    "perf",
    "build",
    "ci",
    "revert",
}

# Patrones prohibidos en el mensaje
FORBIDDEN_PATTERNS = [
    r"fix\s+fix",  # "fix fix"
    r"wip\b",  # "work in progress"
    r"tmp\b",  # temporal
    r"todo\b",  # TODO en commit
    r"xxxx+",  # placeholder xxxxx
    r"aaaa+",  # placeholder aaaaa
    r"test\s+test",  # "test test"
]

# Límites de longitud
MIN_SUBJECT_LENGTH = 10
MAX_SUBJECT_LENGTH = 72
MAX_BODY_LINE_LENGTH = 72


def parse_commit_message(
    message: str,
) -> tuple[Optional[str], Optional[str], Optional[str], Optional[str]]:
    """Parsea un mensaje de commit en tipo, scope, subject y body.

    Args:
        message: Mensaje completo del commit

    Returns:
        Tupla (type, scope, subject, body) o (None, None, None, None) si formato inválido
    """
    # Separar header del body
    parts = message.split("\n", 1)
    header = parts[0].strip()
    body = parts[1].strip() if len(parts) > 1 else ""

    # Parsear tipo y scope
    if "(" in header and ")" in header:
        # Formato: type(scope): subject
        try:
            type_end = header.index("(")
            scope_end = header.index(")")
            commit_type = header[:type_end]
            scope = header[type_end + 1 : scope_end]
            subject_part = header[scope_end + 2 :].strip()  # Skip "): "
        except (ValueError, IndexError):
            return None, None, None, None
    elif ":" in header:
        # Formato: type: subject
        try:
            colon_pos = header.index(":")
            commit_type = header[:colon_pos]
            scope = None
            subject_part = header[colon_pos + 1 :].strip()
        except (ValueError, IndexError):
            return None, None, None, None
    else:
        return None, None, None, None

    # Validar tipo
    if commit_type not in VALID_TYPES:
        return None, None, None, None

    return commit_type, scope, subject_part, body


def validate_subject_length(subject: str) -> ValidationResult:
    """Valida la longitud del subject del commit.

    Args:
        subject: Subject del commit

    Returns:
        ValidationResult con el resultado
    """
    subject_len = len(subject.strip())

    if subject_len < MIN_SUBJECT_LENGTH:
        return ValidationResult(
            is_valid=False,
            exit_code=ExitCode.SUBJECT_TOO_SHORT.value,
            error_message=f"Subject too short ({subject_len} chars). Minimum: {MIN_SUBJECT_LENGTH} chars.\n"
            f"Tip: Describe what and why, not how.",
        )

    if subject_len > MAX_SUBJECT_LENGTH:
        return ValidationResult(
            is_valid=False,
            exit_code=ExitCode.SUBJECT_TOO_LONG.value,
            error_message=f"Subject too long ({subject_len} chars). Maximum: {MAX_SUBJECT_LENGTH} chars.\n"
            f"Consider: Split into subject + body, or abbreviate.",
        )

    return ValidationResult(is_valid=True, exit_code=ExitCode.SUCCESS.value)


def validate_body_lines(body: str) -> ValidationResult:
    """Valida las líneas del body del commit.

    Args:
        body: Body del commit (puede estar vacío)

    Returns:
        ValidationResult con el resultado
    """
    if not body:
        return ValidationResult(is_valid=True, exit_code=ExitCode.SUCCESS.value)

    lines = body.split("\n")
    for i, line in enumerate(lines, 1):
        line_len = len(line.rstrip())

        if line_len > MAX_BODY_LINE_LENGTH:
            return ValidationResult(
                is_valid=False,
                exit_code=ExitCode.BODY_LINE_TOO_LONG.value,
                error_message=f"Body line {i} too long ({line_len} chars). Maximum: {MAX_BODY_LINE_LENGTH} chars.\n"
                f"Line: {line[:60]}...",
            )

    return ValidationResult(is_valid=True, exit_code=ExitCode.SUCCESS.value)


def check_forbidden_patterns(message: str) -> ValidationResult:
    """Verifica patrones prohibidos en el mensaje.

    Args:
        message: Mensaje completo del commit

    Returns:
        ValidationResult con el resultado
    """
    message_lower = message.lower()

    for pattern in FORBIDDEN_PATTERNS:
        if re.search(pattern, message_lower):
            return ValidationResult(
                is_valid=False,
                exit_code=ExitCode.FORBIDDEN_PATTERN.value,
                error_message=f"Commit message contains forbidden pattern: '{pattern}'\n"
                f"Please use a descriptive commit message.",
            )

    return ValidationResult(is_valid=True, exit_code=ExitCode.SUCCESS.value)


def validate_commit_format(message: str) -> ValidationResult:
    """Valida el formato del mensaje de commit.

    Args:
        message: Mensaje completo del commit

    Returns:
        ValidationResult con el resultado
    """
    # Verificar que el mensaje no esté vacío
    if not message or not message.strip():
        return ValidationResult(
            is_valid=False,
            exit_code=ExitCode.EMPTY_COMMIT.value,
            error_message="Commit message is empty.",
        )

    # Parsear el mensaje
    commit_type, scope, subject, body = parse_commit_message(message)

    if commit_type is None:
        return ValidationResult(
            is_valid=False,
            exit_code=ExitCode.INVALID_FORMAT.value,
            error_message="Invalid commit format.\n"
            "Expected: type(scope): subject or type: subject\n"
            f"Valid types: {', '.join(sorted(VALID_TYPES))}\n"
            "Examples:\n"
            "  feat(dashboard): add dark mode toggle\n"
            "  fix: correct timezone handling\n"
            "  docs(api): update authentication guide",
        )

    # Validar formato del subject (minúscula, sin punto al final excepto para breaking)
    if subject and not re.match(r"^[a-z0-9]", subject):
        return ValidationResult(
            is_valid=False,
            exit_code=ExitCode.INVALID_FORMAT.value,
            error_message="Subject must start with a lowercase letter.\n"
            f"Got: '{subject[:50]}...'",
        )

    # Validar longitud del subject
    subject_result = validate_subject_length(subject or "")
    if not subject_result.is_valid:
        return subject_result

    # Validar líneas del body
    body_result = validate_body_lines(body or "")
    if not body_result.is_valid:
        return body_result

    # Verificar patrones prohibidos
    forbidden_result = check_forbidden_patterns(message)
    if not forbidden_result.is_valid:
        return forbidden_result

    return ValidationResult(is_valid=True, exit_code=ExitCode.SUCCESS.value)


def get_commit_message(commit_file: str) -> Optional[str]:
    """Lee el mensaje de commit desde el archivo.

    Args:
        commit_file: Ruta al archivo con el mensaje de commit

    Returns:
        Mensaje del commit o None si hay error
    """
    try:
        with open(commit_file, encoding="utf-8") as f:
            return f.read()
    except OSError as e:
        print(f"Error reading commit file: {e}", file=sys.stderr)
        return None


def print_error(message: str) -> None:
    """Imprime un mensaje de error formateado.

    Args:
        message: Mensaje de error
    """
    print("\n" + "═" * 76, file=sys.stderr)
    print("  ❌ COMMIT MESSAGE QUALITY GATE", file=sys.stderr)
    print("═" * 76, file=sys.stderr)
    print(f"\n{message}", file=sys.stderr)
    print("\n" + "─" * 76, file=sys.stderr)
    print("💡 Tip: Use git commit --amend to fix your message", file=sys.stderr)
    print("═" * 76 + "\n", file=sys.stderr)


def print_success() -> None:
    """Imprime un mensaje de éxito."""
    print("✅ Commit message validation passed")


def main() -> int:
    """Función principal del hook.

    Returns:
        Código de salida (0 = éxito, != 0 = fallo)
    """
    # Obtener archivo de mensaje de commit
    if len(sys.argv) > 1:
        commit_file = sys.argv[1]
    else:
        # Usar el archivo pasado por git (para hooks)
        commit_file = os.environ.get("GIT_COMMIT_MSG_FILE", ".git/COMMIT_EDITMSG")

    # Leer mensaje de commit
    message = get_commit_message(commit_file)
    if message is None:
        return ExitCode.INVALID_FORMAT.value

    # Validar formato
    result = validate_commit_format(message)

    if not result.is_valid:
        print_error(result.error_message or "Unknown validation error")
        return result.exit_code

    # Advertencias (opcional)
    if result.warning_message:
        print(f"⚠️  {result.warning_message}", file=sys.stderr)

    # Modo verboso para debugging
    if os.environ.get("COMMIT_QC_VERBOSE"):
        print_success()

    return ExitCode.SUCCESS.value


if __name__ == "__main__":
    sys.exit(main())

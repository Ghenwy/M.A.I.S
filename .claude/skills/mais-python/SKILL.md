---
name: mais-python
description: "Python code style, type hints, formatting with ruff/mypy, naming conventions, documentation standards, and performance patterns. Use when writing Python code, configuring linters, reviewing style, or establishing project standards with MAIS+ quality."
---

# MAIS+ Python v2.0

> Code style, type hints, formatting, and performance patterns.
> **IA-first, Claude Code native, minimal friction, MAIS+ quality.**

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain`: `backend` for APIs, `script` for utilities, `data` for analysis.
2. Apply MAIS+ Python standards: Python 3.10+, ruff all-in-one, mypy strict.
3. Use MAIS+ docstring format: Google style with Examples section.
4. Performance target: No blocking I/O in hot paths, generators for large data.
5. Apply MAIS+ naming: snake_case for functions/vars, PascalCase for classes.

---

## IA-First Contract

**Inputs**: 
- Task description
- Python version (default: 3.12)
- Project type (API, script, data)

**Constraints**: 
- Use ruff all-in-one (replaces flake8, isort, black)
- Enable strict mypy
- Target Python 3.10+ minimum
- No `type: ignore` without justification

**Outputs**: 
- Type-annotated code
- Configured linting/formatting
- Documentation where needed

**Quality Gates**: 
- Type hints on public functions
- Docstrings on complex functions
- All ruff checks pass
- mypy strict mode passes

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `PY-NO-TYPEHINT` | Missing type annotation | Add type hints |
| `PY-LINT-FAIL` | ruff check failed | Fix linting issues |
| `PY-DOC-MISSING` | Complex function without docstring | Add Google-style docstring |
| `PY-TYPE-IGNORE` | type: ignore used | Justify or fix types |
| `PY-MUTABLE-DEFAULT` | Mutable default argument | Use None + check |

---

## 1. Tooling - Quick Start (MAIS+ Standard)

```bash
pip install ruff mypy

# pyproject.toml - MAIS+ Configuration
[tool.ruff]
line-length = 120
target-version = "py312"

[tool.ruff.lint]
select = ["E", "W", "F", "I", "B", "C4", "UP", "SIM", "RUF"]
ignore = ["E501"]

[tool.ruff.format]
quote-style = "double"
indent-style = "space"

[tool.mypy]
strict = true
warn_return_any = true
warn_unused_ignores = true
```

**MAIS+ Single Tool**: `ruff` replaces flake8, isort, black, pyupgrade.

---

## 2. ruff Commands

```bash
ruff check .           # Lint
ruff check --fix .     # Auto-fix
ruff format .          # Format
ruff check --diff .    # Preview changes
```

---

## 3. Type Hints - Modern Python 3.10+ (MAIS+)

```python
from typing import Optional, List, Dict, Callable, Any, TypeVar, Generic
from collections.abc import Sequence, Mapping

# Basic (MAIS+ style)
def greet(name: str) -> str:
    """Return greeting message."""
    return f"Hello, {name}"

def find_user(user_id: int) -> Optional[User]:
    """Find user by ID, return None if not found."""
    return db.get_user(user_id)

# Generic (MAIS+ pattern)
T = TypeVar("T")

class Repository(Generic[T]):
    def get(self, id: int) -> Optional[T]:
        """Get entity by ID."""
        ...

# Modern union syntax (Python 3.10+)
def process(value: str | int) -> str:
    """Process string or int value."""
    return str(value)

# Callable types
def apply(fn: Callable[[int], str], value: int) -> str:
    """Apply function to value."""
    return fn(value)
```

---

## 4. Naming Conventions (PEP 8 + MAIS+)

```python
# Files: user_repository.py (snake_case)
# Classes: PascalCase
class UserRepository:
class HTTPClientFactory:

# Functions: snake_case
def get_user_by_email():
def max_retry_attempts:

# Constants: SCREAMING_SNAKE_CASE (MAIS+ color coding)
MAX_RETRY_ATTEMPTS = 3
API_BASE_URL = "https://api.example.com"

# MAIS+ status colors
STATUS_OK = "mais-green"
STATUS_WARNING = "mais-lime"
STATUS_ERROR = "mais-navy"
```

---

## 5. Import Organization (MAIS+ Standard)

```python
# 1. Standard library
import os
from collections.abc import Callable
from typing import Optional

# 2. Third-party
import httpx
from pydantic import BaseModel

# 3. Local (absolute preferred - MAIS+ rule)
from myproject.models import User
from myproject.services import AuthService
```

---

## 6. Documentation - Google Style (MAIS+)

```python
def process_batch(
    items: list[Item], 
    max_workers: int = 4,
    timeout: float = 30.0
) -> BatchResult:
    """Process items concurrently using worker pool.

    MAIS+ standard batch processing with configurable parallelism.

    Args:
        items: List of items to process. Must not be empty.
        max_workers: Maximum concurrent workers. Defaults to 4.
        timeout: Maximum seconds per item. Defaults to 30.0.

    Returns:
        BatchResult with succeeded and failed item lists.

    Raises:
        ValueError: If items is empty.
        TimeoutError: If processing exceeds total timeout.

    Example:
        >>> items = [Item(id=1), Item(id=2)]
        >>> result = process_batch(items, max_workers=2)
        >>> print(f"Processed {len(result.succeeded)} items")
        Processed 2 items
    """
    ...
```

---

## 7. Performance Patterns (MAIS+)

```python
# List comprehensions over loops (MAIS+ preferred)
items = [x * 2 for x in range(1000)]     # Good
# vs
items = []
for x in range(1000):
    items.append(x * 2)                   # Bad

# Generators for memory (MAIS+ for large data)
def process_large():
    """Process large file with constant memory."""
    with open('large.txt') as f:
        for line in f:
            yield line.strip()

# Dict lookups O(1) (MAIS+ pattern)
lookup = {i: i**2 for i in range(1000)}
if 999 in lookup:                          # Fast O(1)
    value = lookup[999]

# String join (MAIS+ pattern)
result = "".join(parts)                    # Good
# vs
result = ""
for part in parts:
    result += part                         # Bad (O(n²))

# Caching (MAIS+ for expensive computations)
from functools import lru_cache

@lru_cache(maxsize=128)
def expensive_computation(n: int) -> int:
    """Cached computation for repeated calls."""
    return sum(i ** 2 for i in range(n))
```

---

## 8. Async Patterns (MAIS+)

```python
import asyncio
from typing import Any, Coroutine

async def fetch_multiple(urls: list[str]) -> list[Any]:
    """Fetch multiple URLs concurrently (MAIS+ pattern)."""
    tasks = [asyncio.create_task(fetch(url)) for url in urls]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return results

# Semaphore for limiting concurrency (MAIS+ rate limiting)
async def process_with_limit(
    items: list[Any], 
    limit: int = 10
) -> list[Any]:
    """Process items with concurrency limit."""
    semaphore = asyncio.Semaphore(limit)
    
    async def process(item: Any) -> Any:
        async with semaphore:
            return await heavy_operation(item)
    
    return await asyncio.gather(*[process(item) for item in items])

# Context manager for async resources (MAIS+ pattern)
from contextlib import asynccontextmanager

@asynccontextmanager
async def async_database_transaction():
    """Async database transaction context."""
    conn = await get_connection()
    try:
        yield conn
        await conn.commit()
    finally:
        await conn.close()
```

---

## 9. Context Managers (MAIS+)

```python
from contextlib import contextmanager

@contextmanager
def database_transaction():
    """Database transaction context manager (MAIS+ pattern)."""
    conn = get_connection()
    try:
        conn.begin()
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

# Usage
with database_transaction() as conn:
    conn.execute("INSERT INTO users VALUES (?)")
```

---

## 10. Error Handling (MAIS+)

```python
from typing import Never

class MAISError(Exception):
    """Base error for MAIS+ applications."""
    def __init__(self, code: str, message: str):
        self.code = code
        self.message = message
        super().__init__(f"[{code}] {message}")

class UserNotFoundError(MAISError):
    """User not found in database."""
    def __init__(self, user_id: int):
        super().__init__("USER_NOT_FOUND", f"User {user_id} not found")

class ValidationError(MAISError):
    """Input validation failed."""
    def __init__(self, field: str, reason: str):
        super().__init__("VALIDATION_ERROR", f"{field}: {reason}")

def get_user(user_id: int) -> User:
    """Get user or raise UserNotFoundError."""
    user = db.get_user(user_id)
    if user is None:
        raise UserNotFoundError(user_id)
    return user
```

---

## 11. Anti-Patterns (MAIS+ Prohibited)

| Pattern | Why | Alternative | MAIS+ Severity |
|---------|------|-------------|----------------|
| `from . import x` | Brittle | Absolute imports | HIGH |
| `global VAR` | Slower, unclear | Local variables, classes | HIGH |
| `result += str` | O(n²) | `''.join()` | HIGH |
| `[x for x in ...]` (not needed) | Wastes memory | Generators | MEDIUM |
| `type: ignore` | Defeats checking | Fix types | HIGH |
| `import *` | Unclear deps | Explicit imports | CRITICAL |
| Bare `except:` | Catches all | `except Exception` | CRITICAL |
| Mutable defaults | State leak | Use `None` + check | CRITICAL |
| `len(list) > 0` | Unidiomatic | `if list:` | LOW |

---

## 12. Quick Reference (MAIS+)

```python
# Type hints (modern syntax)
from typing import Optional, List, Dict, Callable, Any

def fn(
    required: str,
    optional: int = 0,
    *args: Any,
    **kwargs: Any,
) -> Optional[Dict[str, Any]]:
    ...

# Async (MAIS+ pattern)
import asyncio

await asyncio.gather(task1(), task2())
await asyncio.sleep(1)

# Performance (MAIS+ caching)
from functools import lru_cache

@lru_cache(maxsize=128)
def cached_func(n: int) -> int:
    ...
```

---

## 13. Decision Checklist

- [ ] Python version 3.10+ specified?
- [ ] ruff configured (line-length, target-version)?
- [ ] mypy strict mode enabled?
- [ ] Type hints on public functions?
- [ ] Docstrings on complex functions (Google style)?
- [ ] Imports: stdlib → third-party → local?
- [ ] Naming follows PEP 8 + MAIS+?
- [ ] Error handling with custom exceptions?
- [ ] No blocking I/O in hot paths?

---

## 14. Quality Rules (MAIS+)

1. **RUFF-FIRST**: Single tool for lint, format, import sorting
2. **TYPE-HINTED**: All public functions annotated
3. **DOCUMENTED**: Google-style docstrings on complex code
4. **NAMED-PEP8**: snake_case vars, PascalCase classes
5. **ABSOLUTE-IMPORTS**: Prefer absolute over relative
6. **PERFORMANCE-AWARE**: Comprehensions, generators, dicts
7. **ASYNC-NATIVE**: Use `asyncio` for I/O-bound tasks
8. **CONTEXT-MANAGERS**: Use for resource cleanup
9. **NO-TYPE-IGNORE**: Fix types, don't silence
10. **EXCEPTION-CLASSES**: Custom errors with codes

---

## MAIS+ Integration

```python
# MAIS+Executor - F3 (qa_global)
if python_project:
    result = run_skill("mais-python", target=codebase)
    if result.type_errors:
        flags.append("PY-TYPE-ERRORS")
    if result.lint_errors:
        flags.append("PY-LINT-FAIL")
```

---

*mais-python v2.0 | MAIS+ Framework | Python Code Style + Performance*

# MAIS+ Python - Complete References

Extended documentation, profiling patterns, optimization techniques, and best practices for mais-python skill.

---

## Table of Contents

```
┌─ Code Style ───────────────────────────────────┐
│  ruff Config │ Type Hints │ Docstrings    │
│  Naming │ Imports │ File Structure          │
└──────────────────────────────────────────────────┘

┌─ Performance Patterns ──────────────────────┐
│  List Comprehensions │ Generators │ Caching  │
│  NumPy │ Async │ Database │ Memory       │
└──────────────────────────────────────────────────┘

┌─ Profiling Tools ────────────────────────────┐
│  cProfile │ line_profiler │ memory_profiler │
│  py-spy │ py-spy-flame │ benchmarking     │
└──────────────────────────────────────────────────┘

┌─ Advanced Topics ─────────────────────────────┐
│  Cython │ Numba │ Multiprocessing │ Debugging │
└──────────────────────────────────────────────────┘
```

---

## Code Style - Complete ruff Configuration

### Full pyproject.toml

```toml
[project]
name = "myproject"
version = "1.0.0"
requires-python = ">=3.10"
dependencies = [
    "httpx>=0.25.0",
    "pydantic>=2.0.0",
]

[tool.ruff]
# Same as Black
line-length = 120
indent-width = 4

# Target Python 3.10+
target-version = "py312"

[tool.ruff.lint]
# Enable rules by code
select = [
    "E",      # pycodestyle errors
    "W",      # pycodestyle warnings
    "F",      # pyflakes
    "I",      # isort
    "B",      # flake8-bugbear
    "C4",    # flake8-comprehensions
    "UP",     # pyupgrade
    "SIM",    # flake8-simplify
]
ignore = [
    "E501",  # Line length (formatter handles)
]

# Exclude specific directories
exclude = [
    "build/",
    "dist/",
    "venv/",
    ".eggs/",
]

# Per-file ignores
[tool.ruff.lint.per-file-ignores]
"__init__.py" = ["F401"]  # Unused import in init files

[tool.ruff.format]
# Formatting style
quote-style = "double"
indent-style = "space"
skip-magic-trailing-comma = false

# Preview mode (optional)
preview = true

[tool.mypy]
python_version = "3.10"
strict = true
warn_return_any = true
warn_unused_ignores = true
disallow_untyped_defs = true
disallow_incomplete_defs = true

[[tool.mypy.overrides]]
module = "tests.*"
disallow_untyped_defs = false
```

---

## Type Hints - Complete Guide

### Common Type Annotations

```python
from typing import (
    Optional,           # T | None
    Union,             # T1 | T2 | ...
    List,              # list[T]
    Dict,              # dict[K, V]
    Set,               # set[T]
    Tuple,             # tuple[T1, T2, ...]
    Callable,          # [[Args], Return]
    Any,               # Any type
    TypeVar,           # Generic type variable
    Generic,           # Generic class
    Literal,           # Literal values
    Protocol,          # Structural typing
    Final,             # Final (3.8+)
    Never,             # Never type
)
```

### Type Hints Examples

```python
# Function with multiple types
from typing import Union, Optional

def process_value(value: Union[str, int, None]) -> str:
    """Process value that can be str, int, or None."""
    if isinstance(value, str):
        return value
    elif isinstance(value, int):
        return str(value)
    else:
        return "null"

# Generic class
from typing import TypeVar, Generic

T = TypeVar("T")

class Box(Generic[T]):
    """A generic container for a single value."""
    def __init__(self, value: T) -> None:
        self.value = value
    
    def get(self) -> T:
        return self.value

# Usage
int_box = Box(42)
str_box = Box("hello")

# Callable
from typing import Callable

def apply(fn: Callable[[int], int], value: int) -> int:
    return fn(value)

# Protocol (structural typing)
from typing import Protocol

class Renderable(Protocol):
    def render(self) -> str: ...

class Button:
    def __init__(self, renderable: Renderable) -> None:
        self.renderable = renderable
    
    def render(self) -> str:
        return self.renderable.render()
```

### Type Aliases

```python
from typing import Dict, List, Optional, Union

# Define reusable types
UserId = int
UserData = Dict[str, Union[str, int, None]]
UserList = List[UserData]

# Function signature with aliases
def get_user(user_id: UserId) -> Optional[UserData]:
    ...

def get_all_users() -> UserList:
    ...
```

---

## Performance Patterns - Complete Guide

### List Comprehensions vs Loops

```python
import timeit

# SLOW: Traditional loop
def slow_squares(n: int) -> list[int]:
    result = []
    for i in range(n):
        result.append(i ** 2)
    return result

# FAST: List comprehension
def fast_squares(n: int) -> list[int]:
    return [i ** 2 for i in range(n)]

# EVEN FASTER: map with lambda
def faster_squares(n: int) -> list[int]:
    return list(map(lambda x: x ** 2, range(n)))

# Benchmark
n = 100000
slow_time = timeit.timeit(lambda: slow_squares(n), number=100)
fast_time = timeit.timeit(lambda: fast_squares(n), number=100)

print(f"Loop: {slow_time:.4f}s")
print(f"Comprehension: {fast_time:.4f}s")
print(f"Speedup: {slow_time/fast_time:.2f}x")
```

### Generator Expressions for Memory

```python
import sys

# MEMORY-INTENSIVE: List
def create_list(n: int) -> list[int]:
    """Create list - loads all into memory."""
    return [i for i in range(n)]

# MEMORY-EFFICIENT: Generator
def create_generator(n: int):
    """Yield values one at a time."""
    for i in range(n):
        yield i

# Memory comparison
import sys

big_list = create_list(1000000)
big_gen = create_generator(1000000)

print(f"List size: {sys.getsizeof(big_list)} bytes")
print(f"Generator size: {sys.getsizeof(big_gen)} bytes")

# Usage: iterate without loading all
total = sum(big_gen)  # Generator uses constant memory
```

### String Concatenation

```python
import timeit

# SLOW: += in loop
def slow_concat(items: list[str]) -> str:
    result = ""
    for item in items:
        result += str(item)
    return result

# FAST: str.join()
def fast_concat(items: list[str]) -> str:
    return "".join(str(item) for item in items)

# Benchmark
items = [str(i) for i in range(10000)]

slow = timeit.timeit(lambda: slow_concat(items), number=100)
fast = timeit.timeit(lambda: fast_concat(items), number=100)

print(f"Slow: {slow:.4f}s, Fast: {fast:.4f}s")
```

### Dictionary Lookups

```python
import timeit

# SLOW: Linear search in list
def list_search(items: list[int], target: int) -> bool:
    return target in items

# FAST: O(1) dict lookup
def dict_search(lookup: dict[int, str], target: int) -> bool:
    return target in lookup

# Build lookup dict once
lookup = {i: f"item_{i}" for i in range(10000)}

# Benchmark
target = 9999

list_time = timeit.timeit(lambda: list_search(range(10000), target), number=1000)
dict_time = timeit.timeit(lambda: dict_search(lookup, target), number=1000)

print(f"List: {list_time:.4f}s, Dict: {dict_time:.4f}s")
```

### Caching with functools.lru_cache

```python
from functools import lru_cache
import timeit

# WITHOUT CACHE: Exponential recursion
def fib_slow(n: int) -> int:
    if n < 2:
        return n
    return fib_slow(n - 1) + fib_slow(n - 2)

# WITH CACHE: Linear after first call
@lru_cache(maxsize=None)
def fib_fast(n: int) -> int:
    if n < 2:
        return n
    return fib_fast(n - 1) + fib_fast(n - 2)

# Benchmark
n = 35

slow = timeit.timeit(lambda: fib_slow(n), number=10)
fast = timeit.timeit(lambda: fib_fast(n), number=1000)

print(f"Uncached: {slow:.4f}s")
print(f"Cached (1000x): {fast:.4f}s")
```

### NumPy for Numerical Operations

```python
import timeit
import numpy as np

def python_sum(n: int) -> int:
    """Sum using pure Python."""
    return sum(range(n))

def numpy_sum(n: int) -> int:
    """Sum using NumPy vectorization."""
    return np.arange(n).sum()

n = 1000000

py_time = timeit.timeit(lambda: python_sum(n), number=100)
np_time = timeit.timeit(lambda: numpy_sum(n), number=100)

print(f"Python: {py_time:.4f}s")
print(f"NumPy: {np_time:.4f}s")
print(f"Speedup: {py_time/np_time:.2f}x")
```

### Async I/O with asyncio

```python
import asyncio
import time
import aiohttp
import requests

urls = [
    "https://httpbin.org/delay/1",
    "https://httpbin.org/delay/1",
    "https://httpbin.org/delay/1",
    "https://httpbin.org/delay/1",
]

def synchronous_requests() -> float:
    """Synchronous HTTP requests."""
    start = time.time()
    results = []
    for url in urls:
        response = requests.get(url)
        results.append(response.status_code)
    elapsed = time.time() - start
    return elapsed

async def fetch(session: aiohttp.ClientSession, url: str) -> int:
    """Async HTTP request."""
    async with session.get(url) as response:
        return response.status

async def asynchronous_requests() -> float:
    """Asynchronous HTTP requests."""
    start = time.time()
    async with aiohttp.ClientSession() as session:
        tasks = [fetch(session, url) for url in urls]
        results = await asyncio.gather(*tasks)
    elapsed = time.time() - start
    return elapsed

sync_time, _ = synchronous_requests()
async_time, _ = asyncio.run(asynchronous_requests())

print(f"Synchronous: {sync_time:.2f}s")
print(f"Asynchronous: {async_time:.2f}s")
print(f"Speedup: {sync_time/async_time:.2f}x")
```

### Multiprocessing for CPU-Bound Tasks

```python
import multiprocessing as mp
import time

def cpu_intensive_task(n: int) -> int:
    """CPU-intensive calculation."""
    return sum(i ** 2 for i in range(n))

def sequential_processing(tasks: list[int]) -> tuple[float, list[int]]:
    """Process tasks sequentially."""
    start = time.time()
    results = [cpu_intensive_task(task) for task in tasks]
    elapsed = time.time() - start
    return elapsed, results

def parallel_processing(tasks: list[int]) -> tuple[float, list[int]]:
    """Process tasks in parallel."""
    start = time.time()
    with mp.Pool(processes=4) as pool:
        results = pool.map(cpu_intensive_task, tasks)
    elapsed = time.time() - start
    return elapsed, results

if __name__ == "__main__":
    tasks = [100000] * 4

    seq_time, seq_results = sequential_processing(tasks)
    par_time, par_results = parallel_processing(tasks)

    print(f"Sequential: {seq_time:.2f}s")
    print(f"Parallel: {par_time:.2f}s")
    print(f"Speedup: {seq_time/par_time:.2f}x")
```

### Database Batching

```python
import sqlite3
import time

def slow_inserts(conn: sqlite3.Connection, count: int) -> float:
    """Insert records one at a time."""
    start = time.time()
    cursor = conn.cursor()
    for i in range(count):
        cursor.execute("INSERT INTO users (name) VALUES (?)", (f"User {i}",))
        conn.commit()
    return time.time() - start

def fast_inserts(conn: sqlite3.Connection, count: int) -> float:
    """Batch insert with single commit."""
    start = time.time()
    cursor = conn.cursor()
    data = [(f"User {i}",) for i in range(count)]
    cursor.executemany("INSERT INTO users (name) VALUES (?)", data)
    conn.commit()
    return time.time() - start

# Benchmark
conn = sqlite3.connect(":memory:")
conn.execute("CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT)")

slow_time = slow_inserts(conn, 1000)
fast_time = fast_inserts(conn, 1000)

print(f"Individual: {slow_time:.4f}s")
print(f"Batch: {fast_time:.4f}s")
print(f"Speedup: {slow_time/fast_time:.2f}x")
```

---

## Profiling Tools - Complete Guide

### cProfile - CPU Profiling

```python
import cProfile
import pstats
from pstats import SortKey

def work() -> None:
    """Function to profile."""
    total = 0
    for i in range(100000):
        total += i
    return total

def main() -> None:
    """Main function to profile."""
    result1 = work()
    result2 = work()
    return result1, result2

if __name__ == "__main__":
    profiler = cProfile.Profile()
    profiler.enable()

    main()

    profiler.disable()

    stats = pstats.Stats(profiler)
    stats.strip_dirs()
    stats.sort_stats(SortKey.CUMULATIVE)

    # Print top 10 functions
    stats.print_stats(10)

    # Save to file
    stats.dump_stats("profile_output.prof")
```

### line_profiler - Line-by-Line Profiling

```python
from line_profiler import LineProfiler

lp = LineProfiler()

def process_data(data: list[int]) -> list[int]:
    """Process data with line profiling."""
    result = []
    for item in data:
        processed = item * 2
        result.append(processed)
    return result

if __name__ == "__main__":
    lp_wrapper = lp(process_data)
    lp_wrapper(list(range(100000)))
    lp.print_stats()
```

### memory_profiler - Memory Profiling

```python
from memory_profiler import profile

@profile
def memory_intensive_function() -> None:
    """Function that uses lots of memory."""
    big_list = [i for i in range(1000000)]
    big_dict = {i: i ** 2 for i in range(1000000)}
    result = sum(big_list)
    return result

if __name__ == "__main__":
    memory_intensive_function()
```

### py-spy - Production Profiling

```bash
# Install py-spy
pip install py-spy

# Profile running Python process by PID
py-spy top --pid 12345

# Generate flame graph
py-spy record -o profile.svg --pid 12345

# Profile a script
py-spy record -o profile.svg -- python script.py

# Dump current call stack
py-spy dump --pid 12345

# Live monitoring
py-spy top --pid 12345 --interval 0.1
```

---

## Advanced Performance

### Cython for Performance-Critical Code

```python
# mymodule.pyx
def cython_function(int n) -> int:
    """Cython compiled function."""
    cdef int i
    cdef int total = 0
    for i in range(n):
        total += i
    return total

# setup.py for compilation
from setuptools import setup, Extension
from Cython.Build import cythonize

setup(
    ext_modules=[Extension("mymodule", ["mymodule.pyx"])],
)
```

### Using __slots__ for Memory

```python
import sys

class RegularClass:
    """Regular class with __dict__."""
    def __init__(self, x: int, y: int, z: int) -> None:
        self.x = x
        self.y = y
        self.z = z

class OptimizedClass:
    """Class with __slots__ for memory efficiency."""
    __slots__ = ['x', 'y', 'z']

    def __init__(self, x: int, y: int, z: int) -> None:
        self.x = x
        self.y = y
        self.z = z

# Memory comparison
regular = RegularClass(1, 2, 3)
optimized = OptimizedClass(1, 2, 3)

print(f"Regular: {sys.getsizeof(regular)} bytes")
print(f"Optimized: {sys.getsizeof(optimized)} bytes")
```

---

## Async Patterns - Complete Guide

### asyncio Patterns

```python
import asyncio
from typing import Coroutine, Any

async def fetch_multiple(urls: list[str]) -> list[Any]:
    """Fetch multiple URLs concurrently."""
    # Create tasks
    tasks = [asyncio.create_task(fetch(url)) for url in urls]
    
    # Gather with exception handling
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return results

# Semaphore for limiting concurrency
async def process_with_limit(items: list[Any], limit: int = 10) -> None:
    semaphore = asyncio.Semaphore(limit)
    
    async def process(item: Any) -> Any:
        async with semaphore:
            return await heavy_operation(item)
    
    await asyncio.gather(*[process(item) for item in items])
```

### Async Context Managers

```python
from contextlib import asynccontextmanager

@asynccontextmanager
async def async_transaction():
    """Async context manager for database transactions."""
    conn = await get_connection()
    try:
        await conn.begin()
        yield conn
    finally:
        await conn.commit()
        await conn.close()

# Usage
async with async_transaction() as db:
    await db.execute("INSERT INTO users ...")
```

---

## Database Optimization

### Query Patterns

```python
# Use indexes for frequently queried columns
"""
-- Slow: No index
SELECT * FROM users WHERE email = 'user@example.com';

-- Fast: With index
CREATE INDEX idx_users_email ON users(email);
SELECT * FROM users WHERE email = 'user@example.com';
"""

# Use EXPLAIN QUERY PLAN
import sqlite3

conn = sqlite3.connect("example.db")
cursor = conn.cursor()

cursor.execute("EXPLAIN QUERY PLAN SELECT * FROM users WHERE email = ?", ("test@example.com",))
print(cursor.fetchall())

# SELECT only needed columns
# Slow: SELECT *
# Fast: SELECT id, name
```

### Connection Pooling

```python
import asyncio
from typing import AsyncIterator

class ConnectionPool:
    """Simple connection pool for async operations."""
    
    def __init__(self, max_size: int = 10) -> None:
        self.pool: asyncio.Queue = asyncio.Queue(maxsize)
        self.size = 0
    
    async def acquire(self) -> Any:
        """Get a connection from the pool."""
        if self.size < 10:
            conn = await create_connection()
            await self.pool.put(conn)
            self.size += 1
            return conn
        return await self.pool.get()
    
    async def release(self, conn: Any) -> None:
        """Return a connection to the pool."""
        await self.pool.put(conn)
```

---

## Memory Optimization

### Detecting Memory Leaks

```python
import tracemalloc
import gc

def track_memory_usage() -> None:
    """Track memory allocations."""
    tracemalloc.start()

    snapshot1 = tracemalloc.take_snapshot()

    # Run code that may leak
    potentially_leaking_code()

    snapshot2 = tracemalloc.take_snapshot()

    top_stats = snapshot2.compare_to(snapshot1, 'lineno')

    print("Top 10 memory allocations:")
    for stat in top_stats[:10]:
        print(stat)

    tracemalloc.stop()

def potentially_leaking_code() -> None:
    """Example function that leaks memory."""
    leaked = []
    for i in range(10000):
        leaked.append([i] * 100)
```

### Weak References for Caches

```python
import weakref
from typing import Any, Dict

class CachedResource:
    """Resource managed with weak references."""
    def __init__(self, data: Any) -> None:
        self.data = data

# Regular cache prevents garbage collection
regular_cache: Dict[str, CachedResource] = {}

def get_resource_regular(key: str) -> CachedResource:
    """Get from regular cache."""
    if key not in regular_cache:
        regular_cache[key] = CachedResource(f"Data for {key}")
    return regular_cache[key]

# Weak reference cache allows garbage collection
import weakref
weak_cache: weakref.WeakValueDictionary = {}

def get_resource_weak(key: str) -> Any:
    """Get from weak cache - may be None if GC'd."""
    return weak_cache.get(key)
```

---

## Benchmarking Tools

### pytest-benchmark

```python
# Install: pip install pytest-benchmark

def test_list_comprehension(benchmark):
    """Benchmark list comprehension."""
    result = benchmark(lambda: [i ** 2 for i in range(10000)])
    assert len(result) == 10000

def test_map_function(benchmark):
    """Benchmark map function."""
    result = benchmark(lambda: list(map(lambda x: x ** 2, range(10000))))
    assert len(result) == 10000

# Run with: pytest test_performance.py --benchmark-compare
```

### Custom Benchmark Decorator

```python
import time
from functools import wraps

def benchmark(func: callable) -> callable:
    """Decorator to benchmark function execution."""
    @wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed = time.perf_counter() - start
        print(f"{func.__name__} took {elapsed:.6f} seconds")
        return result
    return wrapper

@benchmark
def slow_function() -> int:
    """Function to benchmark."""
    import time
    time.sleep(0.5)
    return sum(range(100000))

result = slow_function()
```

---

## Best Practices Summary

1. **Profile before optimizing** - Measure to find real bottlenecks
2. **Focus on hot paths** - Optimize code that runs most frequently
3. **Use appropriate data structures** - Dict for lookups, set for membership
4. **Avoid premature optimization** - Clarity first, then optimize
5. **Use built-in functions** - They're implemented in C
6. **Cache expensive computations** - Use lru_cache
7. **Batch I/O operations** - Reduce system calls
8. **Use generators** - For large datasets
9. **Consider NumPy** - For numerical operations
10. **Profile production code** - Use py-spy for live systems

---

## Common Pitfalls

- Optimizing without profiling
- Using global variables unnecessarily
- Not using appropriate data structures
- Creating unnecessary copies of data
- Not using connection pooling for databases
- Ignoring algorithmic complexity
- Over-optimizing rare code paths
- Not considering memory usage
- Minimizing function call overhead in hot loops
- Not checking for memory leaks

---

## Resources

- **cProfile**: Built-in CPU profiler
- **memory_profiler**: Memory usage profiling
- **line_profiler**: Line-by-line profiling
- **py-spy**: Sampling profiler for production
- **NumPy**: High-performance numerical computing
- **Cython**: Compile Python to C
- **PyPy**: Alternative Python interpreter with JIT

---

*mais-python REFERENCES v1.0 | Complete Python Documentation*
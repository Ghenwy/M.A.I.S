# Stack Commands Reference

Compact lookup table for build/test commands per stack.

| Stack | Install | Build | Test | Run |
|-------|---------|-------|------|-----|
| npm | `npm install` | `npm run build` | `npm test` | `npm start` |
| pip | `pip install -r requirements.txt` | `python -m build` | `pytest` | `python main.py` |
| cargo | `cargo build` | `cargo build --release` | `cargo test` | `cargo run` |
| go | `go mod download` | `go build` | `go test ./...` | `go run .` |
| maven | `mvn install` | `mvn package` | `mvn test` | `java -jar target/*.jar` |
| gradle | `./gradlew build` | `./gradlew build` | `./gradlew test` | `./gradlew run` |
| make | `make deps` | `make` | `make test` | `make run` |

## Detection Priority

1. Check for `package.json` → npm
2. Check for `requirements.txt` → pip
3. Check for `Cargo.toml` → cargo
4. Check for `go.mod` → go
5. Check for `pom.xml` → maven
6. Check for `build.gradle` → gradle
7. Check for `Makefile` → make

## Usage

```markdown
> See `.claude/core/templates/shared/stack-commands.md` for stack-specific commands
```

---

*MAIS+ Framework - Shared Template*

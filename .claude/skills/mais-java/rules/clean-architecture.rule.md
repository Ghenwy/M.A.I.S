# Clean Architecture Rules

## Layer Dependency Rule

```
CONTROLLER → SERVICE → REPOSITORY → DATABASE
     ↓           ↓           ↓
   DTOs    Entities    Entities
```

**NUNCA violar**:
- Controller accediendo directamente a Repository
- Service con logica de presentacion
- Entity expuesta fuera del domain
- Business logic en Controller

## Package Structure

```
com.myapp/
├── application/Application.java
├── config/                   (Configurations)
├── controller/               (REST Controllers)
├── service/                  (Business logic)
│   ├── port/               (Interfaces)
│   └── impl/               (Implementations)
├── repository/                (Data access)
├── domain/                   (Entities, Value Objects)
├── dto/                      (Data Transfer Objects)
├── mapper/                   (Entity ↔ DTO)
├── exception/                 (Custom exceptions)
└── util/                     (Utilities)
```

## DTO Pattern

```java
// Request DTO
public record CreateUserRequest(
    @NotBlank @Size(max = 100) String name,
    @Email @NotBlank String email
) {}

// Response DTO
public record UserResponse(
    Long id,
    String name,
    String email,
    LocalDateTime createdAt
) {}

// Mapper
@Component
public class UserMapper {

    public UserResponse toResponse(User entity) {
        return new UserResponse(
                entity.getId(),
                entity.getName(),
                entity.getEmail(),
                entity.getCreatedAt()
        );
    }

    public User toEntity(CreateUserRequest request) {
        return new User(request.name(), request.email());
    }
}
```

## SOLID Principles

### Single Responsibility
```java
// ❌ Anti-pattern: Controller con business logic
@PostMapping
public ResponseEntity<?> create(@RequestBody UserRequest req) {
    if (req.email().contains("blocked")) { // Business logic en controller
        return ResponseEntity.badRequest().build();
    }
    // ...
}

// ✅ Correcto: Service con business logic
@PostMapping
public ResponseEntity<?> create(@RequestBody UserRequest req) {
    User user = userService.create(req); // Delegar a service
    return ResponseEntity.ok(userMapper.toResponse(user));
}
```

### Dependency Inversion
```java
// Port (Interface)
public interface UserRepositoryPort {
    User save(User user);
    Optional<User> findById(Long id);
}

// Adapter (Implementation)
@Repository
public class UserRepositoryAdapter implements UserRepositoryPort {

    private final SpringDataJpaRepository repository;

    @Override
    public User save(User user) {
        return repository.save(user);
    }
}

// Service depends on Port, not Implementation
@Service
public class UserService {

    private final UserRepositoryPort repository; // Interface, not concrete
}
```

### Open/Closed Principle
```java
// Base abstracta para extensiones sin modificar codigo existente
public abstract class ExportService {

    public final byte[] exportData(List<User> users) {
        byte[] header = createHeader();
        byte[] data = createData(users);
        return ByteUtils.concat(header, data);
    }

    protected abstract byte[] createHeader();

    protected abstract byte[] createData(List<User> users);
}

// Extensiones nuevas extienden base
public class CsvExportService extends ExportService {

    @Override
    protected byte[] createData(List<User> users) {
        // CSV logic
    }
}

public class PdfExportService extends ExportService {

    @Override
    protected byte[] createData(List<User> users) {
        // PDF logic
    }
}
```

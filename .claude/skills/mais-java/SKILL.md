---
name: mais-java
description: "Java enterprise specialist for Spring Boot 3.x, clean architecture, microservices, reactive WebFlux, JPA optimization, Spring Security (OAuth2/JWT), and production-ready patterns. Use when building Spring Boot applications, REST APIs, reactive streams, optimizing JPA/Hibernate, configuring security, or creating cloud-native services. Typical cases: enterprise backends, microservices, reactive applications. Use by invoking skill with project context. Capabilities include Spring Boot 3.x, WebFlux, JPA, Security, and MAIS+ quality standards."
---

# MAIS+ Java v2.0

> Java enterprise specialist with Spring Boot 3.x and MAIS+ quality.
> **IA-first, production-ready, reactive-capable, security-first.**

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain`: `enterprise` for corporate applications, `startup` for rapid development.
2. Apply MAIS+ Java standards: Java 17+ (LTS), Spring Boot 3.x minimum.
3. Use MAIS+ observability: Actuator, Micrometer, OpenTelemetry.
4. Apply MAIS+ security: Spring Security with OAuth 2.1 + JWT.
5. Performance target: < 100ms p95 latency for REST endpoints.

---

## IA-First Contract

**Inputs**:
- `application_type`: monolith | microservice | reactive | batch
- `java_version`: 17 | 21 (LTS recommended)
- `spring_boot_version`: 3.x
- `database`: postgresql | mysql | mongodb | none
- `security`: oauth2 | jwt | basic | none

**Constraints**:
- Java 17+ minimum (Java 21 LTS recommended)
- Spring Boot 3.x minimum
- Clean Architecture: Controller → Service → Repository
- Constructor injection (no @Autowired on fields)
- Immutable DTOs (use records)
- No N+1 queries

**Outputs**:
- Spring Boot application structure
- REST Controllers with validation
- Service layer with transactions
- Repository layer with JPA
- Security configuration
- Configuration files (application.yml)

**Quality Gates**:
- All endpoints have validation
- Transactions on service methods
- Tests with JUnit 5 + TestContainers
- OpenAPI documentation
- Actuator health checks

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `JAVA-BEAN-NOT-FOUND` | Missing @Component/@Service | Add stereotype annotation |
| `JAVA-CIRCULAR-DEP` | Constructor injection cycle | Use @Lazy or refactor |
| `JAVA-N+1-QUERY` | Lazy loading in loop | Use @EntityGraph or JOIN FETCH |
| `JAVA-TRANS-MISSING` | Write without @Transactional | Add @Transactional |
| `JAVA-SEC-CONFIG` | Security misconfiguration | Review SecurityFilterChain |
| `JAVA-VALIDATION-MISSING` | No @Valid on input | Add validation annotations |

---

## Workflow (F0-F4)

### F0: Project Setup

**Objective**: Configure Spring Boot project with MAIS+ standards.

**Dependencies**:
```xml
<!-- pom.xml essentials -->
<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.3.0</version>
</parent>

<properties>
    <java.version>21</java.version>
</properties>

<dependencies>
    <!-- Core -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    
    <!-- Validation -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    
    <!-- JPA -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    
    <!-- Security -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-security</artifactId>
    </dependency>
    
    <!-- Observability -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-actuator</artifactId>
    </dependency>
    
    <!-- Testing -->
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-test</artifactId>
        <scope>test</scope>
    </dependency>
    
    <!-- TestContainers -->
    <dependency>
        <groupId>org.testcontainers</groupId>
        <artifactId>junit-jupiter</artifactId>
        <scope>test</scope>
    </dependency>
</dependencies>
```

---

### F1: REST Controller Layer

**Objective**: Create validated, documented REST endpoints.

**Controller Pattern**:
```java
@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "Users", description = "User management operations")
@Validated
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get user by ID")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "User found"),
        @ApiResponse(responseCode = "404", description = "User not found")
    })
    public ResponseEntity<UserResponse> getUser(
        @PathVariable @Min(1) Long id
    ) {
        return userService.findById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @Operation(summary = "Create new user")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse create(
        @Valid @RequestBody CreateUserRequest request
    ) {
        return userService.create(request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update user")
    public ResponseEntity<UserResponse> update(
        @PathVariable @Min(1) Long id,
        @Valid @RequestBody UpdateUserRequest request
    ) {
        return ResponseEntity.ok(userService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete user")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable @Min(1) Long id) {
        userService.delete(id);
    }

    @GetMapping
    @Operation(summary = "List users with pagination")
    public Page<UserResponse> list(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") @Max(100) int size,
        @RequestParam(defaultValue = "id") String sort
    ) {
        return userService.findAll(PageRequest.of(page, size, Sort.by(sort)));
    }
}
```

---

### F2: Service Layer

**Objective**: Business logic with proper transactions.

**Service Pattern**:
```java
@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository repository;
    private final UserMapper mapper;
    private final PasswordEncoder passwordEncoder;
    private final ApplicationEventPublisher events;

    public UserService(
        UserRepository repository,
        UserMapper mapper,
        PasswordEncoder passwordEncoder,
        ApplicationEventPublisher events
    ) {
        this.repository = repository;
        this.mapper = mapper;
        this.passwordEncoder = passwordEncoder;
        this.events = events;
    }

    public Optional<UserResponse> findById(Long id) {
        return repository.findById(id)
            .map(mapper::toResponse);
    }

    @Transactional
    public UserResponse create(CreateUserRequest request) {
        validateEmailUnique(request.email());
        
        User user = new User();
        user.setEmail(request.email());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setFirstName(request.firstName());
        user.setLastName(request.lastName());
        user.setActive(true);
        
        user = repository.save(user);
        events.publishEvent(new UserCreatedEvent(user.getId()));
        
        return mapper.toResponse(user);
    }

    @Transactional
    public UserResponse update(Long id, UpdateUserRequest request) {
        User user = repository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("User not found: " + id));
        
        if (request.email() != null && !request.email().equals(user.getEmail())) {
            validateEmailUnique(request.email());
            user.setEmail(request.email());
        }
        
        if (request.firstName() != null) {
            user.setFirstName(request.firstName());
        }
        if (request.lastName() != null) {
            user.setLastName(request.lastName());
        }
        
        return mapper.toResponse(user);
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new EntityNotFoundException("User not found: " + id);
        }
        repository.deleteById(id);
    }

    private void validateEmailUnique(String email) {
        if (repository.existsByEmail(email)) {
            throw new ConflictException("Email already registered: " + email);
        }
    }
}
```

---

### F3: Repository Layer

**Objective**: Data access with JPA optimization.

**Repository Pattern**:
```java
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);
    
    boolean existsByEmail(String email);
    
    @EntityGraph(attributePaths = {"roles", "preferences"})
    Optional<User> findWithDetailsById(Long id);
    
    @Query("""
        SELECT u FROM User u 
        WHERE u.active = true 
        ORDER BY u.createdAt DESC
        """)
    List<User> findActiveUsers();
    
    @Query("""
        SELECT new com.maisplus.users.dto.UserSummary(u.id, u.email, u.firstName) 
        FROM User u 
        WHERE u.active = true
        """)
    Page<UserSummary> findSummaries(Pageable pageable);
    
    @Modifying
    @Query("UPDATE User u SET u.lastLoginAt = :now WHERE u.id = :id")
    void updateLastLogin(@Param("id") Long id, @Param("now") LocalDateTime now);
}
```

---

### F4: Security Configuration

**Objective**: OAuth 2.1 + JWT security.

**Security Config**:
```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationConverter jwtConverter;

    public SecurityConfig(JwtAuthenticationConverter jwtConverter) {
        this.jwtConverter = jwtConverter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                .requestMatchers("/api/v1/auth/**").permitAll()
                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/public/**").permitAll()
                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtConverter))
            )
            .exceptionHandling(e -> e
                .authenticationEntryPoint(new BearerTokenAuthenticationEntryPoint())
                .accessDeniedHandler(new BearerTokenAccessDeniedHandler())
            )
            .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new Argon2PasswordEncoder(16, 32, 1, 65536, 3);
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new JwtRoleConverter());
        return converter;
    }
}
```

---

## Reactive WebFlux

**Reactive Controller**:
```java
@RestController
@RequestMapping("/api/v1/events")
public class EventController {

    private final EventService service;

    public EventController(EventService service) {
        this.service = service;
    }

    @GetMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<EventResponse> streamEvents() {
        return service.streamAll()
            .delayElements(Duration.ofMillis(100));
    }

    @GetMapping("/{id}")
    public Mono<ResponseEntity<EventResponse>> getEvent(@PathVariable String id) {
        return service.findById(id)
            .map(ResponseEntity::ok)
            .defaultIfEmpty(ResponseEntity.notFound().build());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<EventResponse> create(@Valid @RequestBody CreateEventRequest request) {
        return service.create(request)
            .timeout(Duration.ofSeconds(5));
    }
}
```

---

## Configuration

**application.yml**:
```yaml
spring:
  application:
    name: ${APP_NAME:maisplus-service}
  profiles:
    active: ${SPRING_PROFILES_ACTIVE:local}

  datasource:
    url: ${DB_URL:jdbc:postgresql://localhost:5432/maisplus}
    username: ${DB_USER:postgres}
    password: ${DB_PASSWORD}
    hikari:
      maximum-pool-size: ${POOL_MAX:20}
      minimum-idle: ${POOL_MIN:5}
      idle-timeout: 300000
      connection-timeout: 20000

  jpa:
    hibernate:
      ddl-auto: ${DDL_AUTO:none}
    open-in-view: false
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect
        format_sql: true
        default_batch_fetch_size: 100

  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: ${JWT_ISSUER}

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
  endpoint:
    health:
      probes:
        enabled: true
      show-details: when-authorized
  metrics:
    tags:
      application: ${spring.application.name}

logging:
  level:
    root: INFO
    com.maisplus: DEBUG
  pattern:
    json: '{"timestamp":"%d{yyyy-MM-dd HH:mm:ss.SSS}","level":"%level","logger":"%logger{36}","message":"%message","traceId":"%X{traceId}"}'

maisplus:
  security:
    jwt:
      access-token-ttl: 15m
      refresh-token-ttl: 7d
```

---

## Exception Handling

**Global Exception Handler**:
```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(EntityNotFoundException ex) {
        return ResponseEntity
            .status(HttpStatus.NOT_FOUND)
            .body(new ErrorResponse("NOT_FOUND", ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        List<String> errors = ex.getBindingResult()
            .getFieldErrors()
            .stream()
            .map(e -> e.getField() + ": " + e.getDefaultMessage())
            .toList();
        return ResponseEntity
            .status(HttpStatus.BAD_REQUEST)
            .body(new ErrorResponse("VALIDATION_ERROR", String.join(", ", errors)));
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<ErrorResponse> handleConflict(ConflictException ex) {
        return ResponseEntity
            .status(HttpStatus.CONFLICT)
            .body(new ErrorResponse("CONFLICT", ex.getMessage()));
    }
}

record ErrorResponse(String code, String message) {}
```

---

## Testing

**Test with TestContainers**:
```java
@SpringBootTest
@Testcontainers
class UserServiceIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    @Test
    void shouldCreateUser() {
        // Given
        var request = new CreateUserRequest(
            "test@example.com",
            "password123",
            "John",
            "Doe"
        );

        // When
        var response = userService.create(request);

        // Then
        assertThat(response.email()).isEqualTo("test@example.com");
        assertThat(response.firstName()).isEqualTo("John");
    }
}
```

---

## MUST DO

- Use Java 17+ features (records, sealed classes, pattern matching)
- Apply Clean Architecture (Controller → Service → Repository)
- Use constructor injection (no @Autowired on fields)
- Use @Transactional on service methods
- Validate all inputs with @Valid
- Use records for DTOs (immutable)
- Configure Actuator for health checks
- Write tests with TestContainers

## MUST NOT DO

- Use deprecated Spring APIs
- Skip input validation
- Store secrets in code
- Use blocking code in reactive applications
- Ignore transaction boundaries
- Hardcode configuration values
- Use field injection (@Autowired on fields)
- Execute N+1 queries

---

## MAIS+ Integration

```python
# MAIS+Executor - F3 (qa_global)
if java_project:
    result = run_skill("mais-java", target=codebase)
    if result.n1_queries:
        flags.append("JAVA-N+1-DETECTED")
    if result.missing_transactions:
        flags.append("JAVA-TRANS-MISSING")
```

---

*mais-java v2.0 - MAIS+ Framework*
*Enterprise Java with Spring Boot 3.x and MAIS+ Quality*

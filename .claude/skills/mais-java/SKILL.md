---
name: mais-java
description: Java enterprise specialist for Spring Boot 3.x, clean architecture, microservices, reactive WebFlux, JPA optimization, Spring Security (OAuth2/JWT), and production-ready patterns. Use when building Spring Boot applications, REST APIs, implementing reactive streams, optimizing JPA/Hibernate, setting up security, or creating cloud-native services.
---

## REST Controller

```java
@RestController
@RequestMapping("/api/users")
@Validated
public class UserController {

    @GetMapping("/{id}")
    public ResponseEntity<User> getUser(@PathVariable Long id) {
        return userService.findById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<User> create(@Valid @RequestBody UserRequest request) {
        User user = userService.create(request);
        URI location = URI.create("/api/users/" + user.getId());
        return ResponseEntity.created(location).body(user);
    }

    @PutMapping("/{id}")
    public ResponseEntity<User> update(
        @PathVariable Long id,
        @Valid @RequestBody UserUpdateRequest request
    ) {
        User user = userService.update(id, request);
        return ResponseEntity.ok(user);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        userService.delete(id);
        return ResponseEntity.noContent().build());
    }
}
```

## Service Layer

```java
@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository repository;
    private final PasswordEncoder encoder;

    public Optional<User> findById(Long id) {
        return repository.findById(id);
    }

    @Transactional
    public User create(UserRequest request) {
        User user = User.fromRequest(request, encoder);
        return repository.save(user);
    }

    public Page<User> findAll(Pageable pageable) {
        return repository.findAll(pageable);
    }
}
```

## Repository con Spring Data

```java
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    @Query("SELECT u FROM User u WHERE u.email = :email")
    Optional<User> findByEmailWithQuery(@Param("email") String email);

    @Query("SELECT u FROM User u WHERE u.active = true")
    List<User> findActiveUsers();
}
```

## Entity con JPA

```java
@Entity
@Table(name = "users")
public class User {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(nullable = false)
    private String password;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    // Constructors, getters, equals, hashCode...
}
```

## Spring Security Configuration

```java
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/actuator/health").permitAll()
                .anyRequest().authenticated())
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(Customizer.withDefaults()))
            .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
```

## Reactive con WebFlux

```java
@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventRepository repository;

    @GetMapping
    public Flux<Event> streamEvents() {
        return repository.findAll()
            .flatMap(event -> Mono.just(event))
            .delayElements(Duration.ofMillis(100));
    }

    @GetMapping("/{id}")
    public Mono<Event> getEvent(@PathVariable String id) {
        return repository.findById(id)
            .switchIfEmpty(Mono.error(new NotFoundException()));
    }

    @PostMapping
    public Mono<Event> create(@Valid @RequestBody EventRequest request) {
        return repository.save(Event.fromRequest(request))
            .timeout(Duration.ofSeconds(5));
    }
}
```

## Configuration application.yml

```yaml
spring:
  application:
    name: ${APP_NAME:my-service}
  profiles:
    active: ${SPRING_PROFILES_ACTIVE:local}

  datasource:
    url: ${DB_URL:jdbc:postgresql://localhost:5432/mydb}
    username: ${DB_USER:postgres}
    password: ${DB_PASSWORD}
    hikari:
      maximum-pool-size: 20
      minimum-idle: 5

  jpa:
    hibernate:
      ddl-auto: ${DDL_AUTO:none}
    open-in-view: false
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect
        format_sql: true

  webflux:
    base-path: /api

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
  endpoint:
    health:
      probes:
        enabled: true
```

## Exception Handling Global

```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleNotFound(EntityNotFoundException ex) {
        return ResponseEntity
            .status(NOT_FOUND)
            .body(ProblemDetail.forStatusAndDetail(NOT_FOUND, ex.getMessage()))
            .build();
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleValidation(
        MethodArgumentNotValidException ex
    ) {
        return ResponseEntity
            .status(BAD_REQUEST)
            .body(ProblemDetail.forStatusAndDetail(BAD_REQUEST,
                ex.getBindingResult().getAllErrors().toString()))
            .build();
    }
}
```

# CALIDAD

## MUST DO

- Usar Java 17+ features (records, sealed classes, pattern matching)
- Aplicar Clean Architecture y principios SOLID
- Usar Spring Boot 3.x con dependency injection proper
- Escribir tests comprehensivos con JUnit 5, Mockito, TestContainers
- Documentar APIs con OpenAPI/Swagger
- Usar `@Transactional` correctamente en service layer
- Aplicar database migrations con Flyway o Liquibase
- Configurar proper exception handling con `@RestControllerAdvice`
- Usar records para DTOs (inmutables)
- Configurar Actuator para health checks y metrics

## MUST NOT DO

- Usar APIs deprecated de Spring
- Skip input validation
- Almacenar datos sensibles sin encriptar
- Usar código blocking en aplicaciones reactivas
- Ignorar transaction boundaries
- Harcodear valores de configuración
- Skip proper logging y monitoring
- Usar `@Autowired` en field (constructor injection preferred)
- Ejecutar queries N+1 en loops (lazy loading)
- Usar sinc methods en reactive streams

# ERRORS

| Error | Causa | Solucion |
|--------|---------|-----------|
| BeanNotFoundException | Falta @Component/@Service | Añadir annotation o @Bean |
| CircularDependency | Constructor injection | Usar @Lazy o refactor |
| 401 Unauthorized | Security config | Verificar permitAll() paths |
| LazyInitializationException | N+1 queries | Usar @EntityGraph o fetch joins |
| TransactionRequired | Falta @Transactional | Añadir al service method |
| OptimisticLockException | Concurrencia | Usar @Version o retry |
| HttpMessageNotReadable | Validation error | Revisar @Valid y Content-Type |

# UMBRALS

- Referencias separadas en carpeta references/
- Rules separadas en carpeta rules/
- Java 17+ minimum (Java 21 LTS recomendado)
- Spring Boot 3.x minimum
- JUnit 5 + TestContainers para tests
- Clean Architecture: Controller → Service → Repository
- OpenAPI/Swagger para documentación de APIs
- Actuator para health checks y observabilidad
- Flyway/Liquibase para migrations

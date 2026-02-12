# Testing Patterns

## JUnit 5 Test

```java
@SpringBootTest
@TestMethodOrder(OrderAnnotation.class)
class UserServiceTest {

    @Autowired
    private UserService service;

    @Autowired
    private UserRepository repository;

    @Test
    @Order(1)
    void shouldCreateUser() {
        CreateUserRequest request = new CreateUserRequest("John", "john@example.com", 30);
        User user = service.create(request);

        assertThat(user.getId()).isNotNull();
        assertThat(user.getEmail()).isEqualTo("john@example.com");
    }

    @Test
    @Order(2)
    void shouldThrowExceptionWhenEmailExists() {
        CreateUserRequest request = new CreateUserRequest("Jane", "john@example.com", 25);

        assertThatThrownBy(() -> service.create(request))
                .isInstanceOf(DuplicateEmailException.class);
    }

    @Test
    @DisplayName("Should find user by email")
    void shouldFindUserByEmail() {
        User saved = repository.save(new User("test@example.com"));
        Optional<User> found = service.findByEmail("test@example.com");

        assertThat(found).isPresent();
        assertThat(found.get().getEmail()).isEqualTo("test@example.com");
    }
}
```

## TestContainers Integration

```java
@Testcontainers
@SpringBootTest
class UserRepositoryTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>(
            "postgres:16-alpine")
            .withDatabaseName("testdb")
            .withUsername("test")
            .withPassword("test");

    @DynamicPropertySource(type = DynamicPropertySourceType.CONTAINER)
    static PostgreSQLContainer<?> postgresContainer;
    static String jdbcUrl;

    @Test
    void shouldSaveUser() {
        User user = new User("test@example.com");
        User saved = repository.save(user);

        assertThat(saved.getId()).isNotNull();
    }
}
```

## Mock con Mockito

```java
@ExtendWith(MockitoExtension.class)
class UserControllerTest {

    @Mock
    private UserService service;

    @InjectMocks
    private UserController controller;

    @Test
    void shouldReturnUser() {
        when(service.findById(1L)).thenReturn(Optional.of(new User("John")));

        ResponseEntity<User> response = controller.getUser(1L);

        assertThat(response.getStatusCode()).isEqualTo(OK);
        assertThat(response.getBody()).isNotNull();
        verify(service).findById(1L);
    }

    @Test
    void shouldReturn404WhenNotFound() {
        when(service.findById(1L)).thenReturn(Optional.empty());

        ResponseEntity<User> response = controller.getUser(1L);

        assertThat(response.getStatusCode()).isEqualTo(NOT_FOUND);
    }
}
```

## @SpringBootTest Configuration

```java
@SpringBootTest(
    properties = {
        "spring.datasource.url=jdbc:h2:mem:testdb",
        "spring.jpa.hibernate.ddl-auto=create-drop"
    },
    classes = Application.class
)
@Transactional
class IntegrationTest {
    // Test de integracion
}
```

## AssertJ Assertions

```java
import static org.assertj.core.api.Assertions.*;

@Test
void assertionExamples() {
    // Object assertions
    assertThat(user).isNotNull()
                    .hasFieldOrProperty("email")
                    .extracting("email")
                    .isEqualTo("test@example.com");

    // Number assertions
    assertThat(user.getAge()).isGreaterThan(18)
                               .isLessThan(100);

    // Collection assertions
    assertThat(users).hasSize(10)
                    .extracting("name")
                    .contains("John", "Jane");

    // Exception assertions
    assertThatThrownBy(() -> service.create(null))
                    .isInstanceOf(IllegalArgumentException.class);
}
```

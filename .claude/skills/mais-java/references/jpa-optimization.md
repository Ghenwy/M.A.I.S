# JPA & Hibernate Optimization

## Entity Mapping

```java
@Entity
@Table(name = "users")
@NamedEntityGraphs({
    @NamedEntityGraph(name = "User.withRoles"),
    @NamedEntityGraph(name = "User.withPosts")
})
public class User {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @OneToMany(mappedBy = "user", fetch = FetchType.LAZY)
    private List<Post> posts;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "user_roles",
        joinColumns = @JoinColumn(name = "user_id"),
        inverseJoinColumns = @JoinColumn(name = "role_id"))
    private Set<Role> roles;

    // Lazy loading optimization
    @Lob
    private String preferences;
}
```

## Repository Patterns

```java
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    // Query methods por convencion
    Optional<User> findByEmail(String email);

    // Paginacion
    Page<User> findByActiveTrue(Pageable pageable);

    // @Query para joins
    @Query("SELECT u FROM User u LEFT JOIN FETCH u.roles WHERE u.id = :id")
    Optional<User> findByIdWithRoles(@Param("id") Long id);

    // @EntityGraph para evitar N+1
    @EntityGraph(attributePaths = {"roles", "posts"})
    List<User> findAllActive();
}
```

## DTO con Records

```java
public record UserResponse(
    Long id,
    String email,
    String name,
    LocalDateTime createdAt
) {}

public record CreateUserRequest(
    @NotBlank @Size(max = 100) String name,
    @Email @NotBlank String email,
    @NotNull @Min(18) Integer age
) {}
```

## Transaction Management

```java
@Service
@Transactional(readOnly = true)
public class UserService {

    @Transactional
    public User createUser(UserRequest request) {
        // Escritura dentro de transaccion
        return repository.save(mapToEntity(request));
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void auditAction(String action) {
        // Nueva transaccion independiente
    }
}
```

## Caching con Spring Cache

```java
@CacheConfig(cacheNames = "users", cacheManager = "cacheManager")
@Service
public class UserService {

    @Cacheable(value = "users", key = "#id")
    public User findById(Long id) {
        return repository.findById(id).orElse(null);
    }

    @CacheEvict(value = "users", key = "#id")
    public void deleteById(Long id) {
        repository.deleteById(id);
    }

    @CachePut(value = "users", key = "#result.id")
    public User update(User user) {
        return repository.save(user);
    }
}
```

## Batch Operations

```java
@Repository
public interface BatchRepository extends JpaRepository<Entity, Long> {

    @Modifying
    @Query("UPDATE Entity e SET e.status = :status WHERE e.id IN :ids")
    int batchUpdateStatus(@Param("ids") List<Long> ids,
                       @Param("status") Status status);

    @Modifying
    @Query("DELETE FROM Entity e WHERE e.created < :date")
    int deleteOld(@Param("date") LocalDateTime date);
}
```

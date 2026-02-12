# Java Performance Rules

## Connection Pooling

```yaml
spring:
  datasource:
    hikari:
      maximum-pool-size: 20
      minimum-idle: 5
      idle-timeout: 30000
      connection-timeout: 30000
      max-lifetime: 1800000
      connection-test-query: SELECT 1
```

## Lazy Loading

```java
// ✅ Correcto: Lazy con @EntityGraph
@Entity
@NamedEntityGraphs(@NamedEntityGraph(name = "User.withRoles"))
public class User {
    @OneToMany(fetch = FetchType.LAZY, mappedBy = "user")
    private List<Role> roles;
}

// Uso
userRepository.findByIdWithRoles(id);
```

## Batch Inserts

```java
private final JpaRepository<User, Long> repository;

@Transactional
public void batchInsert(List<User> users) {
    int batchSize = 100;
    List<User> batch = new ArrayList<>(batchSize);

    for (int i = 0; i < users.size(); i++) {
        batch.add(users.get(i));

        if (i > 0 && i % batchSize == 0) {
            repository.saveAll(batch);
            batch.clear();
        }
    }

    if (!batch.isEmpty()) {
        repository.saveAll(batch);
    }
}
```

## Cache Estrategia

```java
// @Cacheable para metodos costosos
@Cacheable(value = "users", key = "#id", unless = "#result == null")
public User findById(Long id) {
    return repository.findById(id).orElse(null);
}

// @CacheEvict para invalidar
@CacheEvict(value = "users", allEntries = true)
public void clearCache() {
}

// Cache TTL con @Cacheable + unless
@Cacheable(value = "users", key = "#email")
public User findByEmail(String email) {
    return repository.findByEmail(email);
}
```

## Query Optimization

```java
// ❌ Evitar: SELECT en loops
for (User user : users) {
    List<Post> posts = postRepository.findByUserId(user.getId());
    // N+1 problem
}

// ✅ Correcto: JOIN FETCH
@Query("SELECT u FROM User u LEFT JOIN FETCH u.posts WHERE u.id = :id")
Optional<User> findByIdWithPosts(@Param("id") Long id);

// O usar @EntityGraph
userRepository.findAllWithRoles(EntityGraphs.forName("User.withRoles"));
```

## Async Processing

```java
@Service
public class AsyncService {

    @Async("taskExecutor")
    public CompletableFuture<Result> processAsync(Input input) {
        Result result = expensiveOperation(input);
        return CompletableFuture.completedFuture(result);
    }
}

@Configuration
@EnableAsync
class AsyncConfig {

    @Bean(name = "taskExecutor")
    public Executor taskExecutor() {
        return new ThreadPoolTaskExecutor(
                10,  // Core pool size
                50,  // Max pool size
                60,  // Queue capacity
                new ThreadFactory() {
                    return new ThreadBuilder()
                                    .setName("async-task-")
                                    .build();
                }
        );
    }
}
```

## Monitor con Actuator

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,metrics,env,info
  metrics:
    export:
      prometheus:
        enabled: true
    distribution:
      percentiles-histogram:
        http.server.requests: 0.5,0.95,0.99
  endpoint:
    health:
      probes:
        enabled: true
      show-details: always
```

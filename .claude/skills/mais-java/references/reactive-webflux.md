# Reactive WebFlux

## Controller Reactivo

```java
@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventRepository repository;

    @GetMapping
    public Flux<Event> streamAllEvents() {
        return repository.findAll()
                .delayElements(Duration.ofMillis(100)); // Backpressure
    }

    @GetMapping("/{id}")
    public Mono<Event> getEvent(@PathVariable String id) {
        return repository.findById(id)
                .switchIfEmpty(Mono.error(
                        new ResponseStatusException(NOT_FOUND, "Event not found")));
    }

    @PostMapping
    @ResponseStatus(CREATED)
    public Mono<Event> create(@Valid @RequestBody Mono<EventRequest> requestMono) {
        return requestMono.flatMap(request ->
                repository.save(Event.fromRequest(request))
        ).timeout(Duration.ofSeconds(5));
    }
}
```

## Reactive Repository

```java
public interface ReactiveUserRepository extends ReactiveSortingRepository<User, String> {

    Flux<User> findByEmail(String email);

    Flux<User> findByActiveTrue();

    @Query("{ 'active': true }")
    Flux<User> findByActiveAndEmail(@Param("email") String email);
}
```

## Operators Comunes

```java
// map - Transformar elementos
Flux<User> users = userFlux.map(u -> u.toUpperCase());

// filter - Filtrar elementos
Flux<User> active = userFlux.filter(u -> u.isActive());

// flatMap - Operaciones async anidadas
Flux<Post> posts = userFlux.flatMap(u ->
                Mono.fromCallable(() -> fetchPosts(u.getId()))
                        .flatMapMany(Flux::fromIterable)
);

// switchIfEmpty - Valor por defecto
Mono<User> user = userMono.switchIfEmpty(
        Mono.error(new NotFoundException())
);

// onErrorMap - Manejo de errores
Mono<User> result = userMono.onErrorMap(e ->
        new User("fallback@example.com")
);

// retry - Reintentar en caso de error
Mono<User> result = externalServiceCall()
                .retry(3)
                .timeout(Duration.ofSeconds(5));

// collectList - Flux a List
Mono<List<User>> userList = userFlux.collectList();
```

## R2DBC Config

```yaml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/mydb
    username: postgres
    password: ${DB_PASSWORD}
    pool:
      initial-size: 5
      max-size: 20
```

## Schedulers

```java
@Service
public class EventService {

    private final Scheduler scheduler;

    @PostConstruct
    void init() {
        // Scheduler personalizado para I/O blocking
        scheduler = Schedulers.fromExecutor(
                Executors.newFixedThreadPool(10)
        );
    }

    public Mono<Event> processAsync(Event event) {
        return Mono.fromCallable(() -> processEvent(event))
                .subscribeOn(scheduler);  // Ejecutar en scheduler propio
    }
}
```

---
name: mais-backend-mastery
description: Backend mastery skill for senior engineers. Use when architecting scalable systems, designing APIs, implementing security, optimizing databases, or leading backend teams. Typical case; microservices architecture, event-driven design, OAuth 2.1 + JWT auth, PostgreSQL optimization, Redis caching, CI/CD pipelines, or OWASP Top 10 mitigation. Use by invoking skill and applying phases for architecture design, API development, authentication implementation, performance tuning, and DevOps automation. Capabilities include CQRS pattern, Saga orchestration, circuit breakers, rate limiting, distributed tracing, and 2025 security standards.
---
# Casos tipicos:

- Diseñar arquitectura de e-commerce escalable
- Migrar de monolito a microservicios
- Implementar OAuth 2.1 + JWT para web app
- Optimizar queries lentas con indices y cache
- Configurar blue-green deployment en Kubernetes
- Implementar rate limiting y circuit breakers

## CAPACIDADES

### Arquitectura
- Microservices vs Monolito decision matrix
- CQRS con modelos de lectura/escritura separados
- Saga pattern para transacciones distribuidas
- Event-driven architecture con Kafka/RabbitMQ
- API Gateway patterns (Kong, NGINX)
- Service discovery (Consul)
- Circuit Breaker (Opossum) para resiliencia

### API Design
- RESTful resource-based URLs
- GraphQL con DataLoader para N+1 problem
- gRPC para microservicios de alto rendimiento
- API versioning (URL, Header, Query parameter)
- OpenAPI/Swagger documentation
- Pagination, filtering, sorting

### Seguridad 2025
- OAuth 2.1 Authorization Code Flow con PKCE
- JWT con RS256, expiracion 15m access tokens
- RBAC con deny-by-default
- MFA (TOTP, WebAuthn/FIDO2)
- Argon2id password hashing (reemplaza bcrypt)
- OWASP Top 10 2025 mitigation
- Rate limiting con Token Bucket algorithm

### Performance
- Indexing strategies (B-tree, Hash, GIN, GiST)
- Connection pooling (5-10x improvement)
- Cache-aside y Write-through patterns
- Redis caching (90% DB load reduction)
- N+1 query prevention con JOINs
- Horizontal scaling con sharding (hash-based, range-based)

### DevOps
- Blue-Green deployment (zero downtime)
- Canary deployment (risk mitigation)
- Feature flags (LaunchDarkly)
- Docker multi-stage builds
- Kubernetes Helm charts
- Horizontal Pod Autoscaler
- Health checks y readiness probes

## CALIDAD

Criterios especificos para production-grade backend:
- Solidez patrones: SOLID, Clean Code, DDD
- Seguridad: OWASP Top 10 compliance
- Performance: <100ms p95 latency, >99.9% uptime
- Escalabilidad: horizontal scaling sin single point of failure
- Observabilidad: distributed tracing (OpenTelemetry), metrics (Prometheus), logs (ELK)
- Testing: 70-20-10 pyramid coverage
- Documentacion: OpenAPI 3.0, arquitectura decision records (ADRs)

## ERRORES

| Error | Causa | Mitigacion |
|-------|---------|------------|
| RUNNABILITY_GAP | Patron no verificado en stack actual | Leer referencias stack-specific |
| CASCADE_FAILURE | Fallo en cascada de microservicios | Implementar Circuit Breaker + Saga compensation |
| N+1_BOTTLENECK | Query en loop dentro de query | JOIN o DataLoader de GraphQL |
| CACHE_INCONSISTENCY | Stale data tras escritura | Write-through o invalidation on write |
| AUTH_LEAK | Tokens sin expirar o sin validar | JWT 15m max, refresh rotation |
| DEPLOYMENT_FREEZE | Blue-green no cambia por miedo | Canary deployment + feature flags |
| SLOW_DB | Query sin indice o sin connection pooling | Analizar EXPLAIN, agregar indice |
| RATE_LIMIT_DOS | Sin rate limiting | Token Bucket al cliente o API Gateway |

## UMBRALES

### Monolito vs Microservicios
| Factor | Monolito | Microservicios |
|---------|-----------|---------------|
| Complejidad | Baja | Alta |
| Time-to-market | Rapido | Lento |
| Escalabilidad | Vertical | Horizontal |
| Acoplamiento | Alto | Bajo |
| Deploy | Single unit | Multiples |
| Elegir cuando | <10 devs, MVP incierto | >20 devs, dominios claros |

### API Style Selection
| API | Use Case | Performance | Learning Curve |
|-----|-----------|-------------|---------------|
| REST | Public APIs generales | Moderado | Baja |
| GraphQL | Data flexible, clientes mobile | Moderado | Media |
| gRPC | Microservicios internos | 7-10x REST | Alta |

### Database Selection
| DB | Use Case | Avoid |
|----|----------|-------|
| PostgreSQL | ACID transactions, relaciones | Escritura intensiva |
| MongoDB | Esquemas flexibles, datos jerarquicos | Queries complejas |
| Redis | Cache, sesiones, pub/sub | Persistencia |

# REST vs GraphQL - API Architecture Comparison

**Date**: 2026-03-09
**Topic**: API architecture decision for new system
**Method**: Six Hats (architecture/strategy decision)

---

## PHASE 0: Context Analysis

### Project State
- **Current API**: REST with ~15 endpoints
- **Framework**: Vite plugin middleware (not Express/Fastify)
- **Data Complexity**: Moderate
- **Endpoints Identified**:
  - `/api/fs/*` (list, read, write, mkdir, delete, stat, exists, raw) - 8 endpoints
  - `/api/shell/exec` - 1 endpoint
  - `/api/system/*` (metrics, info, mais-root) - 3 endpoints
  - `/api/session/intelligence` - 1 endpoint
  - `/api/terminal/ws` - 1 WebSocket endpoint
  - `/api/csrf-token` - 1 endpoint

### Problem Statement
Team considering GraphQL for better flexibility. Current REST API works but may need more flexible querying as the system grows.

### Constraints
- Existing Vite plugin infrastructure
- Dev environment (not production-critical yet)
- Team familiarity with REST
- Moderate data complexity

### Context Matrix

| Aspect | Finding |
|--------|---------|
| Current Tech | Vite middleware + Zod validation + CSRF |
| Endpoint Count | ~15 (8 filesystem + 3 system + 1 shell + 1 session + 1 csrf + 1 ws) |
| Data Shape | JSON responses, structured |
| Auth | CSRF tokens, origin validation |
| Rate Limiting | 500 req/min per IP |

---

## PHASE 1: Method Selection

**Selected Method**: Six Hats (architecture decision)

| Hat | Focus |
|-----|-------|
| White | Facts and data about both paradigms |
| Red | Team feelings, gut reactions |
| Black | Risks, downsides, caution points |
| Yellow | Benefits, upsides, opportunities |
| Green | Creative alternatives, hybrids |
| Blue | Process, decision framework |

---

## PHASE 2: Generated Ideas (6)

### 1. Keep REST (White Hat - Facts-Based)

**Concept**: Maintain current REST architecture, optimize existing endpoints.

**Why**: Current system works reliably. REST is well-understood, caches well, and aligns with HTTP semantics. 15 endpoints is manageable without GraphQL complexity.

**Implementation**:
- Add pagination to list endpoints
- Implement sparse fieldsets (fields=param)
- Add compound documents for related resources
- Standardize error responses with RFC 7807

**Improvements**:
- Response time: Add ETag/caching headers
- Documentation: Generate OpenAPI spec
- Validation: Expand Zod schemas

**Advantages**:
- Zero migration cost
- Team already proficient
- HTTP caching works natively
- Tooling maturity (Postman, curl, etc.)

**Risks | Mitigation**:
- Over-fetching -> Implement field selection
- Under-fetching -> Design compound endpoints
- Versioning pain -> Use header-based versioning

**Alternatives**:
- JSON:API spec compliance
- HAL/HATEOAS hypermedia

**Feasibility**: 9/10 | **MAIS+ Score**: 78/100

---

### 2. Full GraphQL Migration (Green Hat - Creative)

**Concept**: Replace REST with GraphQL server (Apollo/Yoga).

**Why**: Single endpoint, client-driven queries, eliminates over/under-fetching. Perfect for flexible frontend needs.

**Implementation**:
- Install @apollo/server or graphql-yoga
- Define schema for File, System, Session types
- Implement resolvers mirroring current logic
- Add DataLoader for N+1 prevention
- Migrate frontend to Apollo Client or urql

**Improvements**:
- Type safety: Code-first with Nexus or Pothos
- Subscriptions: Replace WebSocket with GraphQL subscriptions
- DevTools: Apollo Sandbox for debugging

**Advantages**:
- Exact data fetching (no over/under)
- Self-documenting schema
- Strong typing contract
- Single request for multiple resources

**Risks | Mitigation**:
- Learning curve -> Training budget + pairing
- N+1 queries -> DataLoader mandatory
- Caching complexity -> Use persisted queries
- Attack surface -> Query depth/complexity limits

**Alternatives**:
- Code-first (Pothos) vs Schema-first
- Apollo vs Yoga vs Mercurius

**Feasibility**: 5/10 | **MAIS+ Score**: 62/100

---

### 3. Hybrid: REST + GraphQL Gateway (Yellow Hat - Optimistic)

**Concept**: Keep REST for simple ops, add GraphQL for complex queries.

**Why**: Best of both worlds. REST for CRUD, GraphQL for aggregated views. Gradual adoption path.

**Implementation**:
- Keep existing REST endpoints unchanged
- Add `/graphql` endpoint alongside
- Build GraphQL schema that delegates to REST services
- Use GraphQL for dashboard-type views needing multiple resources
- REST for single-resource operations

**Improvements**:
- Staged migration over 6 months
- Team can learn GraphQL incrementally
- Fallback to REST always available

**Advantages**:
- No breaking changes
- Gradual learning curve
- Performance isolation (GraphQL issues don't affect REST)
- Flexibility for frontend teams

**Risks | Mitigation**:
- Two patterns to maintain -> Clear ownership boundaries
- Inconsistent UX -> Design guidelines for when to use which
- Duplication -> Shared service layer

**Alternatives**:
- BFF (Backend for Frontend) pattern
- GraphQL Federation (if microservices)

**Feasibility**: 7/10 | **MAIS+ Score**: 85/100

---

### 4. REST with tRPC (Black Hat - Cautious Alternative)

**Concept**: Keep REST-like semantics but add tRPC for TypeScript end-to-end type safety.

**Why**: If team uses TypeScript (they do), tRPC gives GraphQL-like DX without GraphQL complexity. Same types on frontend and backend.

**Implementation**:
- Define routers with tRPC procedures
- Generate client types automatically
- Replace fetch calls with type-safe tRPC client
- Keep WebSocket separate (tRPC subscriptions are beta)

**Improvements**:
- Zero-config type safety
- Autocomplete for API calls
- Simpler than GraphQL for TypeScript teams

**Advantages**:
- End-to-end type safety without codegen
- Simpler mental model than GraphQL
- Colocated client/server types
- Performance similar to REST

**Risks | Mitigation**:
- TypeScript lock-in -> Acceptable for this project
- Non-JSON-serializable types -> Use superjson transformer
- Learning curve -> Smaller than GraphQL
- External clients -> Export OpenAPI from tRPC

**Alternatives**:
- ts-rest (typed REST)
- Zodios (Zod-based HTTP client)

**Feasibility**: 8/10 | **MAIS+ Score**: 82/100

---

### 5. REST + gRPC for Internal Services (Red Hat - Bold)

**Concept**: REST for external API, gRPC for internal service-to-service if scaling to microservices.

**Why**: If planning microservices, gRPC offers better performance and streaming. REST remains the public face.

**Implementation**:
- Define protobuf schemas for internal services
- Generate TypeScript clients
- REST-to-gRPC gateway for external API
- Use gRPC streaming for real-time features

**Improvements**:
- 3-10x faster than JSON REST
- Bidirectional streaming
- Strong schema enforcement

**Advantages**:
- Best-in-class internal performance
- Clear boundary: REST external, gRPC internal
- Future-proof for scale

**Risks | Mitigation**:
- Protobuf complexity -> Buf tooling
- Debugging harder -> gRPC reflection + grpcurl
- Over-engineering for current scale -> Defer until needed

**Alternatives**:
- gRPC-Web (browser-native)
- Connect (TypeScript-first gRPC)

**Feasibility**: 4/10 | **MAIS+ Score**: 55/100

---

### 6. REST with OpenAPI + Code Generation (Blue Hat - Process-Focused)

**Concept**: Formalize REST with OpenAPI spec, generate clients and docs.

**Why**: If staying with REST, get GraphQL-like benefits (schema, docs, types) through OpenAPI tooling.

**Implementation**:
- Write OpenAPI 3.1 spec for all 15 endpoints
- Generate TypeScript types with openapi-typescript
- Generate Zod schemas from spec
- Auto-generate documentation (Redoc/Stoplight)
- Validate requests/responses against spec

**Improvements**:
- Contract-first development
- Auto-generated client SDKs
- API testing with schemathesis or optic

**Advantages**:
- Type safety without runtime overhead
- Industry-standard specification
- Excellent tooling ecosystem
- No paradigm shift required

**Risks | Mitigation**:
- Spec drift -> Use tsoa or typestack/routing-controllers
- Manual spec maintenance -> Code-first with NestJS/fastify-type-provider
- Learning curve -> Lower than GraphQL

**Alternatives**:
- AsyncAPI for event-driven parts
- Swagger Codegen (older tooling)

**Feasibility**: 8/10 | **MAIS+ Score**: 80/100

---

## PHASE 3: Comparison and Ranking

### Scoring Table

| Idea | Feasibility | Impact | Unique | MAIS+ Fit | Score |
|------|-------------|--------|--------|-----------|-------|
| 1. Keep REST | 9/10 | Medium | No | High | 78 |
| 2. Full GraphQL | 5/10 | High | Yes | Medium | 62 |
| 3. Hybrid REST+GQL | 7/10 | High | Yes | High | **85** |
| 4. REST + tRPC | 8/10 | High | Yes | High | 82 |
| 5. REST + gRPC | 4/10 | Medium | Yes | Medium | 55 |
| 6. REST + OpenAPI | 8/10 | Medium | No | High | 80 |

### Scoring Formula Applied
- **Feasibility (30%)**: Migration effort + team skills + time
- **Impact (40%)**: Solves flexibility problem + DX improvement
- **Unique (15%)**: Differentiation from current state
- **MAIS+ Fit (15%)**: Quality standards + deterministic + evidence-driven

### Winner: Hybrid REST + GraphQL Gateway (85/100)

**Justification**:
- Balances innovation with stability
- Gradual adoption path (low risk)
- Solves flexibility problem for complex queries
- Keeps simple things simple (REST CRUD)
- Highest MAIS+ alignment (incremental, evidence-based)

### Runner-Up: REST + tRPC (82/100)

**Why close second**:
- TypeScript-first matches current stack
- Simpler learning curve than GraphQL
- End-to-end type safety is compelling
- Consider if frontend is the primary consumer

---

## PHASE 4: Mind Map

```mermaid
mindmap
  root((API Architecture))
    REST_Pure[1. Keep REST]
      r1a[Zero migration cost]
      r1b[Risk: Over-fetching]
      r1c[Alt: JSON:API spec]
    GraphQL_Full[2. Full GraphQL]
      r2a[Single endpoint]
      r2b[Risk: N+1 queries]
      r2c[Alt: Code-first schema]
    Hybrid[3. Hybrid REST+GQL]
      r3a[Best of both]
      r3b[Gradual adoption]
      r3c[Winner: 85/100]
    tRPC[4. REST + tRPC]
      r4a[TypeScript native]
      r4b[Zero codegen]
      r4c[Runner-up: 82/100]
    gRPC[5. REST + gRPC]
      r5a[Internal performance]
      r5b[Risk: Over-engineering]
      r5c[Defer until needed]
    OpenAPI[6. REST + OpenAPI]
      r6a[Contract-first]
      r6b[Type generation]
      r6c[Score: 80/100]

    classDef idea fill:#1E90FF,stroke:#0B0B45,color:#fff
    classDef cluster fill:#0B0B45,stroke:#fff,color:#1E90FF
    classDef winner fill:#22c55e,stroke:#0B0B45,color:#fff
    class Hybrid winner
```

---

## PHASE 5: Structured Output

### Section 1: Analyzed Context

| Item | Detail |
|------|--------|
| Commits Reviewed | Current webos/src/server/* architecture |
| Docs Consulted | vite-fs-plugin.ts (530 LOC), vite-pty-plugin.ts (136 LOC) |
| Problem Identified | Team wants flexibility; REST works but may face scaling friction |
| Constraints | Vite plugin infrastructure, 15 endpoints, TypeScript stack |

### Section 2: Ranking Summary

| Rank | Option | Score | Recommendation |
|------|--------|-------|----------------|
| 1 | Hybrid REST + GraphQL | 85 | **ADOPT** |
| 2 | REST + tRPC | 82 | Consider if TS-only |
| 3 | REST + OpenAPI | 80 | Good for documentation focus |
| 4 | Keep REST | 78 | Safe but limited |
| 5 | Full GraphQL | 62 | High risk, high reward |
| 6 | REST + gRPC | 55 | Premature optimization |

### Section 3: Next Steps

**Do Now** (Week 1-2):
- [ ] Prototype GraphQL endpoint alongside existing REST
- [ ] Set up Apollo Server or GraphQL Yoga as Vite plugin
- [ ] Define minimal schema for SystemMetrics type
- [ ] Measure query performance vs REST equivalent

**Do Next** (Week 3-4):
- [ ] Implement DataLoader for N+1 prevention
- [ ] Add query complexity analysis
- [ ] Create frontend PoC with Apollo Client
- [ ] Document hybrid architecture decision (ADR)

**Ask** (Decisions needed):
- [ ] Training budget for GraphQL?
- [ ] Timeline for full migration if successful?
- [ ] Are external clients (non-TypeScript) a requirement?

### Section 4: Recommendation

**Primary Path**: Hybrid REST + GraphQL Gateway

```
Phase 1: Add GraphQL alongside REST (2 weeks)
  -> Single endpoint for complex queries
  -> REST unchanged for CRUD operations

Phase 2: Expand GraphQL coverage (4 weeks)
  -> Migrate dashboard-type views
  -> Add subscriptions for real-time

Phase 3: Evaluate full migration (decision point)
  -> If GraphQL used 80%+ of queries -> consider full migration
  -> Otherwise -> maintain hybrid
```

**Risk Mitigation**:
1. Query complexity limits: max depth 10, max complexity 1000
2. Persisted queries for production
3. Monitoring with Apollo Studio or Grafana
4. Fallback to REST always available

---

## Artifacts Generated

| File | Path |
|------|------|
| This Report | `.claude/skills/mais-brainstorming-workspace/iteration-1/eval-1/with_skill/outputs/result.md` |

---

*Brainstorming v3.1 - MAIS+ Framework*
*Deep Thinking + 6 Contrasted Options + Actionable Output*

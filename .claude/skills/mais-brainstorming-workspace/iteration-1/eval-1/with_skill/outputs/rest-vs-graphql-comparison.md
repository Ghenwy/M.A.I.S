# REST vs GraphQL API Architecture Comparison

**Date**: 2026-03-09
**Method**: SCAMPER (architecture redesign decision)
**Project**: MAIS+ Framework WebOS Dashboard
**Current State**: REST API with 15 endpoints, moderate complexity, JSON responses

---

## PHASE 0: Context Analysis

### Project State
- **Recent commits**: Enterprise hardening (op-arch-35), dashboard health fixes, verification scripts
- **Current API**: REST-based serving system metrics, settings, and terminal WebSocket
- **Tech Stack**: Node.js 18+, TypeScript, Express/Vite middleware, zod validation
- **Complexity**: 15 endpoints, JSON responses, moderate data relationships

### Problem Identified
- **Current pain points**: Over-fetching/under-fetching data, multiple round trips for related resources
- **Team motivation**: Better flexibility, reduced payload sizes, single-request queries
- **Constraints**: Existing REST clients, middleware infrastructure, team learning curve

### Technical Context
- **Existing endpoints**: System info, metrics, settings persistence, WebSocket terminal
- **Middleware layer**: Logging, correlation, health checks already implemented
- **Validation**: zod schemas in place for request/response validation
- **MAIS+ alignment**: Quality gates, enterprise hardening requirements

---

## PHASE 1: Method Selection - SCAMPER

**Selected Method**: SCAMPER (Substitute, Combine, Adapt, Modify, Put to other use, Eliminate, Reverse)

**Rationale**: This is an architecture redesign decision requiring exploration of multiple alternatives (SCAMPER provides 7 distinct approaches for comprehensive coverage).

---

## PHASE 2: Generated Ideas (7 Approaches)

### 1. Substitute REST with GraphQL (Full Migration)

**Concept**: Replace entire REST API with GraphQL federation architecture

**Why**: Eliminates over-fetching, enables precise queries, single endpoint for all operations

**Implementation**:
- **Step 1**: Install Apollo Server or GraphQL Yoga, define schema for all 15 endpoints
- **Step 2**: Create GraphQL resolvers mapping existing business logic
- **Step 3**: Implement DataLoader for batching N+1 queries
- **Step 4**: Add persisted queries for performance optimization
- **Step 5**: Migrate clients gradually using Apollo Client or urql

**Improvements**:
- **Payload size**: 40-60% reduction (clients request exactly what they need)
- **Round trips**: 3-4 requests → 1 query for complex data
- **Type safety**: Schema-first with TypeScript codegen

**Advantages**:
- **Flexibility**: Frontend can evolve independently without backend changes
- **Developer experience**: GraphQL Playground for API exploration
- **Ecosystem**: Strong tooling (Apollo, Relay, codegen)

**Risks | Mitigation**:
- **Complexity spike** → Gradual migration with REST coexistence period (6-12 months)
- **Caching challenges** → Implement CDN-level caching with persisted queries
- **Performance regression** → DataLoader batching + query complexity analysis

**Alternatives**:
- **Apollo Federation**: Microservices-ready vs Monolithic schema
- **GraphQL Yoga**: Lightweight alternative vs Apollo Server

**Feasibility**: 6/10 | **MAIS+ Score**: 72/100

---

### 2. Combine REST + GraphQL (Hybrid Architecture)

**Concept**: Keep critical REST endpoints, add GraphQL layer for complex queries

**Why**: Best of both worlds - REST stability + GraphQL flexibility where needed

**Implementation**:
- **Step 1**: Add GraphQL endpoint alongside existing REST routes
- **Step 2**: Expose read-heavy, complex-relationship operations via GraphQL
- **Step 3**: Keep write operations (POST/PUT/DELETE) as REST for security
- **Step 4**: Implement schema stitching for unified documentation
- **Step 5**: Client uses REST for mutations, GraphQL for queries

**Improvements**:
- **Targeted optimization**: GraphQL only where over-fetching is problematic
- **Risk containment**: REST remains primary for simple CRUD
- **Incremental adoption**: Team learns GraphQL gradually

**Advantages**:
- **Low risk**: Existing REST clients unaffected
- **Performance**: GraphQL for dashboard composite data (system info + metrics + settings)
- **Migration path**: Can expand GraphQL coverage based on demand

**Risks | Mitigation**:
- **Documentation confusion** → Single API gateway with unified docs (Swagger + GraphQL schema)
- **Dual maintenance** → Shared business logic layer, resolvers call existing controllers

**Alternatives**:
- **BFF pattern**: GraphQL as Backend For Frontend vs Gateway aggregation
- **Strangler fig pattern**: Slowly migrate endpoints to GraphQL

**Feasibility**: 8/10 | **MAIS+ Score**: 85/100

---

### 3. Adapt REST with GraphQL Gateway (BFF Pattern)

**Concept**: REST backend unchanged, GraphQL gateway handles frontend queries

**Why**: Zero backend disruption, frontend flexibility, clean separation

**Implementation**:
- **Step 1**: Deploy GraphQL gateway (e.g., Apollo Federation gateway) as middleware
- **Step 2**: Configure gateway to fetch from REST endpoints (RESTDataSource)
- **Step 3**: Define GraphQL schema combining multiple REST responses
- **Step 4**: Implement caching at gateway level
- **Step 5**: Frontend queries gateway only, backend remains REST

**Improvements**:
- **Backend isolation**: No changes to existing REST services
- **Frontend flexibility**: Single GraphQL query for composite data
- **Caching strategy**: Gateway caches REST responses

**Advantages**:
- **Zero backend changes**: Existing 15 endpoints untouched
- **Easy rollback**: Disable gateway if issues arise
- **Separation of concerns**: Frontend team owns gateway schema

**Risks | Mitigation**:
- **Network latency** → Gateway co-located with REST services, same datacenter
- **Debugging complexity** → Distributed tracing (OpenTelemetry) across gateway + REST

**Alternatives**:
- **Stitching**: Direct REST calls vs GraphQL sub-graphs
- **Service mesh**: Istio/Linkerd for routing vs explicit gateway

**Feasibility**: 9/10 | **MAIS+ Score**: 88/100

---

### 4. Modify REST with JSON:API Specification

**Concept**: Enhance REST with JSON:API standard (sparse fieldsets, includes, compound documents)

**Why**: REST familiarity with GraphQL-like querying capabilities

**Implementation**:
- **Step 1**: Refactor responses to JSON:API format (data, relationships, included)
- **Step 2**: Add support for sparse fieldsets (?fields[type]=attr1,attr2)
- **Step 3**: Implement compound documents for side-loading related resources
- **Step 4**: Add filtering, sorting, pagination per JSON:API spec
- **Step 5**: Update clients to use JSON:API client library

**Improvements**:
- **Over-fetching solved**: Clients request specific fields
- **N+1 addressed**: Compound documents for related resources
- **Standardized**: Follows RFC 9100 specification

**Advantages**:
- **No paradigm shift**: Still REST, just enhanced
- **Tooling成熟**: JSON:API libraries for major frameworks
- **Caching native**: Works with HTTP caching out of the box

**Risks | Mitigation**:
- **Response size increase** → Gzip compression + sparse fieldsets by default
- **Learning curve** → JSON:API is verbose, provide client abstractions

**Alternatives**:
- **OData**: Microsoft alternative vs JSON:API
- **HAL**: Hypertext Application Language vs JSON:API

**Feasibility**: 7/10 | **MAIS+ Score**: 75/100

---

### 5. Put REST to Other Use (tRPC for End-to-End Types)

**Concept**: Replace REST with tRPC for end-to-end TypeScript without schemas

**Why**: Zero code generation, perfect TypeScript DX, shared types between frontend/backend

**Implementation**:
- **Step 1**: Install tRPC on backend (router, procedures)
- **Step 2**: Expose tRPC router via Express middleware
- **Step 3**: Replace REST controllers with tRPC procedures
- **Step 4**: Frontend uses tRPC client (auto-completion, type-safe queries)
- **Step 5**: Remove zod validation (tRPC uses schemas internally)

**Improvements**:
- **Type safety**: End-to-end, 100% type coverage
- **Developer velocity**: No schema/codegen, just import procedures
- **Bundle size**: Smaller than GraphQL clients

**Advantages**:
- **No build step**: Types inferred directly from procedures
- **Colocation**: Procedures defined next to business logic
- **Perfect for TypeScript-only stacks**: Like MAIS+ WebOS

**Risks | Mitigation**:
- **TypeScript lock-in** → Acceptable for MAIS+ (TS everywhere)
- **Non-TS clients excluded** → Keep REST endpoint for external integrations

**Alternatives**:
- **ts-rest**: OpenAPI-compatible alternative vs tRPC
- **Legume**: Lightweight RPC vs tRPC

**Feasibility**: 7/10 | **MAIS+ Score**: 80/100

---

### 6. Eliminate Over-Fetching with REST Field Filtering

**Concept**: Minimal REST enhancement - add field filtering to existing endpoints

**Why**: Simplest solution, addresses core pain point, no paradigm shift

**Implementation**:
- **Step 1**: Add `?fields=attr1,attr2` query parameter support
- **Step 2**: Implement field projection in middleware/controller layer
- **Step 3**: Update OpenAPI/Swagger documentation
- **Step 4**: Client libraries default to minimal field sets
- **Step 5**: Monitor payload reduction with analytics

**Improvements**:
- **Over-fetching reduced**: 30-50% payload reduction for most queries
- **Zero disruption**: Backward compatible (default returns all fields)
- **HTTP caching**: Still works perfectly

**Advantages**:
- **Minimal complexity**: ~100 lines of code across controllers
- **Team familiar**: Still REST, no new tools
- **Immediate value**: Deployable in 1-2 weeks

**Risks | Mitigation**:
- **Under-fetching persists** → Add endpoint-specific "include" parameter for common relations
- **Client complexity** → Provide SDK/helper for field construction

**Alternatives**:
- **GraphQL a la carte**: Field filtering vs full query language
- **Google API style**: Partial response via fields parameter

**Feasibility**: 10/10 | **MAIS+ Score**: 82/100

---

### 7. Reverse Thinking (GraphQL as Internal, REST as External)

**Concept**: Use GraphQL internally for microservices, expose REST for external clients

**Why**: Internal flexibility, external stability, security boundary

**Implementation**:
- **Step 1**: Migrate internal services to GraphQL for inter-service communication
- **Step 2**: Expose REST API as facade over GraphQL backend
- **Step 3**: REST endpoints become thin GraphQL queries
- **Step 4**: External clients see stable REST contract
- **Step 5**: Internal teams can evolve schema freely

**Improvements**:
- **Internal velocity**: GraphQL for rapid microservice development
- **External stability**: REST versioned API for third parties
- **Security**: REST API enforces rate limiting, authentication

**Advantages**:
- **Best of both**: GraphQL internally, REST externally
- **No external migration**: Existing integrations unaffected
- **Architecture flexibility**: Microservices can evolve independently

**Risks | Mitigation**:
- **Dual paradigm** → Clear documentation: internal vs external API
- **Debugging complexity** → Request tracing across REST → GraphQL layers

**Alternatives**:
- **gRPC internally**: Protocol buffers vs GraphQL
- **Event-driven**: Async messaging vs synchronous GraphQL

**Feasibility**: 6/10 | **MAIS+ Score**: 68/100

---

## PHASE 3: Ranking and Comparison

| Idea | Feasibility (30%) | Impact (40%) | Unique (15%) | MAIS+ Fit (15%) | Total Score |
|------|-------------------|--------------|--------------|-----------------|-------------|
| 3. GraphQL Gateway (BFF) | 9/10 | High | Yes | High | **88/100** |
| 2. Hybrid REST + GraphQL | 8/10 | High | Yes | High | **85/100** |
| 6. REST Field Filtering | 10/10 | Medium | No | High | **82/100** |
| 5. tRPC End-to-End | 7/10 | High | Yes | Medium | **80/100** |
| 4. JSON:API Enhanced | 7/10 | Medium | Yes | Medium | **75/100** |
| 1. Full GraphQL Migration | 6/10 | High | No | Medium | **72/100** |
| 7. GraphQL Internal | 6/10 | Low | Yes | Low | **68/100** |

### Winner: **Idea 3 - GraphQL Gateway (BFF Pattern)**

**Justification**:
- **Highest feasibility (9/10)**: Zero backend changes, gateway-only deployment
- **High impact**: Solves over-fetching for complex dashboard queries
- **Low risk**: Easy rollback, existing REST endpoints untouched
- **MAIS+ alignment**: Clean architecture, separation of concerns, incremental adoption

### Runner-up: **Idea 2 - Hybrid REST + GraphQL (85/100)**

**When to choose**: If team wants direct GraphQL implementation (no gateway abstraction)

---

## PHASE 4: Mind Map Visualization

```mermaid
mindmap
  root(([REST vs GraphQL<br/>API Architecture]))
    ["1. Full GraphQL Migration"]
      ["Replace all 15 endpoints"]
      ["Apollo Server + DataLoader"]
      ["6-12 month migration"]
      ["Risk: Complexity spike"]
    ["2. Hybrid REST + GraphQL"]
      ["GraphQL for complex queries"]
      ["REST for writes/mutations"]
      ["Gradual team learning"]
      ["Risk: Dual maintenance"]
    ["3. GraphQL Gateway (BFF)"]
      ["REST backend unchanged"]
      ["Gateway fetches from REST"]
      ["Frontend uses GraphQL"]
      ["Risk: Network latency"]
    ["4. JSON:API Enhanced REST"]
      ["Add sparse fieldsets"]
      ["Compound documents"]
      ["Standardized (RFC 9100)"]
      ["Risk: Verbose responses"]
    ["5. tRPC End-to-End Types"]
      ["TypeScript-only stack"]
      ["Zero code generation"]
      ["Procedures instead of endpoints"]
      ["Risk: TS lock-in"]
    ["6. REST Field Filtering"]
      ["Add ?fields parameter"]
      ["Minimal code change"]
      ["1-2 week deployment"]
      ["Risk: Under-fetching remains"]
    ["7. GraphQL Internal"]
      ["Internal microservices"]
      ["REST facade externally"]
      ["Security boundary"]
      ["Risk: Dual paradigm"]

    classDef winner fill:#1E90FF,stroke:#0B0B45,color:#fff,stroke-width:3px
    classDef runnerup fill:#32CD32,stroke:#0B0B45,color:#fff,stroke-width:2px
    class 3 winner
    class 2 runnerup
```

---

## PHASE 5: Structured Comparison Table

| Dimension | REST (Current) | GraphQL | GraphQL Gateway (BFF) | Hybrid | JSON:API | tRPC | Field Filtering |
|-----------|----------------|---------|----------------------|--------|----------|------|-----------------|
| **Payload Optimization** | Over-fetching common | Precise queries | Precise for frontend | Precise for reads | Sparse fieldsets | N/A (procedures) | Selective fields |
| **Round Trips** | 3-4 for composite | 1 query | 1 query | 1 for reads | 1 with includes | 1 per procedure | Same as REST |
| **Learning Curve** | Low (familiar) | High (schema, resolvers) | Medium (gateway + REST) | Medium | Medium | Low (TS only) | Minimal |
| **Caching** | HTTP native (CDN-friendly) | Requires persisted queries | HTTP + gateway cache | HTTP + query cache | HTTP native | Custom | HTTP native |
| **Type Safety** | Manual (zod) | Schema + codegen | Schema + codegen | Schema + codegen | Manual | End-to-end TS | Manual |
| **Migration Effort** | N/A | 6-12 months | 2-3 months | 3-6 months | 2-3 months | 3-4 months | 1-2 weeks |
| **Client Flexibility** | Versioned endpoints | Self-serve queries | Self-serve queries | Mixed | Field selection | Procedure library | Limited |
| **Security** | Per-endpoint rules | Query complexity limits | Rate limiting (REST) | Mixed | Per-endpoint | Per-procedure | Per-endpoint |
| **Tooling** | Swagger/OpenAPI | Apollo, Relay | Gateway + REST | Both | JSON:API libs | tRPC | Custom |
| **MAIS+ Fit** | Current state | Complex | **High** | High | Medium | Medium | High |
| **Risk Level** | Low | High | Medium | Medium | Low | Medium | Very Low |

---

## PHASE 6: Next Steps

### Do Now (Immediate Actions)

1. **Prototype GraphQL Gateway** (2-week spike)
   - Deploy Apollo Gateway as Vite plugin
   - Implement RESTDataSource for system metrics endpoint
   - Build sample dashboard query combining 3 REST calls
   - Measure payload reduction vs current REST

2. **Benchmark Current Pain Points**
   - Log current API response sizes for dashboard queries
   - Count round trips for typical dashboard load
   - Identify top 5 over-fetching endpoints

3. **Team Skills Assessment**
   - GraphQL training for 2-3 team members
   - Evaluate Apollo Federation vs GraphQL Yoga
   - Review tRPC as TypeScript-native alternative

### Do Next (Required Research)

1. **Technical Decision Document**
   - Compare Apollo Federation vs GraphQL Yoga vs tRPC
   - Cost-benefit analysis of gateway vs hybrid approach
   - Migration roadmap with milestones

2. **Proof of Concept**
   - Implement GraphQL Gateway for /api/system/* endpoints
   - Build dashboard widget using GraphQL queries
   - Performance testing: load time, bundle size, memory

3. **Client Migration Strategy**
   - Evaluate Apollo Client vs urql vs GraphQL Tada
   - Plan gradual migration (one widget at a time)
   - Define success metrics (KB saved, ms improved)

### Ask (Pending Decisions)

1. **Architecture Scope**
   - Should GraphQL cover all 15 endpoints or only dashboard-critical ones?
   - Is external API compatibility required (third-party integrations)?

2. **Team Resources**
   - Who owns GraphQL schema evolution?
   - Budget for GraphQL tooling (Apollo Studio, GraphManager)?

3. **Timeline Constraints**
   - Is API refactoring blocked on dashboard hardening (op-arch-35)?
   - Target go-live date for GraphQL gateway?

---

## Error Code Prevention

| Code | Prevention | Status |
|------|------------|--------|
| BRAIN-MISSING-GOAL | Objective defined: Compare REST vs GraphQL | PASS |
| BRAIN-SCOPE-AMBIGUOUS | Scope clear: 15 endpoints, moderate complexity | PASS |
| BRAIN-NO-ALTERNATIVES | 7 ideas generated (SCAMPER method) | PASS |

---

## References

- **GraphQL Best Practices**: https://graphql.org/learn/best-practices/
- **JSON:API Specification**: https://jsonapi.org/
- **tRPC Documentation**: https://trpc.io/docs
- **Apollo Federation**: https://www.apollographql.com/docs/federation/
- **REST Field Filtering**: Google API Partial Response

---

*Brainstorming v3.2 - MAIS+ Framework | REST vs GraphQL Architecture Decision*
*Method: SCAMPER | 7 Ideas Analyzed | Winner: GraphQL Gateway (BFF Pattern) - 88/100*

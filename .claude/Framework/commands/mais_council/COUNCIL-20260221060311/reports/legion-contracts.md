# Legion 1 - Contract Verification Report

**Date**: 2026-02-21
**Agent**: mais_z_legion1
**Task**: C4 - Contract Verification (Type contracts and interfaces)
**Scope**: pokedex-javier project type system analysis

---

## Executive Summary

Overall Status: **WARN**

The codebase demonstrates strong TypeScript practices with branded types, discriminated unions, and comprehensive type definitions. However, there are several contract inconsistencies and potential type safety issues that should be addressed.

---

## Findings

### 1. [MEDIUM] Inconsistent Branded Type Usage

**Location**: `src/types/pokemon.ts` vs `src/lib/battle/BattleAdapter.ts`

**Issue**: While `PokemonId` is defined as a branded type (`Brand<number, 'PokemonId'>`), it's not consistently enforced throughout the codebase. In `BattleAdapter.ts`, line 501, the code directly assigns `pokemon.id` without proper type assertion or validation:

```typescript
return {
  id: pokemon.id,  // Should use branded type assertion
  // ...
};
```

**Impact**: Medium - Type safety is weakened when branded types are bypassed.

**Recommendation**: Use factory functions consistently:
```typescript
id: createPokemonId(pokemon.id)  // or validate with isPokemonId()
```

---

### 2. [LOW] Optional Chaining on Non-Nullable Fields

**Location**: `src/components/battle/BattleHUD.tsx`, lines 25-26

**Issue**: The code uses optional chaining for `playerTeam?.pokemon` and `opponentTeam?.pokemon`, but according to `BattleState` in `battle.ts`, `playerTeam` and `opponentTeam` can be `null`. However, after initialization checks, these should be non-null.

```typescript
const playerActive = playerTeam?.pokemon[playerTeam.activeIndex];
const opponentActive = opponentTeam?.pokemon[opponentTeam.activeIndex];
```

**Impact**: Low - Defensive programming but may hide actual null cases.

**Recommendation**: Use explicit null checks or non-null assertions after validation:
```typescript
if (!playerTeam || !opponentTeam) {
  throw new Error('Teams not initialized');
}
const playerActive = playerTeam.pokemon[playerTeam.activeIndex];
```

---

### 3. [HIGH] Missing Runtime Validation for Branded Types

**Location**: `src/types/pokemon.ts`, lines 327-346

**Issue**: Factory functions `createPokemonId` and `createPokemonName` throw errors, but there's no guarantee that code uses these factories. The branded types can be bypassed with type assertions:

```typescript
const id = 9999 as PokemonId;  // Bypasses validation (invalid ID > 1025)
```

**Impact**: High - Branded types provide compile-time safety but no runtime guarantees.

**Recommendation**: Consider using opaque types or a class-based approach with private constructors. Add runtime validation at API boundaries.

---

### 4. [MEDIUM] PokemonType Slot Type Inconsistency

**Location**: `src/types/pokemon.ts` vs `src/types/battle.ts`

**Issue**: In `pokemon.ts`, `PokemonTypeSlot` has `slot: 1 | 2`, but when converting to `BattlePokemon` in `BattleAdapter.ts` (line 505), the code extracts just the type:

```typescript
types: pokemon.types.map((t) => t.type),  // Loses slot information
```

**Impact**: Medium - Loss of semantic information about primary vs secondary type.

**Recommendation**: Preserve slot information in battle types or document why it's intentionally omitted.

---

### 5. [LOW] Discriminated Union Property Access Pattern

**Location**: `src/components/battle/BattleHUD.tsx`, line 21

**Issue**: The code accesses `phase.phase` instead of using proper discriminated union narrowing:

```typescript
const isPlayerTurn = phase.phase === 'turn-select';
const isAnimating = phase.phase === 'animating' || phase.phase === 'executing';
```

**Impact**: Low - Code works but doesn't leverage TypeScript's exhaustiveness checking.

**Recommendation**: Use discriminated union pattern:
```typescript
// Better: Use type guards
const isPlayerTurn = state.phase.phase === 'turn-select';
switch (state.phase.phase) {
  case 'turn-select':
    // TypeScript knows exact shape
    break;
  // ...
}
```

---

### 6. [MEDIUM] API Response Type Contract Mismatch

**Location**: `src/lib/api/pokeapi-client.ts` vs `src/types/pokemon.ts`

**Issue**: `PokeAPIPokemon` interface (lines 165-194) has `sprites` as optional/nullable in some fields:
```typescript
sprites: {
  front_default: string | null;  // Can be null
  // ...
};
```

But `PokemonSprites` interface (lines 95-108) defines all fields as required strings. The adapter must handle this null case, but there's no explicit handling documented.

**Impact**: Medium - Runtime errors possible if API returns null sprites.

**Recommendation**: Add explicit null checks in normalization logic:
```typescript
frontStatic: apiResponse.sprites.front_default ?? '/fallback.png',
```

---

### 7. [LOW] Missing Readonly Modifier in Some Interfaces

**Location**: Various type definitions

**Issue**: Some interfaces use `readonly` consistently (good practice in MAIS+), but `BattleAdapter` class properties (lines 79-84) don't use readonly for properties that shouldn't be reassigned:

```typescript
private currentTurn: number = 0;
private playerTeam: BattleTeam | null = null;
```

**Impact**: Low - Internal implementation detail, but inconsistent with domain types.

**Recommendation**: Use `readonly private` for properties that are only modified through specific methods.

---

### 8. [CRITICAL] BattleEvent Type Incompleteness

**Location**: `src/types/battle.ts`, lines 158-172

**Issue**: The `BattleEvent` discriminated union is missing `move-failed` event properties. Line 169 defines:
```typescript
| { readonly type: 'move-failed'; readonly reason: 'missed' | 'protected' | 'immune' | 'no-pp' }
```

But in `BattleHUD.tsx` EventMessage component (line 170), it handles this case without accessing any properties:
```typescript
case 'move-failed':
  return <span>The attack missed!</span>;
```

This suggests the event may need additional properties (like which move failed, which trainer).

**Impact**: Critical - Incomplete event type contracts limit debugging and UI feedback.

**Recommendation**: Extend `move-failed` event type:
```typescript
| { readonly type: 'move-failed'; readonly trainer: 'player' | 'opponent'; readonly reason: 'missed' | 'protected' | 'immune' | 'no-pp'; readonly move?: BattleMove }
```

---

## Severity Summary

| Severity | Count | Issues |
|----------|-------|--------|
| CRITICAL | 1 | BattleEvent type incompleteness |
| HIGH | 1 | Missing runtime validation for branded types |
| MEDIUM | 3 | Branded type inconsistency, PokemonTypeSlot loss, API null handling |
| LOW | 3 | Optional chaining, discriminated union access, readonly modifiers |

---

## Files Checked

| File | Lines Analyzed | Status |
|------|----------------|--------|
| `src/types/pokemon.ts` | 373 | OK - Strong branded types and type guards |
| `src/types/battle.ts` | 403 | WARN - BattleEvent needs extension |
| `src/lib/api/pokeapi-client.ts` | 441 | OK - Good error handling, needs null doc |
| `src/lib/battle/BattleAdapter.ts` | 591 | WARN - Branded type bypass, slot info loss |
| `src/components/pokedex/PokedexGrid.tsx` | 140 | OK - Proper prop types, readonly arrays |
| `src/components/battle/BattleHUD.tsx` | 185 | OK - Good type imports, minor improvements |

---

## Positive Findings

1. **Excellent Branded Type Implementation**: `PokemonId` and `PokemonName` use proper brand patterns
2. **Comprehensive Type Guards**: `isPokemonType`, `isPokemonId`, `isSuccess`, `isFailure`
3. **Factory Functions**: `createPokemonId`, `createPokemonName` with validation
4. **Discriminated Unions**: `BattlePhase`, `BattleEvent`, `BattleAction` use proper discriminated unions
5. **Result Pattern**: `ApiResult<T, E>` follows functional error handling patterns
6. **Readonly Collections**: Proper use of `readonly` modifiers on arrays
7. **Type Imports**: Consistent use of `type` keyword for imports

---

## Type Safety Score

| Category | Score | Notes |
|----------|-------|-------|
| Branded Types | 7/10 | Good definition, inconsistent usage |
| Discriminated Unions | 9/10 | Excellent implementation, minor access pattern issues |
| Type Guards | 10/10 | Comprehensive and well-implemented |
| API Contracts | 6/10 | Needs null handling documentation |
| Props Interfaces | 9/10 | Clean, well-typed components |
| Factory Functions | 8/10 | Good validation, needs enforcement |

**Overall**: **8.2/10** - Strong TypeScript practices with room for improvement

---

## Recommendations Priority

### P0 (Critical)
1. Extend `BattleEvent` `move-failed` type with trainer and move information

### P1 (High)
2. Add runtime validation enforcement for branded types at API boundaries
3. Document null handling in API response normalization

### P2 (Medium)
4. Use factory functions consistently instead of direct type assertions
5. Preserve PokemonTypeSlot information in battle types or document omission
6. Add explicit null checks in sprite normalization

### P3 (Low)
7. Refine discriminated union access patterns for exhaustiveness
8. Add readonly modifiers to internal class properties
9. Review optional chaining usage for null safety strategy

---

## Status

**WARN** - The codebase has strong foundational TypeScript practices with branded types, discriminated unions, and comprehensive type definitions. However, inconsistent usage of branded types and incomplete event type contracts prevent a full OK status. Address P0 and P1 issues for production readiness.

---

**Report Generated**: 2026-02-21
**Agent**: mais_z_legion1
**Council ID**: COUNCIL-20260221060311

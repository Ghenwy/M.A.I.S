# SUCCESS_CRITERIA Template - PoC

**Scope**: PoC (Proof of Concept)
**Max Time IA**: 2.5h (150 min)
**Coverage**: 40% min, foco 60% en core

---

## Gates Obligatorios

### GATE_INIT
```yaml
command: npm install
expected: exit_code=0
timeout_sec: 120
retry: 1
```

### GATE_BUILD
```yaml
command: npm run build
expected: exit_code=0
timeout_sec: 60
retry: 1
```

### GATE_LINT
```yaml
command: npm run lint
expected: exit_code=0
timeout_sec: 30
retry: 0
```

### GATE_SMOKE
```yaml
command: npm run test -- --testPathPattern=smoke
expected: exit_code=0
timeout_sec: 30
retry: 1
artifacts: []
```

### GATE_TEST (Core)
```yaml
command: npm run test -- --coverage --testPathPattern=core
expected: exit_code=0 AND coverage>=40
timeout_sec: 60
retry: 1
artifacts:
  - coverage/lcov.info
```

---

## Validacion Adicional

- Sin errores graves en consola
- Flujo principal funcional
- No over-engineering

---

*MAIS+ Framework v10.2.2 | PoC Template*

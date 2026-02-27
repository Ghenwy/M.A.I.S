# SUCCESS_CRITERIA Template - MVP+

**Scope**: MVP+ (Beta Cerrada)
**Max Time IA**: 8.3h (500 min)
**Coverage**: 40% min, foco 60% en core

---

## Gates Obligatorios (incluye MVP + E2E + VISUAL)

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
```

### GATE_UNIT
```yaml
command: npm run test -- --coverage --testPathPattern=unit
expected: exit_code=0 AND coverage>=40
timeout_sec: 90
retry: 1
artifacts:
  - coverage/lcov.info
```

### GATE_FUNC
```yaml
command: npm run test -- --testPathPattern=func
expected: exit_code=0
timeout_sec: 60
retry: 1
```

### GATE_E2E
```yaml
command: npm run test:e2e
expected: exit_code=0
timeout_sec: 180
retry: 1
artifacts:
  - e2e-results/
  - playwright-report/
```

### GATE_VISUAL (si hay UI)
```yaml
command: npm run test:visual
expected: exit_code=0
timeout_sec: 120
retry: 0
artifacts:
  - visual-screenshots/
```

---

## Validacion Adicional

- Beta funcional con feedback de usuarios
- Version casi final para alcance definido
- E2E de flujos principales

---

*MAIS+ Framework v10.1.0 | MVP+ Template*

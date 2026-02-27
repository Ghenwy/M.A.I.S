# SUCCESS_CRITERIA Template - Enterprise

**Scope**: Enterprise
**Max Time IA**: 50h (3000 min)
**Coverage**: 40% min, foco 60% global

---

## Gates Obligatorios (igual Production + cobertura global)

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
artifacts:
  - dist/
  - build/
```

### GATE_LINT
```yaml
command: npm run lint
expected: exit_code=0
timeout_sec: 30
retry: 0
```

### GATE_TYPES (TypeScript)
```yaml
command: npx tsc --noEmit
expected: exit_code=0
timeout_sec: 60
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
timeout_sec: 120
retry: 1
artifacts:
  - coverage/lcov.info
```

### GATE_FUNC
```yaml
command: npm run test -- --testPathPattern=func
expected: exit_code=0
timeout_sec: 90
retry: 1
```

### GATE_INTEGRATION
```yaml
command: npm run test -- --testPathPattern=integration
expected: exit_code=0
timeout_sec: 180
retry: 1
```

### GATE_E2E
```yaml
command: npm run test:e2e
expected: exit_code=0
timeout_sec: 300
retry: 1
artifacts:
  - e2e-results/
  - playwright-report/
```

### GATE_VISUAL
```yaml
command: npm run test:visual
expected: exit_code=0
timeout_sec: 120
retry: 0
artifacts:
  - visual-screenshots/
```

### GATE_A11Y
```yaml
command: npm run test:a11y
expected: exit_code=0
timeout_sec: 60
retry: 0
artifacts:
  - a11y-report.json
```

### GATE_SEC
```yaml
command: npm audit --audit-level=moderate
expected: exit_code=0
timeout_sec: 60
retry: 0
```

### GATE_LOG
```yaml
command: npm run validate:logs
expected: exit_code=0
timeout_sec: 30
retry: 0
```

### GATE_MANUAL
```yaml
command: echo "Enterprise validation required"
expected: exit_code=0
timeout_sec: 5
retry: 0
notes: "Code review + QA + Security review + Stakeholder approval"
```

---

## Validacion Adicional

- TODO el alcance definido, no solo happy path
- Todas las secciones/funciones completas
- Seguridad robusta
- Rendimiento solvente
- Compliance segun industria

---

*MAIS+ Framework v10.2.2 | Enterprise Template*

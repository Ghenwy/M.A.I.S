# SUCCESS_CRITERIA Template - Production

**Scope**: Production
**Max Time IA**: 20h (1200 min)
**Coverage**: 40% min, foco 60% en alcance definido

---

## Gates Obligatorios (incluye MVP+ + MANUAL + LOG + A11Y)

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

### GATE_VISUAL
```yaml
command: npm run test:visual
expected: exit_code=0
timeout_sec: 120
retry: 0
artifacts:
  - visual-screenshots/
```

### GATE_A11Y (si hay UI)
```yaml
command: npm run test:a11y
expected: exit_code=0
timeout_sec: 60
retry: 0
artifacts:
  - a11y-report.json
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
command: echo "Manual validation required"
expected: exit_code=0
timeout_sec: 5
retry: 0
notes: "Code review + QA manual obligatorio"
```

---

## Validacion Adicional

- Errores tratados
- Vacios controlados
- Estados decentes
- Recuperacion basica
- Listo para usuarios reales

---

*MAIS+ Framework v10.3.2 | Production Template*

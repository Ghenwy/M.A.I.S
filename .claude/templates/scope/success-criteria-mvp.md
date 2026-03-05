# SUCCESS_CRITERIA Template - MVP

**Scope**: MVP (Minimum Viable Product)
**Max Time IA**: 5h (300 min)
**Coverage**: 40% min, foco 60% en modulos afectados

---

## Gates Obligatorios (incluye PoC + UNIT criticos)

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

### GATE_UNIT (Modulos Criticos)
```yaml
command: npm run test -- --coverage --testPathPattern="(auth|core|api)"
expected: exit_code=0 AND coverage>=40
timeout_sec: 90
retry: 1
artifacts:
  - coverage/lcov.info
```

### GATE_FUNC (Flujos Clave)
```yaml
command: npm run test -- --testPathPattern=func
expected: exit_code=0
timeout_sec: 60
retry: 1
```

---

## Validacion Adicional

- Todos los flujos principales funcionales
- Usuario real puede usar el producto
- No "juguete roto"

---

*MAIS+ Framework v10.3.2 | MVP Template*

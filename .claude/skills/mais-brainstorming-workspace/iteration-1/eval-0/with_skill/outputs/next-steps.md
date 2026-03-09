# Next Steps - Onboarding Improvement

**Generated**: 2026-03-09
**Winner**: Auto-detection con Preview Visual (Score: 89/100)
**Secondary**: Skeleton Loader Progresivo (Score: 82/100)

---

## Recommended Strategy

**Hybrid Approach**: Auto-detection + Skeleton Loader

Combina las dos mejores ideas para maximizar impacto y UX:
1. Mostrar skeleton mientras detecta idioma (100-200ms)
2. Reveal en idioma detectado con animacion suave
3. Boton sutil de cambio si deteccion incorrecta

**Expected Impact**:
- Reduccion de drop-off en Step 2: de 40% a <15%
- Tiempo en step: de TBD a <2 segundos
- Completacion general: de 60% a >80%

---

## Do Now (Inmediato - Semana 1)

### Technical Implementation

- [ ] **Implementar deteccion automatica de idioma**
  - Leer `navigator.language` / `navigator.userLanguage`
  - Map a idiomas soportados (en, es, fr, de, pt, it)
  - Fallback a ingles si no soportado
  - **Effort**: 2-4 horas
  - **Owner**: Frontend dev

- [ ] **Crear componente de preview/confirmacion visual**
  - UI preview en idioma detectado
  - Boton "Change language" accesible
  - Transicion suave al aplicar idioma
  - **Effort**: 4-6 horas
  - **Owner**: Frontend dev + Designer

- [ ] **Persistir preferencia de idioma**
  - Guardar en localStorage/cookie
  - Sincronizar con backend si usuario logueado
  - **Effort**: 1-2 horas
  - **Owner**: Frontend dev

### A/B Test Setup

- [ ] **Configurar test A/B**
  - Variante control: Step actual de seleccion manual
  - Variante treatment: Auto-detection + preview
  - Split 50/50
  - **Effort**: 2-3 horas
  - **Owner**: Data analyst + Frontend dev

- [ ] **Implementar tracking de eventos**
  - `onboarding_step_2_viewed`
  - `onboarding_step_2_completed`
  - `onboarding_step_2_time_spent`
  - `language_changed`
  - `onboarding_completed`
  - **Effort**: 1-2 horas
  - **Owner**: Data analyst

---

## Do Next (Proxima Iteracion - Semana 2-4)

### Skeleton Loader Implementation

- [ ] **Design skeleton component**
  - Placeholder visual del contenido
  - Animacion de shimmer
  - Transicion a contenido real
  - **Effort**: 2-3 horas (design) + 3-4 horas (dev)
  - **Owner**: Designer + Frontend dev

- [ ] **Integrar skeleton con auto-detection**
  - Mostrar skeleton durante deteccion (100-200ms)
  - Reveal con fade-in
  - Timeout de 500ms para evitar flashes
  - **Effort**: 2-3 horas
  - **Owner**: Frontend dev

### Analytics & Metrics

- [ ] **Implementar dashboard de metricas**
  - Funnel de onboarding por variante
  - Drop-off rate por step
  - Tiempo promedio por step
  - Language change rate
  - **Effort**: 4-6 horas
  - **Owner**: Data analyst

- [ ] **Definir KPIs de exito**
  - Target drop-off Step 2: <15% (desde 40%)
  - Target completacion general: >80% (desde 60%)
  - Target language change: <10%
  - Target time on Step 2: <3s
  - **Effort**: 1-2 horas
  - **Owner**: Product manager

### Session Recording

- [ ] **Configurar session recording (Hotjar/FullStory)**
  - Grabar sesiones de onboarding
  - Identificar pain points adicionales
  - Heatmaps de clicks
  - **Effort**: 1-2 horas
  - **Owner**: Product manager

---

## Ask (Decisiones Pendientes)

### Product Decisions

- [ ] **Confirmar recursos de diseno**
  - Designer disponible para preview visual?
  - Tiempo estimado: 2-4 horas
  - **Owner**: Product manager
  - **Deadline**: Antes de empezar implementacion

- [ ] **Definir idiomas soportados iniciales**
  - Top 5: en, es, fr, de, pt?
  - Top 10: + it, ja, zh, ru, ar?
  - **Owner**: Product manager + Localization
  - **Deadline**: Antes de implementar deteccion

- [ ] **Definir threshold de A/B test**
  - Statistical significance: 95%?
  - Minimo de usuarios: 1000 por variante?
  - Duracion del test: 2 semanas?
  - **Owner**: Data analyst
  - **Deadline**: Antes de lanzar test

### Technical Decisions

- [ ] **Decidir storage de preferencia**
  - localStorage vs cookie vs backend?
  - Prioridad: localStorage (mas rapido)
  - Sync con backend solo si logueado
  - **Owner**: Frontend lead
  - **Deadline**: Durante implementacion

- [ ] **Definir manejo de edge cases**
  - Usuario sin navigator.language?
  - Idioma no soportado?
  - Deteccion lenta (>500ms)?
  - **Owner**: Frontend dev
  - **Deadline**: Durante implementacion

---

## Implementation Roadmap

### Week 1: MVP Auto-detection

| Day | Task | Owner | Effort |
|-----|------|-------|--------|
| 1-2 | Deteccion automatica + persistencia | Frontend dev | 4h |
| 2-3 | Preview visual + boton cambio | Frontend + Designer | 6h |
| 3-4 | A/B test setup + tracking | Data + Frontend | 4h |
| 4-5 | QA + bug fixes | QA + Frontend | 3h |
| 5 | Deploy a produccion | DevOps | 1h |

**Total Effort**: ~18 horas
**Risk Level**: Low

### Week 2-4: Iterate + Skeleton

| Week | Task | Owner | Effort |
|------|------|-------|--------|
| 2 | Analizar resultados A/B test | Data analyst | 4h |
| 2-3 | Implementar skeleton loader | Frontend + Designer | 8h |
| 3 | Dashboard de metricas | Data analyst | 6h |
| 4 | Session recording + analisis | Product manager | 4h |

**Total Effort**: ~22 horas
**Risk Level**: Low-Medium

---

## Success Criteria

### Quantitative

| Metric | Current | Target | Measurement |
|--------|---------|--------|-------------|
| Step 2 Drop-off | 40% | <15% | Analytics |
| Time on Step 2 | TBD | <3s | Event tracking |
| Language Change Rate | TBD | <10% | Event tracking |
| Onboarding Completion | 60% | >80% | Funnel analysis |
| User Satisfaction | TBD | >4.0/5.0 | NPS/Survey |

### Qualitative

- [ ] Usuarios no reportan confusion en Step 2
- [ ] Session recording muestra fluidez
- [ ] No incremento en support tickets sobre idioma
- [ ] Feedback positivo en user interviews

---

## Risk Mitigation

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Deteccion incorrecta frecuente | Medium | High | Boton prominente de cambio + feedback loop |
| A/B test no muestra mejora | Low | High | Iterar con skeleton loader + progressive disclosure |
| Usuarios extrañan control manual | Low | Medium | Siempre mostrar opcion de cambio |
| Performance degradation | Low | Medium | Timeout de deteccion + fallback rapido |

---

## Dependencies

- **Designer**: Para preview visual y skeleton (2-4 horas)
- **Data Analyst**: Para A/B test y dashboard (6-8 horas)
- **Frontend Dev**: Para implementacion (14-18 horas)
- **QA**: Para testing (3-4 horas)
- **DevOps**: Para deploy (1-2 horas)

**Total Team Effort**: ~34-36 horas

---

## Long-term Considerations

### Phase 2 Enhancements (Post-MVP)

- [ ] ML model para mejorar deteccion de idioma
- [ ] Geo-IP fallback si navigator.language no disponible
- [ ] Soporte para +10 idiomas con contribucion comunitaria
- [ ] A/B testing continuo con optimizacion automatica

### Technical Debt Prevention

- [ ] Documentar logica de deteccion
- [ ] Unit tests para deteccion de idioma
- [ ] Integration tests para A/B test
- [ ] Monitoring de errores en produccion

---

## Communication Plan

### Stakeholders

- **Product Team**: Weekly update on A/B test results
- **Engineering**: Daily standups during implementation
- **Design**: Sync at start of each phase
- **Leadership**: Bi-weekly summary of progress

### Documentation

- [ ] Actualizar PRD con nuevo flujo de onboarding
- [ ] Documentar logica de deteccion en wiki
- [ ] Runbook para troubleshooting de A/B test
- [ ] Post-mortem si issues en produccion

---

*Brainstorming v3.1 - MAIS+ Framework*
*Next Steps - Generated: 2026-03-09*

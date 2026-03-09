# Idea Map - Onboarding Improvement

**Topic**: Reducir 40% drop-off en Step 2 (seleccion de idioma) del onboarding
**Method**: SCAMPER
**Generated**: 2026-03-09

---

## Visual Mind Map

```mermaid
mindmap
  root((Onboarding<br/>Drop-off 40%))
    AutoDetection:::winner[1. Auto-detection + Preview]
      Why1[90%+ usuarios auto-resueltos]
      Why2[Visual confirmation inmediata]
      Why3[Reduce friccion cognitiva]
      Adv1[Elimina decision activa]
      Adv2[Muestra valor inmediato]
      Risk1[Deteccion incorrecta]
      Mit1[Fallback button prominente]
      Feas1[Feasibility: 8/10]
    Skeleton:::secondary[5. Skeleton Progressive Loader]
      Why4[Elimina percepcion de step]
      Why5[UX fluida y moderna]
      Adv3[Perceived performance]
      Adv4[No step percibido]
      Risk2[Flash de idioma incorrecto]
      Mit2[Show skeleton until ready]
      Feas2[Feasibility: 8/10]
    Progressive:::idea[2. Progressive Disclosure Tooltip]
      Why6[Contextual help]
      Why7[Reduce steps]
      Adv5[Donde usuario mira]
      Adv6[No interrumpe flujo]
      Risk3[Tooltip ignorado]
      Mit3[Settings siempre accesible]
      Feas3[Feasibility: 7/10]
    SmartSkip:::idea[7. Smart Skip + A/B Testing]
      Why8[Data-driven iteration]
      Why9[Optimiza para mayoria]
      Adv7[95%+ sin step]
      Adv8[ML improvement]
      Risk4[Complejidad]
      Mit4[MVP threshold fijo]
      Feas4[Feasibility: 6/10]
    DeepLink:::idea[4. Email Deep Link]
      Why10[Decision pre-made]
      Why11[Personalized entry]
      Adv9[Elimina step 100%]
      Adv10[Conversion boost]
      Risk5[Email perdido]
      Mit5[Auto-detection fallback]
      Feas5[Feasibility: 7/10]
    VisualCards:::idea[3. Visual Language Cards]
      Why12[Visual engagement]
      Why13[Intuitive selection]
      Adv11[Reduce carga cognitiva]
      Adv12[Animation engagement]
      Risk6[Too many options]
      Mit6[Top 3 + More button]
      Feas6[Feasibility: 6/10]
    Gamified:::idea[6. Gamified Selection]
      Why14[Emotional engagement]
      Why15[Memorable UX]
      Adv13[Reduce abandonment]
      Adv14[Diferenciacion competitiva]
      Risk7[Childish para B2B]
      Mit7[Toggle modo minimalista]
      Feas7[Feasibility: 5/10]

    classDef winner fill:#1E90FF,stroke:#0B0B45,color:#fff,stroke-width:3px
    classDef secondary fill:#4169E1,stroke:#0B0B45,color:#fff,stroke-width:2px
    classDef idea fill:#0B0B45,stroke:#1E90FF,color:#1E90FF,stroke-width:1px
```

---

## SCAMPER Breakdown

### S - Substitute

**Idea 1: Auto-detection + Preview Visual** (Winner)

Reemplazar step manual con deteccion automatica + confirmacion visual.

| Aspect | Detail |
|--------|--------|
| Substitute que | Seleccion manual de idioma |
| Substitute por | Deteccion automatica + preview |
| Por que | 90%+ usuarios usan navegador en su idioma preferido |

---

### C - Combine

**Idea 2: Progressive Disclosure Tooltip**

Combinar deteccion de idioma con primer punto de contacto del UI.

| Aspect | Detail |
|--------|--------|
| Combine que | Step dedicado de idioma |
| Combine con | Tooltip contextual en primer texto |
| Por que | Elimina step, contexto preciso |

---

### A - Adapt

**Idea 3: Visual Language Cards**

Adaptar patron de cards visuales de productos exitosos (Duolingo, Netflix).

| Aspect | Detail |
|--------|--------|
| Adapt de que | Profile selection de Netflix/Duolingo |
| Adapt como | Cards con flags + preview animation |
| Por que | Visual > textual para seleccion |

---

### M - Modify

**Idea 5: Skeleton Loader Progresivo** (Secondary Winner)

Modificar percepcion del step con skeleton loader que oculta deteccion.

| Aspect | Detail |
|--------|--------|
| Modify que | Tiempo de espera/decision |
| Modify como | Skeleton durante deteccion + reveal instantaneo |
| Por que | Elimina percepcion de step |

---

### P - Put to Other Use

**Idea 4: Deep Link desde Email**

Reutilizar email de bienvenida como mecanismo de seleccion de idioma.

| Aspect | Detail |
|--------|--------|
| Put to other use que | Welcome email |
| Para que | Pre-configurar idioma via link |
| Por que | Decision ya tomada antes de onboarding |

---

### E - Eliminate

**Idea 7: Smart Skip**

Eliminar step para mayoria de usuarios, mostrar solo a casos ambiguos.

| Aspect | Detail |
|--------|--------|
| Eliminate que | Step 2 completo |
| Para quienes | 95%+ usuarios con deteccion confiable |
| Por que | Optimiza funnel |

---

### R - Reverse

**Idea 6: Gamified Selection**

Invertir logica: en lugar de minimizar friccion, hacer friccion agradable.

| Aspect | Detail |
|--------|--------|
| Reverse que | Minimizar friccion |
| Reverse como | Hacer step engaging |
| Por que | Engagement puede superar friccion |

---

## Idea Relationships

```
┌─────────────────────────────────────────────────────────────┐
│                    ONBOARDING IMPROVEMENT                    │
└─────────────────────────────────────────────────────────────┘
                              │
                 ┌────────────┴────────────┐
                 │                         │
          ┌──────▼──────┐          ┌───────▼──────┐
          │   DETECT    │          │   PRESENT    │
          │ AUTOMATICALLY│         │  DIFFERENTLY │
          └──────┬──────┘          └───────┬──────┘
                 │                         │
         ┌───────┼───────┐        ┌────────┼────────┐
         │       │       │        │        │        │
    ┌────▼───┐ ┌─▼──┐ ┌──▼───┐ ┌──▼───┐ ┌──▼───┐ ┌──▼────┐
    │Auto    │ │Skip│ │Smart │ │Visual│ │Gamif│ │Progres│
    │Detect  │ │Step│ │Skip  │ │Cards │ │ied  │ │sive   │
    │+Preview│ │    │ │+A/B  │ │      │ │     │ │Tooltip│
    │(89)    │ │(74)│ │(81)  │ │(68)  │ │(54) │ │(80)   │
    └────────┘ └────┘ └──────┘ └──────┘ └─────┘ └───────┘
         │                              │
         └──────────┬───────────────────┘
                    │
             ┌──────▼──────┐
             │   HYBRID    │
             │ Auto-Detect │
             │   +         │
             │  Skeleton   │
             │  (89+82)    │
             └─────────────┘
```

---

## Impact vs Feasibility Matrix

```
Impact
High │    ★1.Auto-Detect (89)
     │    ★5.Skeleton (82)
     │           ★2.Prog.Disc (80)  ★7.Smart Skip (81)
     │
Med  │                   ★4.Deep Link (69)  ★3.Visual Cards (68)
     │
Low  │                           ★6.Gamified (54)
     │
     └───────────────────────────────────────────────────
           Low       Medium        High        Feasibility

★ Winner = Idea 1 (Auto-detection + Preview)
★ Secondary = Idea 5 (Skeleton Loader)
```

---

## Decision Flow

```mermaid
graph TD
    Start[User enters onboarding] --> Detect{Detect language?}
    Detect -->|Yes| Conf{Confidence > 80%?}
    Detect -->|No| ShowStep[Show Step 2]

    Conf -->|Yes| Apply[Apply language]
    Conf -->|No| ShowStep

    Apply --> ShowPreview[Show preview + Change button]
    ShowPreview --> Correct{User clicks change?}
    Correct -->|No| NextStep[Proceed to Step 3]
    Correct -->|Yes| ShowStep

    ShowStep --> UserSelect[User selects manually]
    UserSelect --> NextStep

    style Detect fill:#1E90FF,color:#fff
    style Apply fill:#1E90FF,color:#fff
    style ShowPreview fill:#4169E1,color:#fff
```

---

## Key Insights

### High-Impact Patterns

1. **Automation > Manual Selection**: Ideas 1, 5, 7 automatizan decision
2. **Visual Confirmation**: Preview reduce incertidumbre (Ideas 1, 3)
3. **Progressive Disclosure**: Mostrar solo cuando necesario (Ideas 2, 7)

### Low-Impact Patterns

1. **Gamification**: Agrega friccion aunque sea agradable (Idea 6)
2. **Complex Visuals**: Cards con animations son costo效益 bajo (Idea 3)

### Technical Feasibility

- **High Feasibility (8/10)**: Ideas 1, 5 (simple JS APIs)
- **Medium Feasibility (6-7/10)**: Ideas 2, 4, 7 (require UX changes)
- **Low Feasibility (5/10)**: Idea 6 (requires design investment)

---

## Recommended Hybrid Approach

```mermaid
graph LR
    A[User loads app] --> B[Show Skeleton]
    B --> C{Detect language<br/>100-200ms}
    C --> D[Reveal UI in<br/>detected language]
    D --> E{User sees<br/>wrong language?}
    E -->|No| F[Proceed to Step 3]
    E -->|Yes| G[Click Change<br/>button]
    G --> H[Select from<br/>language list]
    H --> F

    style A fill:#0B0B45,stroke:#1E90FF,color:#1E90FF
    style B fill:#4169E1,color:#fff
    style D fill:#1E90FF,color:#fff
    style F fill:#1E90FF,color:#fff
```

**Benefits**:
- Combines best of Idea 1 (auto-detection) + Idea 5 (skeleton)
- Elimina percepcion de step para 90%+ usuarios
- Mantiene control para usuarios con deteccion incorrecta
- UX moderna y fluida

---

*Brainstorming v3.1 - MAIS+ Framework*
*Idea Map - Generated: 2026-03-09*

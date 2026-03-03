# Project Defaults — mais-gitlab-actions

## Proyecto Canonico

> Todos los issues de Cloud Manager se crean SIEMPRE en este proyecto salvo indicacion explicita.

```
Proyecto:  cloudmanager/management
ID:        50
URL:       https://gitlab.nexica.com/cloudmanager/management
Branch:    master
```

---

## Boards Activos (VERIFIED 2026-02-27)

| ID | Nombre | Notas |
|----|--------|-------|
| 1  | Default | board general |
| 19 | mantenimiento | |
| 22 | Cienaga de CM | |
| 25 | Facturacion | |
| 27 | Dev Ops | |
| 30 | Storage Grid - S3 | |
| 67 | RedHat Licenses | |
| 71 | Integracion Zerto | board para issues Zerto |
| 72 | Anadir Catalogo | |
| 73 | IA - Alia Models | |
| 74 | Veeam Backup Historic | |

---

## Labels por Board — Patron Obligatorio

Esquema de nombrado canonico:

```
Todo <NombreBoard>              <- columna entrada (asignar al crear issue)
Doing <NombreBoard>             <- columna en progreso
Validation Ready <NombreBoard>  <- columna pendiente de validacion
Validation Test <NombreBoard>   <- columna en validacion
<NombreBoard>                   <- label identificador del board (asignar al crear issue)
```

**Al crear un issue en un board, SIEMPRE asignar estas dos labels:**
1. `Todo <NombreBoard>` - indica columna inicial
2. `<NombreBoard>` - identifica el board

**Antes de crear un issue en un board:**
1. Buscar labels existentes: `GET /projects/50/labels?search=<NombreBoard>`
2. Verificar que existen las 5 labels del patron
3. Si no existen, crearlas antes de crear el issue

### Labels Board "Integracion Zerto" (VERIFIED 2026-02-27)

| ID  | Label | Color | Uso |
|-----|-------|-------|-----|
| 162 | Todo Integracion Zerto | #ed9121 | Asignar al crear issue |
| 166 | Doing Integracion Zerto | #009966 | En progreso |
| 165 | Validation Ready Integracion Zerto | #6699cc | Pendiente validacion |
| 164 | Validation Test Integracion Zerto | #dc143c | En validacion |
| 163 | Integracion Zerto | #330066 | Asignar al crear issue |

---

## Milestones Activas (VERIFIED 2026-02-27)

| ID  | iid | Titulo | Estado |
|-----|-----|--------|--------|
| 150 | 150 | Sprint 2025-Q1 | active |
| 151 | 151 | Sprint 2025-Q2 - Bug Fixes | active |
| 152 | 152 | Sprint 2026-Q1 - Next Generation | active |
| 24  | 24  | Integracion Zerto | active |
| 148 | 148 | Implementacion de redireccion de llamadas por entorno | active |

---

## Milestone + Board Creation Protocol (MANDATORY)

> Cuando se crea una Milestone nueva, SIEMPRE se debe crear el Board asociado con sus listas y labels canonicas.

### Pasos (ejecutar en orden)

```
1. Crear Milestone
   POST /projects/50/milestones
   body: { "title": "<NombreBoard>" }
   -> guardar milestone_id

2. Crear 5 Labels canonicas (si no existen)
   POST /projects/50/labels
   body: { "name": "<label>", "color": "<color>" }

   Label                          Color
   -----------------------------------------------
   <NombreBoard>                  #330066
   Todo <NombreBoard>             #ed9121
   Doing <NombreBoard>            #009966
   Validation Ready <NombreBoard> #6699cc
   Validation Test <NombreBoard>  #c21e56

3. Crear Board
   POST /projects/50/boards
   body: { "name": "<NombreBoard>" }
   -> guardar board_id

4. Crear Listas del Board (en orden)
   POST /projects/50/boards/<board_id>/lists
   body: { "label_id": <id_label> }

   Orden obligatorio:
   1. Todo <NombreBoard>
   2. Doing <NombreBoard>
   3. Validation Ready <NombreBoard>
   4. Validation Test <NombreBoard>
```

### Colores canonicos

| Lista | Color | Hex |
|-------|-------|-----|
| `<NombreBoard>` (identificador) | morado oscuro | `#330066` |
| `Todo <NombreBoard>` | naranja | `#ed9121` |
| `Doing <NombreBoard>` | verde | `#009966` |
| `Validation Ready <NombreBoard>` | azul | `#6699cc` |
| `Validation Test <NombreBoard>` | rojo oscuro | `#c21e56` |

### Verificacion post-creacion

```
- [ ] Milestone creada y activa en proyecto 50
- [ ] 5 labels creadas con colores correctos
- [ ] Board creado con nombre = NombreBoard
- [ ] 4 listas en orden correcto (Todo -> Doing -> Validation Ready -> Validation Test)
- [ ] Labels del board apuntadas en la seccion "Boards activos" de esta skill
```

---

*mais-gitlab-actions v1.0 - MAIS+ Framework*

# Project Defaults -- mais-gitlab-actions

Convencion opcional para equipos que gestionan su trabajo con boards de GitLab.
No hay ningun proyecto, board ni ID fijado en el framework: cada equipo define los suyos.

## Proyecto de issues

Define el proyecto donde se crean los issues en `secrets.gitlab.default_project`
(o `GITLAB_PROJECT`). Resuelve su ID con:

```bash
node .claude/core/scripts/gitlab/gitlab-actions.js projects <search>
```

En los ejemplos de abajo, `:id` es ese ID o el path codificado (`group%2Fproject`).

---

## Labels por Board -- Patron

```
Todo <NombreBoard>              <- columna de entrada (asignar al crear issue)
Doing <NombreBoard>             <- en progreso
Validation Ready <NombreBoard>  <- pendiente de validacion
Validation Test <NombreBoard>   <- en validacion
<NombreBoard>                   <- label identificador del board (asignar al crear issue)
```

Al crear un issue en un board, asignar `Todo <NombreBoard>` y `<NombreBoard>`.

Antes de crear el issue:
1. Buscar labels existentes: `GET /projects/:id/labels?search=<NombreBoard>`
2. Verificar que existen las 5 labels del patron
3. Si faltan, crearlas antes de crear el issue

---

## Milestone + Board Creation Protocol

Cuando se crea una Milestone nueva, crear tambien su Board con listas y labels.

```
1. Crear Milestone
   POST /projects/:id/milestones          body: { "title": "<NombreBoard>" }

2. Crear las 5 labels (si no existen)
   POST /projects/:id/labels              body: { "name": "<label>", "color": "<color>" }

   Label                          Color
   -----------------------------------------------
   <NombreBoard>                  #330066
   Todo <NombreBoard>             #ed9121
   Doing <NombreBoard>            #009966
   Validation Ready <NombreBoard> #6699cc
   Validation Test <NombreBoard>  #c21e56

3. Crear Board
   POST /projects/:id/boards              body: { "name": "<NombreBoard>" }

4. Crear las listas del Board, en este orden
   POST /projects/:id/boards/<board_id>/lists   body: { "label_id": <id_label> }
   Todo -> Doing -> Validation Ready -> Validation Test
```

### Verificacion

```
- [ ] Milestone creada y activa
- [ ] 5 labels creadas con sus colores
- [ ] Board creado con nombre = NombreBoard
- [ ] 4 listas en el orden indicado
```

Estas llamadas son escrituras: requieren token con scope `api` y confirmacion del usuario.

---

*mais-gitlab-actions v2.0 - MAIS+ Framework*

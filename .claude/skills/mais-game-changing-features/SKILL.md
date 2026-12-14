---
name: mais-game-changing-features
description: "Sesion de ideacion de producto sobre un area concreta: analiza el codigo, detecta huecos y propone mejoras en tres escalas con puntuacion y hoja de ruta. Invocar a mano: /mais-game-changing-features <producto> [--ci]."
argument-hint: "<producto o area> [--ci]"
disable-model-invocation: true
---

# mais-game-changing-features

Sesion de ideacion sobre un producto o un area del repo: que mejoras cambiarian de verdad su valor,
ordenadas por puntuacion. Es una propuesta para decidir, no un plan aprobado.

## Contrato

| | |
|---|---|
| Entradas | `producto` (obligatorio: un area concreta, con su ruta si la tiene), `--ci` (anade comparacion con alternativas externas; requiere WebSearch) |
| Salida | `.claude/Framework/docs/ai/<producto>/10x/session-<N>.md` (local, no versionado) y un resumen en el chat |
| Resultado | `OK`, `PARTIAL` (alguna seccion sin datos, dicha), `NOT_RUN` (sin producto concreto) |

Reglas:
- Sin producto o con uno demasiado vago ("el framework"): pregunta cual antes de empezar.
- Las ideas que salgan, no un cupo. Si el area da para 2 grandes y 5 pequenas, son 7: no se rellena.
- Ninguna cifra sin origen. Lo medido lleva el comando o el fichero de donde sale; lo demas se
  escribe como `HIPOTESIS` y dice como se comprobaria.
- Solo lectura sobre el codigo.

## Paso 1. Contexto del codigo

Acota a la ruta del producto, no al repo entero:

```bash
git log --oneline -20 -- <ruta>
grep -rnE 'TODO|FIXME|HACK|XXX' <ruta> | head -50
```

Lee los puntos de entrada, el README o CLAUDE.md del area y sus tests. Anota que hace, quien lo usa
y para que, y que partes estan a medias. Lo que no se pueda saber leyendo (uso real, quejas de
usuarios) se pregunta o se marca como `HIPOTESIS`.

Con `--ci`: busca 3 a 5 alternativas externas y que hacen mejor o distinto, con la URL de cada
afirmacion. Para una comparativa a fondo, `/mais-deepresearch`.

## Paso 2. Huecos

| Tipo | Pregunta |
|------|----------|
| Velocidad | Que tarda o exige pasos de mas? |
| Precision | Donde da resultados erroneos o poco fiables? |
| Calidad | Que se rompe, es fragil o cuesta mantener? |
| Capacidad | Que no puede hacer y se espera que haga? |

Cada hueco con su evidencia: fichero y linea, test que falta, comando que lo muestra.

## Paso 3. Ideas en tres escalas

| Escala | Que es | Cuantas |
|--------|--------|---------|
| Grande | Cambia para que sirve el producto o a quien sirve | hasta 4 |
| Media | Hace mucho mejor algo que ya hace | hasta 6 |
| Pequena | Poco trabajo, mejora visible | hasta 10 |

Cada idea grande o media responde a: que problema concreto resuelve, para quien, que tiene que ser
cierto para que funcione (y cual de esos supuestos es el mas arriesgado), como se sabria que ha
funcionado, y que se hace si no.

## Paso 4. Puntuacion

Aplica `references/scoring-formula.md` (cinco dimensiones de 0 a 3, resultado de 0 a 100, bandas
MUST DO, STRONG, INTERESTING, PASS). Una linea de justificacion por dimension y la confianza (alta,
media, baja) segun cuanto de la idea descansa en hipotesis. La nota ordena las ideas; no demuestra nada.

Para contrastar las ideas grandes con otras perspectivas, propon al usuario pasarlas por
`/mais-council`. No simules aqui un debate entre personas inventadas.

## Paso 5. Hoja de ruta y fichero

Reparte las ideas en Ahora, Despues, Explorar y Descartadas (con el motivo). Escribe la sesion:

```bash
mkdir -p .claude/Framework/docs/ai/<producto>/10x
ls .claude/Framework/docs/ai/<producto>/10x
```

`N` es el siguiente numero libre. Secciones: Contexto, Huecos, Ideas (por escala, con puntuacion y
confianza), Hoja de ruta, Hipotesis por comprobar. En el chat: las tres ideas mejor puntuadas, la
ruta del fichero y que hipotesis conviene comprobar primero.

---
name: mais-deepresearch
description: "Investigacion web con fuentes citadas para decisiones tecnicas: comparativas X vs Y, madurez de una herramienta, conviene migrar. Entrega informe con TL;DR, matriz de decision, lagunas y recomendaciones. Requiere WebSearch. No para definiciones ni tutoriales."
argument-hint: "<tema> [depth quick|standard|deep] [urls <url>...]"
---

# mais-deepresearch

Investiga una decision tecnica en la web y entrega un informe en el que cada afirmacion lleva su
fuente y lo que no se pudo confirmar queda dicho.

## Contrato

| | |
|---|---|
| Entradas | `tema` (la decision a tomar), `depth` (`quick`, `standard` por defecto, `deep`), `urls` (fuentes de partida, opcional) |
| Requiere | WebSearch y WebFetch. Sin ellas: `NOT_RUN`, no se responde de memoria |
| Salida | `quick`: respuesta en el chat. `standard` y `deep`: `.claude/Framework/research/<slug>/research-bible.md` |
| Resultado | `OK` (cumple los minimos), `PARTIAL` (informe entregado con minimos sin cumplir, dicho en Lagunas), `NOT_RUN` (sin acceso web o tema sin concretar) |

| depth | Fuentes | Entrega |
|-------|---------|---------|
| `quick` | 3 a 5, al menos una oficial | 1 a 3 frases con URL y fecha de cada fuente, y lo que no se pudo confirmar. Sin ficheros |
| `standard` | 5 o mas | informe completo |
| `deep` | hasta 20 | informe completo, matriz con todas las opciones y criterios |

Un dato suelto (version actual, fecha de una release) es `quick`. Si el tema no dice que decision hay
que tomar, pregunta eso antes de buscar.

## Paso 1. Investigacion previa

```bash
ls .claude/Framework/research/
```

Si ya hay un informe del mismo tema, leelo y mira su fecha: parte de el y comprueba solo lo que haya
podido cambiar. La carpeta es local (no se versiona); vacia o inexistente es lo normal.

## Paso 2. Preguntas

Convierte el tema en 3 a 5 preguntas que la decision necesita contestadas (coste de adopcion,
mantenimiento, compatibilidad con lo que ya hay, riesgos). El informe responde a esas preguntas, no
al tema en general.

## Paso 3. Fuentes

Busca en paralelo, con el ano en curso en la consulta cuando el tema cambia deprisa:

- Oficial: documentacion, notas de version, repositorio, especificacion.
- Experto: articulos tecnicos con autor y fecha, comparativas con metodo descrito.
- Comunidad: issues, discusiones, foros. Sirve para detectar problemas, no para afirmar hechos.
- Medidas: benchmarks con el codigo o el metodo publicados.

Abre con WebFetch las fuentes en las que apoyes una afirmacion: el resumen del buscador no basta.
Anota de cada una URL, titulo, fecha y nivel.

| Nivel | Que es |
|-------|--------|
| A | Especificaciones, documentacion oficial y notas de version vigentes, articulos revisados |
| B | Publicaciones tecnicas de organizaciones conocidas, autores con trayectoria en el tema |
| C | Comunidad reciente: respuestas, discusiones, tutoriales |
| D | Sin fecha, sin autor o desfasadas |

Antiguedad: en temas que cambian deprisa, fuentes de los ultimos 18 meses; lo anterior solo para
fundamentos y marcado como antiguo. Una version o una fecha se confirman siempre en la fuente oficial.

## Paso 4. Analisis

- Acuerdo: que afirman varias fuentes independientes. Dos articulos que citan al mismo original
  cuentan como una.
- Contradicciones: las dos posturas, con sus fuentes. Si no se resuelven, se dice, y se propone la
  prueba que lo resolveria.
- Lagunas: que pregunta queda sin respuesta fiable y por que importa.
- Nada de cifras sin fuente. Si un numero no aparece en una fuente abierta, no va al informe.

## Paso 5. Informe

```markdown
# <Tema>

Fecha: AAAA-MM-DD | Fuentes: N (A: n, B: n, C: n, D: n)

## TL;DR
- <que hacer, 3 puntos como mucho>

## Respuestas
### P1: <pregunta>
Respuesta: <directa>
Confianza: alta | media | baja (<por que>)
Fuentes: [1], [3]
Matices: <cuando no aplica>

## Matriz de decision
| Opcion | A favor | En contra | Encaja cuando |
|--------|---------|-----------|---------------|

## Contradicciones

## Lagunas

## Recomendaciones
| Prioridad | Accion | Por que |
|-----------|--------|---------|
| P0 NOW | | |
| P1 SOON | | |

## Fuentes
| N | Fuente (URL) | Fecha | Nivel | Que aporta |
|---|--------------|-------|-------|------------|
```

## Minimos antes de entregar

- 5 fuentes distintas o mas (3 en `quick`), al menos una de nivel A o B.
- Cada afirmacion de Respuestas lleva su referencia a la tabla de fuentes.
- La seccion Lagunas existe aunque sea para decir que no se encontro ninguna.
- Al menos una recomendacion P0, o la razon por la que no se puede recomendar todavia.

Si WebSearch falla a mitad, sigue con lo que tengas y dilo en Lagunas; el resultado es `PARTIAL`.
Para lanzarla en un subagente, usa `mais_researcher` (tiene acceso web y no edita): devuelve el
informe como texto y el fichero lo escribe quien lo invoca.

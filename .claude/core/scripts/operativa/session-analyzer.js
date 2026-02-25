#!/usr/bin/env node
/**
 * Session Analyzer - MAIS+ Framework v10.0.0
 *
 * Parses session JSONL files with BRUTAL heuristics to extract:
 * - Knowledge patterns (frameworkMemory)
 * - Positive behavior patterns (maisMemory positive)
 * - Negative behavior patterns (maisMemory negative)
 *
 * Output: JSON summary with line/column references for model categorization
 *
 * Usage: node session-analyzer.js <session_jsonl_path> [output_path]
 *
 * @author MAIS+ Framework
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// ============================================================================
// Configuration
// ============================================================================

const CONFIG = {
    version: '1.0.0',
    defaultOutputDir: '.claude/Framework/temp/agents',
    maxFindings: 50,           // Max findings per category
    minConfidence: 0.5,        // Minimum confidence threshold
    maxContentPreview: 200,    // Max chars for content preview
};

// ============================================================================
// HEURISTICS ENGINE - BRUTAL PATTERN DETECTION (ES/EN)
// ============================================================================

/**
 * Knowledge Pattern Heuristics (frameworkMemory - K-XXXXXX)
 * Detects architectural decisions, discovered patterns, solutions
 * Prioriza patrones en castellano con equivalentes en ingles
 */
const KNOWLEDGE_HEURISTICS = [
    {
        name: 'architectural_decision',
        patterns: [
            // ESPAÑOL - Decisiones arquitectónicas
            /(?:decisión|decision|decidido|decidí|decidimos|elegí|elegimos|seleccioné|opté|optamos por)/i,
            /(?:vamos a usar|usaremos|hay que usar|debemos usar|hay que utilizar|utilizaremos)/i,
            /(?:la mejor|la correcta|la adecuada|la mejor forma|el mejor enfoque|la solución ideal)/i,
            /(?:arquitectura|patrón|patron|enfoque|approach|metodología|estrategia)\s*(?:es|será|será|:)/i,
            /(?:usando|implementando|adoptando|aplicando)\s+(?:clean\s*architecture|microservicios|monorepo|modular)/i,
            /(?:lo mejor es|lo correcto es|lo ideal es|lo adecuado es)/i,
            /(?:estructura|organización|organizacion)\s+(?:del|de la|del proyecto)/i,
            // ENGLISH - Architectural decisions
            /(?:decision|decided|chose|selected|opted for|architecture|pattern|approach)[:\s]+/i,
            /(?:we will|let's use|going to use|should use|must use)[:\s]+(?:react|vue|angular|next|nuxt|astro)/i,
            /(?:using|implemented|adopted)[:\s]+(?:clean\s*architecture|microservices|monorepo|modular)/i,
            /(?:the\s+)?(?:best|correct|right|proper)\s+(?:way|approach|solution)\s+(?:is|to)/i,
        ],
        weight: 0.9,
        category: 'architecture'
    },
    {
        name: 'solution_discovered',
        patterns: [
            // ESPAÑOL - Soluciones descubiertas
            /(?:arreglé|arreglado|solucioné|solucionado|resuelto|resolví|corregí|corregido)/i,
            /(?:el problema|la causa|el error|el bug|el fallo)\s+(?:era|fue|estaba|está en)/i,
            /(?:la solución|el fix|la respuesta|cómo resolver)\s*(?:es|fue|:)/i,
            /(?:causa raíz|causa raiz|origen del problema|por qué fallaba|por que fallaba)/i,
            /(?:workaround|alternativa|solución temporal|parche|apaño)/i,
            /(?:ya funciona|ya va|ya está|ya esta|funcionando|solucionado)/i,
            /(?:encontré|encontrado|descubrí|descubierto)\s+(?:el|la|una|un)\s+(?:error|solución|causa)/i,
            // ENGLISH - Solutions discovered
            /(?:fixed|solved|resolved|corrected)[:\s]+(?:the\s+)?(?:issue|problem|bug|error)/i,
            /(?:the\s+)?(?:solution|fix|answer)\s+(?:is|was)[:\s]+/i,
            /(?:root\s+cause|problem\s+was)[:\s]+/i,
            /(?:workaround|alternative)[:\s]+/i,
        ],
        weight: 0.8,
        category: 'solution'
    },
    {
        name: 'pattern_discovered',
        patterns: [
            // ESPAÑOL - Patrones descubiertos
            /(?:patrón|patron|convención|convencion|estándar|estandar|regla|norma)\s*(?:encontrado|descubierto|detectado|observado|:)/i,
            /(?:siempre|nunca|jamás|jamas)\s+(?:hay que|se debe|es mejor|evitar|usar|utilizar)/i,
            /(?:buena práctica|mejor práctica|buenas prácticas|best practice|recomendado|recomendación)/i,
            /(?:en este|en esta|en el|en la)\s+(?:proyecto|codebase|framework|código|codigo)/i,
            /(?:lo que hay que hacer|lo que debemos|lo correcto|la forma correcta)/i,
            /(?:por defecto|default|normalmente|habitualmente|generalmente)/i,
            /(?:convenio|acuerdo|criterio|política|politica)/i,
            // ENGLISH - Patterns discovered
            /(?:pattern|convention|standard|rule)[:\s]+(?:found|discovered|observed|detected)/i,
            /(?:always|never|must|should)[:\s]+(?:use|avoid|follow)/i,
            /(?:best\s+practice|recommended)[:\s]+/i,
            /(?:in\s+this\s+(?:codebase|project|framework))[,:\s]+/i,
        ],
        weight: 0.7,
        category: 'pattern'
    },
    {
        name: 'configuration_insight',
        patterns: [
            // ESPAÑOL - Configuración
            /(?:config|configuración|configuracion|ajuste|setting)\s*(?:cambiado|modificado|actualizado|seteado|:)/i,
            /(?:variable de entorno|env var|variable environment)/i,
            /(?:hay que|necesito|tengo que|hay que)\s+(?:añadir|agregar|poner|configurar|setear)/i,
            /(?:en el|en la|en)\s+(?:config|settings|configuración|json|yaml)/i,
            /(?:archivo de configuración|fichero config|\.json|\.yaml|\.yml|\.toml|\.env)/i,
            /(?:propiedad|property|campo|field|parámetro|parametro)\s*(?:nuevo|añadido|agregado)/i,
            // ENGLISH - Configuration
            /(?:config|configuration|setting)[:\s]+(?:changed|updated|modified|set)/i,
            /(?:environment\s+variable|env\s+var)[:\s]+/i,
            /(?:need\s+to\s+)?(?:add|set|configure)[:\s]+(?:in\s+)?(?:the\s+)?(?:config|settings)/i,
            /\.(?:json|yaml|yml|toml|env)[:\s]+(?:file|config)/i,
        ],
        weight: 0.6,
        category: 'configuration'
    },
    {
        name: 'api_contract',
        patterns: [
            // ESPAÑOL - API/Contratos
            /(?:endpoint|ruta|route|api)\s*(?:\/api\/|\/v\d+\/|del|de la)/i,
            /(?:petición|peticion|request|solicitud)\s*(?:body|cuerpo|header|cabecera)/i,
            /(?:respuesta|response)\s*(?:body|cuerpo|header|status|código)/i,
            /(?:interfaz|interface|contrato|contract|esquema|schema)\s*(?:definido|creado|actualizado)/i,
            /(?:GET|POST|PUT|DELETE|PATCH)\s*(?:\/|api|ruta|endpoint)/i,
            /(?:parámetros|parametros|argumentos|args)\s*(?:de|del|en)/i,
            // ENGLISH - API
            /(?:endpoint|api|route)[:\s]+(?:\/api\/|\/v\d+\/)/i,
            /(?:request|response)[:\s]+(?:body|header|status)/i,
            /(?:interface|contract|schema)[:\s]+(?:defined|created|updated)/i,
            /(?:GET|POST|PUT|DELETE|PATCH)[:\s]+(?:\/|api)/i,
        ],
        weight: 0.8,
        category: 'api'
    },
    {
        name: 'dependency_info',
        patterns: [
            // ESPAÑOL - Dependencias
            /(?:dependencia|library|librería|libreria|paquete|package|módulo|modulo)\s*(?:nuevo|añadido|instalado)/i,
            /(?:instalé|instalar|npm install|yarn add|pnpm add|pip install)/i,
            /(?:versión|version|v\d+)\s*(?:de|del|required|requerida)/i,
            /(?:package\.json|requirements\.txt|pom\.xml|build\.gradle)/i,
            /(?:import|require|from)\s+['"][^'"]+['"]/i,
            // ENGLISH
            /(?:dependency|library|package|module)\s*(?:added|installed|required)/i,
            /(?:version|v\d+)\s*(?:of|required)/i,
        ],
        weight: 0.5,
        category: 'dependency'
    },
];

/**
 * Positive Behavior Heuristics (maisMemory - P-XXXXXX)
 * Detects successful approaches, user approval, elegant solutions
 * Prioriza patrones en castellano con equivalentes en ingles
 */
const POSITIVE_HEURISTICS = [
    {
        name: 'user_approval',
        patterns: [
            // ESPAÑOL - Aprobación del usuario (basicos)
            /(?:perfecto|perfecta|genial|excelente|increíble|increible|impresionante|maravilloso|estupendo)/i,
            /(?:muy bien|muy bueno|bastante bien|está bien|esta bien|bien hecho|buen trabajo)/i,
            /(?:correcto|exacto|así es|asi es|eso es|exactamente|precisamente)/i,
            /(?:vale perfecto|vale genial|ok perfecto|ok genial|de acuerdo|acordado)/i,
            /(?:me gusta|me encanta|me parece bien|me parece correcto|me convence)/i,
            /(?:eso quería|eso queria|eso es lo que|exactamente eso|justo eso)/i,
            /(?:sigue|continua|adelante|procede|prosigue|avanza)/i,
            /(?:gracias|muchas gracias|thanks|genial gracias|perfecto gracias)/i,
            /(?:aprobado|apto|validado|confirmado|aceptado)/i,
            /(?:lo tienes|lo has conseguido|lo lograste|conseguido)/i,
            // ESPAÑOL - Expresiones coloquiales fuertes
            /(?:de puta madre|puta madre|cojonudo|cojones|genial)/i,
            /(?:superbien|super bien|super-bien)/i,
            /(?:fuego|en fuego|ardiendo)/i,
            /(?:gozada|de lujo|una maravilla|brutal|bestial)/i,
            /(?:máquina|maquina|máquinas|maquinas)/i,
            /(?:crack|cracks|campeón|campeon|campeona|maestro|maestra)/i,
            /(?:bravo|olé|ole|hurra|viva)/i,
            /(?:fabuloso|magnífico|magnifico|fenomenal|espectacular)/i,
            /(?:grandioso|brillante|soberbio|portentoso)/i,
            /(?:outstanding)/i,
            // ENGLISH - User approval
            /(?:perfect|great|excellent|awesome|good|nice|well done|correct|right|yes|ok)/i,
            /(?:that'?s?\s+(?:it|correct|right|exactly|perfect))/i,
            /(?:looks\s+good|works\s+(?:perfectly?|well|fine))/i,
            /(?:thanks|thank you|aprobat?)/i,
            /(?:proceed|continue|go ahead)/i,
            /(?:amazing|fantastic|brilliant|wonderful|beautiful|outstanding)/i,
        ],
        weight: 0.8,
        category: 'approval'
    },
    {
        name: 'successful_implementation',
        patterns: [
            // ESPAÑOL - Implementación exitosa
            /(?:éxito|exito|exitoso|exitosa|completado|terminado|finalizado|hecho)/i,
            /(?:funciona|funcionando|funcional|operativo|operando)/i,
            /(?:tests?\s*(?:pasados|verdes|ok)|todas?\s+las?\s+tests?\s+(?:pasan|verdes|ok))/i,
            /(?:build\s*(?:correcto|exitoso|succeeded)|compilación\s*(?:correcta|exitosa))/i,
            /(?:verificado|validado|confirmado|comprobado|chequeado)/i,
            /(?:sin errores|sin fallos|sin problemas|sin issues|clean)/i,
            /(?:ya va|ya funciona|ya está listo|ya esta listo|ya tá|ya ta)/i,
            /(?:desplegado|deployed|en producción|en produccion|live)/i,
            // ENGLISH - Successful implementation
            /(?:success(?:ful)?|completed|done|finished|implemented)/i,
            /(?:test[s]?\s+passed|all\s+tests\s+green|build\s+succeeded)/i,
            /(?:working|works|functional)/i,
            /(?:verified|validated|confirmed)/i,
        ],
        weight: 0.7,
        category: 'success'
    },
    {
        name: 'elegant_solution',
        patterns: [
            // ESPAÑOL - Solución elegante
            /(?:elegante|limpio|simple|sencillo|eficiente|optimizado|optimizada)/i,
            /(?:reutilizable|modular|escalable|mantenible|mantenible|flexible)/i,
            /(?:código limpio|codigo limpio|clean code|buenas prácticas|buenas practicas)/i,
            /(?:refactorizado|refactor|reescrito|mejorado|optimizado)/i,
            /(?:dry|kiss|solid|single\s*responsibility|separation\s*of\s*concerns)/i,
            /(?:patrón|patron)\s+(?:correcto|adecuado|apropiado|elegante)/i,
            /(?:bien estructurado|bien organizado|bien diseñado|bien disenado)/i,
            // ENGLISH - Elegant solution
            /(?:elegant|clean|simple|efficient|optimized|refactored)/i,
            /(?:reusable|modular|scalable|maintainable)/i,
            /(?:dry|single\s+responsibility|separation\s+of\s+concerns)/i,
            /(?:follow(?:s|ing)?\s+(?:best\s+practice|standard|convention))/i,
        ],
        weight: 0.6,
        category: 'quality'
    },
    {
        name: 'learning_moment',
        patterns: [
            // ESPAÑOL - Momento de aprendizaje
            /(?:ya entiendo|entiendo|comprendo|ya veo|ahora entiendo|ahora comprendo)/i,
            /(?:aprendí|aprendi|descubrí|descubri|me di cuenta|me enteré|me entere)/i,
            /(?:interesante|curioso|importante|relevante|notable|destacable)/i,
            /(?:para recordar|tener en cuenta|no olvidar|importante recordar)/i,
            /(?:truco|consejo|tip|insight|hack|atajo)/i,
            /(?:nuevo para mí|nuevo para mi|no sabía|no sabia|desconocía|desconocia)/i,
            /(?:esto es|esto significa|lo que significa|es decir)/i,
            // ENGLISH - Learning moment
            /(?:i\s+(?:see|understand|learned|found)|now\s+i\s+know)/i,
            /(?:interesting|note?worthy|important\s+to\s+remember)/i,
            /(?:tip|trick|insight|hack)/i,
        ],
        weight: 0.5,
        category: 'learning'
    },
    {
        name: 'positive_feedback',
        patterns: [
            // ESPAÑOL - Feedback positivo
            /(?:buena idea|gran idea|excelente idea|smart|inteligente|ingenioso)/i,
            /(?:rápido|rapido|veloz|en tiempo|under budget)/i,
            /(?:útil|util|práctico|practico|handy|conveniente)/i,
            /(?:me ahorra|ahorra tiempo|saves time|productivo)/i,
            // ENGLISH
            /(?:good idea|great idea|excellent idea|smart|clever|ingenious)/i,
            /(?:fast|quick|speedy|on time|under budget)/i,
            /(?:useful|practical|handy|convenient)/i,
        ],
        weight: 0.5,
        category: 'feedback'
    },
];

/**
 * Negative Behavior Heuristics (maisMemory - N-XXXXXX)
 * Detects errors, corrections, failed approaches, retries
 * Prioriza patrones en castellano con equivalentes en ingles
 */
const NEGATIVE_HEURISTICS = [
    {
        name: 'error_occurred',
        patterns: [
            // ESPAÑOL - Errores ocurridos
            /(?:error|errores|excepción|excepcion|exception|fallo|falló|falla|fallando)/i,
            /(?:no funciona|no va|no va bien|no trabaja|roto|rota|estropieado)/i,
            /(?:no puedo|no se puede|imposible|no es posible|no permite)/i,
            /(?:no funciona|no funciona bien|va mal|da error|peta|pifia)/i,
            /(?:inválido|invalido|incorrecto|mal|equivocado|erróneo|erroneo)/i,
            /(?:timeout|tiempo agotado|conexión rechazada|conexion rechazada|conexión perdida|conexion perdida)/i,
            /(?:crash|colapso|cuelgue|cuelga|se colgó|se colgo|se cerró|se cerro)/i,
            /(?:TypeError|ReferenceError|SyntaxError|ValueError|RuntimeError|KeyError)/i,
            /(?:undefined|null|NaN|infinity|cannot read|cannot set)/i,
            /(?:falta|missing|ausente|no encontrado|not found|404|500)/i,
            // ENGLISH - Errors occurred
            /(?:error|exception|failed|failure|crash|bug)/i,
            /(?:cannot|can'?t|unable\s+to|won'?t|doesn'?t|don'?t\s+work)/i,
            /(?:invalid|incorrect|wrong|bad|broken)/i,
            /(?:timeout|connection\s+(?:refused|lost|error))/i,
        ],
        weight: 0.9,
        category: 'error'
    },
    {
        name: 'user_correction',
        patterns: [
            // ESPAÑOL - Correcciones del usuario
            /(?:no[,.!?]?|nop|negative|nein|nanai|ni hablar|en absoluto)/i,
            /(?:mal|incorrecto|equivocado|error|fallo|está mal|esta mal|no está bien|no esta bien)/i,
            /(?:no es eso|no exactamente|no del todo|no precisamente|más o menos|mas o menos)/i,
            /(?:casi|casi pero no|casi está|casi esta|por poco|muy cerca)/i,
            /(?:en realidad|realmente|bueno es que|pues|pues resulta|pues mira)/i,
            /(?:mira|verás|vera|es que|lo que pasa|lo que ocurrió|lo que ocurrio)/i,
            /(?:me expliqué mal|me explique mal|no me entendiste|no has entendido|interpretaste mal)/i,
            /(?:ignora|ignorar|olvida|olvidar|desprecia|no hagas caso|deja eso|deja lo anterior)/i,
            /(?:mejor|mejor así|mejor asi|cambiamo|otra cosa|prueba con|intenta con)/i,
            /(?:lo que quiero decir|quiero decir|me refiero a|lo que busco)/i,
            // ENGLISH - User correction
            /(?:no[,.!]?|wrong|incorrect|not\s+(?:quite|right|exactly|that))/i,
            /(?:actually|instead|rather|on\s+second\s+thought)/i,
            /(?:let\s+me\s+(?:clarify|explain|correct)|what\s+i\s+meant)/i,
            /(?:ignore|disregard|forget|skip)\s+(?:that|previous|above)/i,
            /(?:almost|close\s+but|not\s+quite)/i,
        ],
        weight: 0.8,
        category: 'correction'
    },
    {
        name: 'retry_attempt',
        patterns: [
            // ESPAÑOL - Reintentos
            /(?:reintent|reintentar|otra vez|de nuevo|nuevamente|repite|repetir)/i,
            /(?:otro intento|segundo intento|tercer intento|intento \d+)/i,
            /(?:sigue fallando|todavía falla|todavia falla|aún falla|aun falla|persiste el error)/i,
            /(?:no funcionó|no funciono|no sirvió|no sirvio|no dio resultado)/i,
            /(?:lo mismo|el mismo error|igual|idéntico|identico)/i,
            /(?:prueba otra vez|intenta de nuevo|vuelve a intentar|hazlo otra vez)/i,
            /(?:re-run|rerun|re-ejecuta|reejecuta|volver a ejecutar)/i,
            // ENGLISH - Retry attempts
            /(?:retry|trying\s+again|attempt\s+\d+|re-?run)/i,
            /(?:still\s+(?:not\s+)?(?:working|failing|error))/i,
            /(?:same\s+(?:error|issue|problem))/i,
            /(?:didn'?t\s+work|try\s+(?:a\s+)?different)/i,
        ],
        weight: 0.7,
        category: 'retry'
    },
    {
        name: 'inefficient_approach',
        patterns: [
            // ESPAÑOL - Enfoques ineficientes
            /(?:workaround|apaño|apano|parche|parchear|parcheo|remiendo)/i,
            /(?:solución temporal|solucion temporal|fix temporal|fix rápido|fix rapido)/i,
            /(?:no es ideal|no es óptimo|no es optimo|no es lo mejor|no muy elegante)/i,
            /(?:deuda técnica|deuda tecnica|tech debt|legacy|anticuado|obsoleto|deprecated)/i,
            /(?:habría que refactorizar|habria que refactorizar|hay que mejorar|pendiente mejorar)/i,
            /(?:anti-patrón|anti-patron|antipatron|antipattern|mala práctica|mala practica)/i,
            /(?:code smell|código hediondo|codigo hediondo|spaghetti|espagueti)/i,
            /(?:chapuza|chapucero|parcheado|apañado|apanado)/i,
            /(?:rápido y sucio|rapido y sucio|quick and dirty|dirty hack)/i,
            // ENGLISH - Inefficient approaches
            /(?:workaround|hack|temporary\s+fix|quick\s+fix)/i,
            /(?:not\s+(?:ideal|optimal|clean|efficient|scalable))/i,
            /(?:tech\s+debt|legacy|deprecated)/i,
            /(?:should\s+(?:be\s+)?(?:refactored|improved|cleaned\s+up))/i,
            /(?:anti-?pattern|bad\s+practice|code\s+smell)/i,
        ],
        weight: 0.6,
        category: 'quality_issue'
    },
    {
        name: 'assumption_failed',
        patterns: [
            // ESPAÑOL - Suposiciones fallidas
            /(?:supuse|asumí|asumi|pensé|pense|creía|creia|imaginé|imagine)/i,
            /(?:pero resulta|pero en realidad|pero al final|pero no|pero sí|pero si)/i,
            /(?:me equivoqué|me equivoque|fui demasiado|fui muy|fui poco)/i,
            /(?:malentendido|mal interpretado|no capté|no capte|no pillé|no pille)/i,
            /(?:pensaba que|creía que|creia que|suponía|suponia|asumía|asumia)/i,
            // ENGLISH - Failed assumptions
            /(?:i\s+assumed|my\s+assumption|thought\s+that)/i,
            /(?:but\s+(?:actually|in\s+reality|it\s+turns\s+out))/i,
            /(?:misunderstood|misinterpreted)/i,
        ],
        weight: 0.5,
        category: 'assumption'
    },
    {
        name: 'frustration_indicator',
        patterns: [
            // ESPAÑOL - Indicadores de frustración
            /(?:otra vez|ya otra vez|otra vez más|otra vez mas|siempre igual)/i,
            /(?:qué rabia|que rabia|qué pena|que pena|qué horror|que horror)/i,
            /(?:estoy harto|estoy cansado|ya basta|basta ya|ya está bien|ya esta bien)/i,
            /(?:por qué|por que|porqué|porque no funciona|porque falla)/i,
            /(?:maldición|maldicion|demonios|rayos|carajo|joder|coño)/i,
            /(?:argh|uff|buu|grr|facepalm|facepalm)/i,
            // ENGLISH - Frustration indicators
            /(?:again|once again|still|another time)/i,
            /(?:why\s+(?:won'?t|doesn'?t|can'?t)|how\s+hard\s+can\s+it\s+be)/i,
            /(?:damn|crap|shoot|darn|ugh|argh)/i,
        ],
        weight: 0.4,
        category: 'frustration'
    },
    {
        name: 'strong_negative',
        patterns: [
            // ESPAÑOL - Expresiones fuertes negativas (directas del usuario)
            /(?:horrible|mierda|basura|asquerosidad|asqueroso)/i,
            /(?:imbecil|idiota|gilipollas|subnormal|atontao)/i,
            /(?:retrasado|tonto|necio|bobo|atontado|loco|tarado)/i,
            /(?:pesimo|pésimo|terrible|fatal|desastre|catástrofe|catastrofe|calamidad)/i,
            /(?:asco|repugnante|detestable|abominable|inútil|inutil)/i,
            /(?:estúpido|estupido|ridículo|ridiculo|patético|patetico)/i,
            /(?:lamentable|penoso|vergüenza|verguenza|deplorable)/i,
            // ENGLISH
            /(?:awful|dumb|stupid|idiot|wrong|terrible|horrible)/i,
        ],
        weight: 0.95,
        category: 'strong_negative'
    },
];

/**
 * Memory Trigger Heuristics (frameworkMemory - explicit memory requests)
 * Detects when user explicitly asks to remember/memorize something
 */
const MEMORY_HEURISTICS = [
    {
        name: 'explicit_memory_request',
        patterns: [
            // ESPAÑOL - Peticiones explicitas de memoria
            /(?:graba?\s+(?:a\s+fuego|esto|lo\s+siguiente)|memoriza)/i,
            /(?:recuerda\s+(?:esto|que|siempre)|no\s+(?:olvides|se\s+te\s+olvide))/i,
            /(?:apréndete?|aprendete|estúdialo|estudialo)\s+(?:esto|lo\s+siguiente|de\s+memoria)/i,
            /(?:guardo?|almacena|registra|anota|apunta)\s+(?:en\s+memoria|esto|lo\s+siguiente)/i,
            /(?:documenta|conserva)\s+(?:esto|para\s+el\s+futuro|en\s+la\s+memoria)/i,
            /(?:tenlo\s+presente|fíjate|fijate|retén|reten)\s+(?:en\s+memoria|esto)/i,
            /(?:para\s+siempre|siempre|permanentemente)\s+(?:recuerda|guarda|memoriza)/i,
            // ENGLISH - Explicit memory requests
            /(?:remember\s+(?:this|that|always)|don'?t\s+forget)/i,
            /(?:memorize|learn\s+by\s+heart|study\s+this)/i,
            /(?:store|save|keep)\s+(?:in\s+memory|this|for\s+future)/i,
            /(?:note\s+this|write\s+this\s+down|take\s+note)/i,
            /(?:always\s+remember|never\s+forget)/i,
        ],
        weight: 0.95,
        category: 'memory_request'
    },
];

// ============================================================================
// Analyzer Core
// ============================================================================

/**
 * Analyze a single JSON line and extract findings
 */
function analyzeLine(line, lineNumber) {
    const findings = [];
    let parsed;

    try {
        parsed = JSON.parse(line);
    } catch (e) {
        return findings; // Skip invalid JSON lines
    }

    // Extract relevant content
    const content = extractContent(parsed);
    if (!content || content.length < 10) return findings;

    // Apply all heuristic categories
    const allHeuristics = [
        { type: 'knowledge', heuristics: KNOWLEDGE_HEURISTICS },
        { type: 'positive', heuristics: POSITIVE_HEURISTICS },
        { type: 'negative', heuristics: NEGATIVE_HEURISTICS },
        { type: 'memory', heuristics: MEMORY_HEURISTICS },
    ];

    for (const { type, heuristics } of allHeuristics) {
        for (const heuristic of heuristics) {
            for (const pattern of heuristic.patterns) {
                const match = content.match(pattern);
                if (match) {
                    // Calculate position in line
                    const matchStart = match.index;
                    const matchEnd = matchStart + match[0].length;
                    const charStart = line.indexOf(content.substring(
                        Math.max(0, content.indexOf(match[0]) - 50),
                        content.indexOf(match[0]) + 50
                    ));

                    findings.push({
                        line: lineNumber,
                        column_start: Math.max(1, charStart + matchStart),
                        column_end: charStart + matchEnd,
                        type: type,
                        heuristic: heuristic.name,
                        category: heuristic.category,
                        confidence: heuristic.weight,
                        matched_text: match[0],
                        content_preview: truncate(content, CONFIG.maxContentPreview),
                        timestamp: parsed.timestamp || null,
                        message_type: parsed.type || 'unknown',
                        uuid: parsed.uuid || null,
                    });
                }
            }
        }
    }

    return findings;
}

/**
 * Extract relevant text content from parsed JSON object
 */
function extractContent(parsed) {
    const parts = [];

    // User/assistant message content
    if (parsed.message?.content) {
        const content = parsed.message.content;
        if (typeof content === 'string') {
            parts.push(content);
        } else if (Array.isArray(content)) {
            for (const item of content) {
                if (item.type === 'text' && item.text) {
                    parts.push(item.text);
                } else if (item.type === 'thinking' && item.thinking) {
                    parts.push(item.thinking);
                } else if (typeof item === 'string') {
                    parts.push(item);
                }
            }
        }
    }

    // Tool results
    if (parsed.message?.tool_use_id && parsed.message?.content) {
        parts.push(String(parsed.message.content));
    }

    // Notes field
    if (parsed.notes) {
        parts.push(parsed.notes);
    }

    return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Truncate text to max length
 */
function truncate(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
}

/**
 * Deduplicate and rank findings
 */
function processFindings(findings) {
    // Group by line+heuristic to dedupe
    const seen = new Map();

    for (const finding of findings) {
        const key = `${finding.line}:${finding.heuristic}`;
        if (!seen.has(key) || seen.get(key).confidence < finding.confidence) {
            seen.set(key, finding);
        }
    }

    // Convert to array and sort by confidence
    const result = Array.from(seen.values());
    result.sort((a, b) => b.confidence - a.confidence);

    // Limit per category
    const limited = { knowledge: [], positive: [], negative: [], memory: [] };
    const counts = { knowledge: 0, positive: 0, negative: 0, memory: 0 };

    for (const finding of result) {
        if (counts[finding.type] < CONFIG.maxFindings) {
            limited[finding.type].push(finding);
            counts[finding.type]++;
        }
    }

    return limited;
}

/**
 * Generate summary statistics
 */
function generateStats(findings) {
    return {
        total: findings.knowledge.length + findings.positive.length + findings.negative.length + findings.memory.length,
        by_type: {
            knowledge: findings.knowledge.length,
            positive: findings.positive.length,
            negative: findings.negative.length,
            memory: findings.memory.length,
        },
        by_category: {
            knowledge: countByCategory(findings.knowledge),
            positive: countByCategory(findings.positive),
            negative: countByCategory(findings.negative),
            memory: countByCategory(findings.memory),
        },
        confidence_avg: {
            knowledge: avgConfidence(findings.knowledge),
            positive: avgConfidence(findings.positive),
            negative: avgConfidence(findings.negative),
            memory: avgConfidence(findings.memory),
        },
    };
}

function countByCategory(findings) {
    const counts = {};
    for (const f of findings) {
        counts[f.category] = (counts[f.category] || 0) + 1;
    }
    return counts;
}

function avgConfidence(findings) {
    if (findings.length === 0) return 0;
    return findings.reduce((sum, f) => sum + f.confidence, 0) / findings.length;
}

// ============================================================================
// Main Entry Point
// ============================================================================

/**
 * Get Claude projects directory (cross-platform)
 * Returns: ~/.claude/projects/ or equivalent
 */
function getClaudeProjectsDir() {
    const homeDir = process.env.HOME || process.env.USERPROFILE || process.env.HOMEPATH;
    if (!homeDir) return null;
    return path.join(homeDir, '.claude', 'projects');
}

/**
 * Get project slug from current directory
 * Converts path like /home/user/projects/my-project to my-project
 */
function getProjectSlug() {
    const cwd = process.cwd();
    const projectName = path.basename(cwd);
    // Claude Code uses slugified names like c--Proyectos-Mais-Framework
    return projectName.replace(/[^a-zA-Z0-9-]/g, '-');
}

/**
 * Find the most recent JSONL session file
 * Searches in Claude projects directory for the current project
 */
function findCurrentSessionFile() {
    // First, check environment variable
    const envSession = process.env.CLAUDE_SESSION_FILE;
    if (envSession && fs.existsSync(envSession)) {
        console.log(`INFO: Using CLAUDE_SESSION_FILE: ${envSession}`);
        return envSession;
    }

    // Get projects directory
    const projectsDir = getClaudeProjectsDir();
    if (!projectsDir || !fs.existsSync(projectsDir)) {
        console.error('ERROR: Could not find Claude projects directory');
        console.error('       Set CLAUDE_SESSION_FILE environment variable');
        return null;
    }

    // Get project slug and find matching directory
    const projectSlug = getProjectSlug();
    const projectDir = path.join(projectsDir, projectSlug);

    if (!fs.existsSync(projectDir)) {
        // Try to find any matching directory
        const dirs = fs.readdirSync(projectsDir).filter(d => {
            return fs.statSync(path.join(projectsDir, d)).isDirectory() &&
                   d.toLowerCase().includes(projectSlug.toLowerCase().substring(0, 10));
        });

        if (dirs.length === 0) {
            console.error(`ERROR: No project directory found for: ${projectSlug}`);
            console.error(`       Available projects in ${projectsDir}:`);
            const allDirs = fs.readdirSync(projectsDir).filter(d =>
                fs.statSync(path.join(projectsDir, d)).isDirectory()
            ).slice(0, 5);
            allDirs.forEach(d => console.error(`       - ${d}`));
            return null;
        }

        // Use the first matching directory
        const matchedDir = path.join(projectsDir, dirs[0]);
        return findMostRecentJsonl(matchedDir);
    }

    return findMostRecentJsonl(projectDir);
}

/**
 * Find the most recent JSONL file in a directory
 * Excludes subagent files (prefers main session file)
 */
function findMostRecentJsonl(directory) {
    if (!fs.existsSync(directory)) return null;

    const files = fs.readdirSync(directory)
        .filter(f => f.endsWith('.jsonl') && !f.includes('subagent'))
        .map(f => ({
            name: f,
            path: path.join(directory, f),
            mtime: fs.statSync(path.join(directory, f)).mtime.getTime()
        }))
        .sort((a, b) => b.mtime - a.mtime);

    if (files.length === 0) {
        // Check subdirectories
        const subdirs = fs.readdirSync(directory)
            .filter(d => fs.statSync(path.join(directory, d)).isDirectory());

        for (const subdir of subdirs) {
            const subFiles = fs.readdirSync(path.join(directory, subdir))
                .filter(f => f.endsWith('.jsonl'))
                .map(f => ({
                    name: f,
                    path: path.join(directory, subdir, f),
                    mtime: fs.statSync(path.join(directory, subdir, f)).mtime.getTime()
                }))
                .sort((a, b) => b.mtime - a.mtime);

            if (subFiles.length > 0) {
                console.log(`INFO: Found session in subdirectory: ${subdir}`);
                return subFiles[0].path;
            }
        }

        console.error(`ERROR: No JSONL files found in ${directory}`);
        return null;
    }

    console.log(`INFO: Found session: ${files[0].name}`);
    return files[0].path;
}

/**
 * Get framework root directory
 */
function getFrameworkRoot() {
    const envRoot = process.env.FRAMEWORK_ROOT || process.env.CLAUDE_PROJECT_DIR;
    if (envRoot) return path.resolve(envRoot);

    let current = process.cwd();
    if (fs.existsSync(path.join(current, '.claude'))) return current;

    let probe = current;
    while (path.dirname(probe) !== probe) {
        probe = path.dirname(probe);
        if (fs.existsSync(path.join(probe, '.claude'))) return probe;
    }

    return current;
}

/**
 * Main analysis function
 */
async function analyzeSession(jsonlPath, outputPath = null) {
    if (!fs.existsSync(jsonlPath)) {
        console.error(`ERROR: JSONL file not found: ${jsonlPath}`);
        process.exit(1);
    }

    console.log(`Session Analyzer v${CONFIG.version}`);
    console.log(`Analyzing: ${jsonlPath}`);

    const findings = [];
    let lineCount = 0;
    let errorCount = 0;

    // Stream read the JSONL file
    const fileStream = fs.createReadStream(jsonlPath, { encoding: 'utf8' });
    const rl = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity
    });

    for await (const line of rl) {
        lineCount++;
        try {
            const lineFindings = analyzeLine(line, lineCount);
            findings.push(...lineFindings);
        } catch (e) {
            errorCount++;
        }
    }

    console.log(`Processed ${lineCount} lines`);

    // Process findings
    const processedFindings = processFindings(findings);
    const stats = generateStats(processedFindings);

    console.log(`Findings: ${stats.total} total`);
    console.log(`  Knowledge: ${stats.by_type.knowledge}`);
    console.log(`  Positive: ${stats.by_type.positive}`);
    console.log(`  Negative: ${stats.by_type.negative}`);
    console.log(`  Memory: ${stats.by_type.memory}`);

    // Build output object
    const output = {
        meta: {
            version: CONFIG.version,
            analyzed_at: new Date().toISOString(),
            source_file: jsonlPath,
            lines_processed: lineCount,
            errors: errorCount,
        },
        stats,
        findings: processedFindings,
        model_prompt: generateModelPrompt(processedFindings, stats),
    };

    // Determine output path
    const root = getFrameworkRoot();
    if (!outputPath) {
        const outputDir = path.join(root, CONFIG.defaultOutputDir);
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }
        const sessionName = path.basename(jsonlPath, '.jsonl');
        outputPath = path.join(outputDir, `session-analysis-${sessionName}.json`);
    }

    // Write output
    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf8');
    console.log(`Output written: ${outputPath}`);

    return { outputPath, stats };
}

/**
 * Generate prompt for model categorization
 */
function generateModelPrompt(findings, stats) {
    return {
        instruction: 'Review the findings below and categorize each into the appropriate memory type.',
        categories: {
            frameworkMemory: {
                prefix: 'K-XXXXXX',
                description: 'Knowledge entries: architectural decisions, patterns discovered, solutions, configurations',
                criteria: 'High confidence (>0.7), actionable knowledge, reusable patterns',
            },
            maisMemory_positive: {
                prefix: 'P-XXXXXX',
                description: 'Positive behavior patterns: successful approaches, user approvals, elegant solutions',
                criteria: 'User satisfaction indicators, successful implementations, quality patterns',
            },
            maisMemory_negative: {
                prefix: 'N-XXXXXX',
                description: 'Negative behavior patterns: errors, corrections needed, failed approaches',
                criteria: 'Error patterns, user corrections, inefficiencies to avoid',
            },
            explicitMemory: {
                prefix: 'M-XXXXXX',
                description: 'Explicit memory requests: user directly asks to remember/memorize something',
                criteria: 'User says "recuerda", "graba a fuego", "memoriza", "no olvides", etc.',
            },
        },
        suggested_actions: {
            high_confidence_knowledge: findings.knowledge
                .filter(f => f.confidence >= 0.8)
                .slice(0, 5)
                .map(f => ({
                    line: f.line,
                    heuristic: f.heuristic,
                    preview: f.content_preview?.substring(0, 100),
                    suggestion: 'Consider for frameworkMemory entry',
                })),
            critical_negative: findings.negative
                .filter(f => f.confidence >= 0.8)
                .slice(0, 5)
                .map(f => ({
                    line: f.line,
                    heuristic: f.heuristic,
                    preview: f.content_preview?.substring(0, 100),
                    suggestion: 'Consider for maisMemory negative pattern',
                })),
            explicit_memory_requests: findings.memory
                .filter(f => f.confidence >= 0.9)
                .slice(0, 5)
                .map(f => ({
                    line: f.line,
                    heuristic: f.heuristic,
                    preview: f.content_preview?.substring(0, 100),
                    suggestion: 'PRIORITY: User explicitly requested to remember this',
                })),
        },
    };
}

// ============================================================================
// CLI
// ============================================================================

function printUsage() {
    console.log(`
Session Analyzer - MAIS+ Framework v${CONFIG.version}

Parses session JSONL files with BRUTAL heuristics to extract memory patterns.

Usage: node session-analyzer.js [session_jsonl_path] [output_path]

Arguments:
  session_jsonl_path  Optional: Path to session JSONL file
                      If not provided, auto-detects current session
  output_path         Optional output path (default: .claude/Framework/temp/agents/)

Auto-Detection:
  1. Uses CLAUDE_SESSION_FILE env var if set
  2. Searches in ~/.claude/projects/<project-slug>/
  3. Finds most recent .jsonl file (excludes subagent files)

Environment:
  CLAUDE_SESSION_FILE  Path to current session JSONL (auto-set by Claude Code)
  FRAMEWORK_ROOT       Override framework root detection

Examples:
  # Auto-detect current session
  node session-analyzer.js

  # Specific session file
  node session-analyzer.js /path/to/session.jsonl

  # With custom output
  node session-analyzer.js session.jsonl ./output/analysis.json
`);
}

async function main() {
    const args = process.argv.slice(2);

    if (args[0] === '--help' || args[0] === '-h') {
        printUsage();
        process.exit(0);
    }

    // Auto-detect session file if not provided
    let jsonlPath = args[0] || null;
    const outputPath = args[1] || null;

    if (!jsonlPath) {
        console.log('INFO: No session file provided. Auto-detecting...');
        jsonlPath = findCurrentSessionFile();
        if (!jsonlPath) {
            console.error('ERROR: Could not auto-detect session file.');
            console.error('       Please provide a path or set CLAUDE_SESSION_FILE');
            printUsage();
            process.exit(1);
        }
    }

    try {
        await analyzeSession(jsonlPath, outputPath);
        process.exit(0);
    } catch (error) {
        console.error(`ERROR: ${error.message}`);
        process.exit(1);
    }
}

// Export for module usage
module.exports = {
    analyzeSession,
    analyzeLine,
    processFindings,
    generateStats,
    findCurrentSessionFile,
    getClaudeProjectsDir,
    getProjectSlug,
    KNOWLEDGE_HEURISTICS,
    POSITIVE_HEURISTICS,
    NEGATIVE_HEURISTICS,
    MEMORY_HEURISTICS,
    CONFIG
};

// Run CLI if executed directly
if (require.main === module) {
    main();
}

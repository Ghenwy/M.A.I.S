'use strict';
/**
 * @owner mais_ops_docs_one
 * Session Heuristics - MAIS+ Framework v10.3.2
 *
 * Configuration and heuristic arrays for session analysis.
 * Extracted from session-analyzer.js for modular architecture.
 *
 * Exports: CONFIG, KNOWLEDGE_HEURISTICS, POSITIVE_HEURISTICS,
 *          NEGATIVE_HEURISTICS, MEMORY_HEURISTICS
 *
 * @author MAIS+ Framework
 * @version 1.0.0
 */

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
 * @owner mais_ops_docs_one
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
 * @owner mais_ops_docs_one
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
 * @owner mais_ops_docs_one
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
 * @owner mais_ops_docs_one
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
// STRUCTURED KNOWLEDGE HEURISTICS v2.4.0
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * STRUCTURED Knowledge Heuristics - REQUIRES DECISION + REASONING
 *
 * These patterns are STRICTER and require the entry to contain BOTH:
 * 1. A clear decision/choice
 * 2. A reasoning/justification (WHY)
 *
 * Matches from these patterns get HIGHER PRIORITY and must include
 * structured data extraction for WHY/HOW/CONTEXT.
 *
 * Pattern format: Each pattern MUST capture decision + reason together
 */
const STRUCTURED_KNOWLEDGE_HEURISTICS = [
    {
        name: 'decision_with_reason_es',
        patterns: [
            // ESPAÑOL - Decisión con justificación explícita
            /(?:usar|utilizar|implementar|adoptar|aplicar)\s+[\w\s]+\s+(?:porque|ya que|dado que|puesto que|debido a|gracias a)/i,
            /(?:la solución|el enfoque|el patrón|la arquitectura)\s+(?:es|será)\s+[\w\s]+\s+(?:porque|ya que|para|con el fin de)/i,
            /(?:decidí|decidimos|elegí|elegimos|seleccioné|opté)\s+[\w\s]+\s+(?:porque|ya que|dado que|para)/i,
            /(?:lo mejor|lo correcto|lo ideal|lo adecuado)\s+(?:es|sería)\s+[\w\s]+\s+(?:porque|ya que|para)/i,
            /(?:vamos a|hay que|es necesario)\s+[\w\s]+\s+(?:para|con el fin de|con objeto de|con el objetivo de)/i,
            /(?:la razón|el motivo|la causa)\s+(?:de usar|de elegir|de implementar)\s+[\w\s]+\s+(?:es|fue)/i,
        ],
        weight: 0.95, // Higher than regular knowledge
        category: 'structured_knowledge',
        requires_extraction: true,
        structure_fields: ['decision', 'reason', 'context']
    },
    {
        name: 'decision_with_reason_en',
        patterns: [
            // ENGLISH - Decision with explicit reasoning
            /(?:use|using|implement|adopt|apply)\s+[\w\s]+\s+(?:because|since|given that|due to|as it)/i,
            /(?:the solution|the approach|the pattern|the architecture)\s+(?:is|will be)\s+[\w\s]+\s+(?:because|since|to|in order to)/i,
            /(?:decided|chose|selected|opted)\s+(?:to\s+)?[\w\s]+\s+(?:because|since|given that|to|for)/i,
            /(?:the best|the correct|the ideal|the right)\s+(?:way|approach|solution)\s+(?:is|would be)\s+[\w\s]+\s+(?:because|since|to)/i,
            /(?:we will|we need to|it's necessary to)\s+[\w\s]+\s+(?:to|in order to|for the purpose of)/i,
            /(?:the reason|the motivation|the cause)\s+(?:for using|for choosing|for implementing)\s+[\w\s]+\s+(?:is|was)/i,
        ],
        weight: 0.95,
        category: 'structured_knowledge',
        requires_extraction: true,
        structure_fields: ['decision', 'reason', 'context']
    },
    {
        name: 'solution_with_cause',
        patterns: [
            // ESPAÑOL - Solución con causa raíz
            /(?:el problema|el error|el fallo|el bug)\s+(?:era|estaba|fue)\s+[\w\s]+\s*,\s*(?:así que|por lo que|entonces|así que)\s+[\w\s]+/i,
            /(?:la causa raíz|el origen|la razón)\s+(?:del problema|del error|del fallo)\s+(?:era|fue)\s+[\w\s]+/i,
            /(?:para solucionar|para arreglar|para corregir)\s+[\w\s]+\s*,\s*(?:hay que|es necesario|debemos)/i,
            // ENGLISH - Solution with root cause
            /(?:the problem|the error|the issue|the bug)\s+(?:was|is)\s+[\w\s]+\s*,\s*(?:so|therefore|thus)\s+[\w\s]+/i,
            /(?:the root cause|the origin|the reason)\s+(?:of the problem|of the error|of the failure)\s+(?:was|is)\s+[\w\s]+/i,
            /(?:to fix|to solve|to resolve)\s+[\w\s]+\s*,\s*(?:we need to|we must|it's necessary to)/i,
        ],
        weight: 0.92,
        category: 'structured_solution',
        requires_extraction: true,
        structure_fields: ['problem', 'cause', 'solution']
    },
    {
        name: 'pattern_with_rule',
        patterns: [
            // ESPAÑOL - Patrón con regla de aplicación
            /(?:cuando|siempre que|en caso de|si)\s+[\w\s]+\s*,\s*(?:usar|aplicar|hacer|evitar)/i,
            /(?:la regla|la convención|el estándar)\s+(?:es|dice|establece)\s+[\w\s]+\s+(?:cuando|si|en caso de)/i,
            /(?:buena práctica|mejor práctica|recomendación)\s*:\s*[\w\s]+\s+(?:para|cuando|en)/i,
            // ENGLISH - Pattern with application rule
            /(?:when|whenever|in case of|if)\s+[\w\s]+\s*,\s*(?:use|apply|do|avoid)/i,
            /(?:the rule|the convention|the standard)\s+(?:is|says|states)\s+[\w\s]+\s+(?:when|if|in case of)/i,
            /(?:best practice|recommendation)\s*:\s*[\w\s]+\s+(?:for|when|in)/i,
        ],
        weight: 0.90,
        category: 'structured_pattern',
        requires_extraction: true,
        structure_fields: ['trigger', 'action', 'context']
    },
    {
        name: 'api_contract_structured',
        patterns: [
            // API contracts with explicit structure
            /(?:endpoint|api|route)\s+[\w\/]+\s+(?:returns?|accepts?|requires?)\s+[\w\s]+\s+(?:with|containing|including)/i,
            /(?:GET|POST|PUT|DELETE|PATCH)\s+[\w\/]+\s+(?:returns?|accepts?|requires?)\s+[\w\s]+/i,
            /(?:request|response)\s+(?:body|payload)\s+(?:must|should|contains?)\s+[\w\s]+/i,
        ],
        weight: 0.88,
        category: 'structured_api',
        requires_extraction: true,
        structure_fields: ['endpoint', 'method', 'payload', 'response']
    },
];

/**
 * @owner mais_ops_docs_one
 * Configuration for knowledge quality thresholds
 */
const QUALITY_CONFIG = {
    // Minimum structure score to accept (out of 4: decision, reason, context, constraint)
    minStructureScore: 2,
    // Patterns that indicate LOW VALUE and should be rejected even if matched
    lowValueIndicators: [
        /^voy a /i,
        /^vamos a /i,
        /^i'm going to /i,
        /^i will /i,
        /^let me /i,
        /^now i /i,
    ],
    // Minimum confidence to write to memory
    minConfidenceToWrite: 0.80,
};

module.exports = {
    CONFIG,
    KNOWLEDGE_HEURISTICS,
    POSITIVE_HEURISTICS,
    NEGATIVE_HEURISTICS,
    MEMORY_HEURISTICS,
    STRUCTURED_KNOWLEDGE_HEURISTICS,
    QUALITY_CONFIG,
};

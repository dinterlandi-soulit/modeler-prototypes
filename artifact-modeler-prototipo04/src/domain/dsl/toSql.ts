/**
 * Traductor DSL español → SQL.
 *
 * Patrones soportados (vistos en SoulIT/process.json y en
 * Banco Galicia/Ejemplo de respuesta/clientes_empresas.json):
 *
 *  - Asignación directa:           "campo"                              → campo
 *  - "Asignación directa" textual: "Asignación directa"                 → (vacío + warning)
 *  - Constante:                    "Constante = 'X'"                    → 'X'
 *  - Cast:                         "CAST(x AS T)"                       → CAST(x AS T)
 *  - If/elif chain (flat):         "SI A ENTONCES B SINO SI C ENTONCES D SINO E"
 *                                                                       → CASE WHEN A THEN B WHEN C THEN D ELSE E END
 *  - Predicado "es una fecha valida": expr es una fecha v[aá]lida       → TRIM(expr) ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
 *  - Predicado "es numérico":      expr es num[eé]rico                  → expr ~ '^-?[0-9]+(\.[0-9]+)?$'
 *  - Concat con `+`:               '...' + x  (en contexto de strings)  → '...' || x
 *  - Clave subrogada:              "clave subrogada hash(a, b)"         → MD5(COALESCE(a,'') || COALESCE(b,''))
 *
 * Preprocessing:
 *  - Strip de comentarios trailing del Excel ("En caso de que ... -->")
 *  - Normalización de newlines/whitespace
 *  - Variantes en inglés (Else → SINO) y typos del Excel (Asiganación → Asignación)
 *
 * Casos no soportados (ej. SI anidado dentro de ENTONCES) → fallback con TODO + warning.
 */

export interface TranslateResult {
  sql: string;
  warnings: string[];
}

/** Limpia el DSL crudo: strip comentarios, normaliza idioma y whitespace. */
function preprocess(input: string): string {
  let s = input;

  // 1) Strip comentarios "En caso de que ... -->" o "En caso de que ... <fin>"
  s = s.replace(/En caso de que[\s\S]*$/i, '');
  // 2) Strip puntero "-->"  trailing
  s = s.replace(/-->\s*$/g, '');
  // 3) Strip bloques (* ... *)
  s = s.replace(/\(\*[\s\S]*?\*\)/g, '');

  // 4) Normalizar newlines a espacios y colapsar
  s = s.replace(/\r\n?/g, '\n').replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();

  // 5) Variantes idiomáticas
  s = s.replace(/\bElse\b/gi, 'SINO');
  s = s.replace(/Asiganaci[oó]n/gi, 'Asignación');
  s = s.replace(/asignacion/gi, 'Asignación');

  return s;
}

/** Heurística: ¿es un IF chain "plano" (sin SI anidado dentro de THEN)? */
function detectFlatIfChain(input: string): boolean {
  const stripped = input.replace(/\bSINO\s+SI\b/gi, '___ELIF___');
  const siCount = (stripped.match(/\bSI\b/gi) || []).length;
  return siCount === 1;
}

/** Convierte SI/ENTONCES/SINO a CASE/WHEN/THEN/ELSE/END. */
function translateIfChain(input: string, warnings: string[]): string {
  if (!detectFlatIfChain(input)) {
    warnings.push(
      'SI anidado detectado — el traductor MVP solo soporta IF chain plano. Embebiendo DSL como comentario.',
    );
    return `/* TODO traducir DSL anidado: ${input.replace(/\*\//g, '* /')} */`;
  }

  let s = input;
  // SINO SI → WHEN
  s = s.replace(/\bSINO\s+SI\b/gi, ' WHEN ');
  // SI inicial → CASE WHEN
  s = s.replace(/^\s*SI\b/i, 'CASE WHEN');
  // ENTONCES → THEN
  s = s.replace(/\bENTONCES\b/gi, ' THEN ');
  // SINO → ELSE
  s = s.replace(/\bSINO\b/gi, ' ELSE ');
  s = s.trim() + ' END';
  // colapsar espacios
  s = s.replace(/\s+/g, ' ').trim();

  // Predicados domain-specific
  s = applyPredicates(s, warnings);
  // Concat con + en contexto string
  s = applyConcatOperator(s);
  return s;
}

/** Reescribe predicados en español ("es una fecha valida", "es numérico") a regex SQL. */
function applyPredicates(sql: string, warnings: string[]): string {
  let s = sql;

  // expr es una fecha v[aá]lida → TRIM(expr) ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
  s = s.replace(
    /\bWHEN\s+(.+?)\s+es\s+una\s+fecha\s+v[aá]lida\b/gi,
    (_m, expr: string) =>
      `WHEN TRIM(${expr.trim()}) ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'`,
  );

  // expr es num[eé]rico → expr ~ '^-?[0-9]+(\.[0-9]+)?$'
  s = s.replace(
    /\bWHEN\s+(.+?)\s+es\s+num[eé]ric[oa]\b/gi,
    (_m, expr: string) =>
      `WHEN ${expr.trim()} ~ '^-?[0-9]+(\\.[0-9]+)?$'`,
  );

  // Detectar predicados sin "WHEN" (fuera de CASE) y warn
  if (/\bes\s+(una\s+fecha\s+v[aá]lida|num[eé]ric[oa])\b/i.test(s)) {
    warnings.push(
      'Predicado en español detectado fuera de un CASE WHEN — no se reescribió.',
    );
  }

  return s;
}

/** En contexto de strings, convierte `+` (concatenación intencional) a `||`. */
function applyConcatOperator(sql: string): string {
  const hasStringContext =
    /'[^']*'|\bSUBSTR(?:ING)?\s*\(|\bCONCAT\s*\(/i.test(sql);
  if (!hasStringContext) return sql;
  // reemplaza " + " (con espacios) por " || "
  return sql.replace(/(\S)\s+\+\s+(\S)/g, '$1 || $2');
}

function translateConstant(input: string): string | null {
  const m = input.match(/^Constante\s*=\s*(.+?)\s*$/i);
  if (!m) return null;
  const val = m[1].trim();
  if (/^'.*'$/.test(val)) return val;
  if (/^".*"$/.test(val)) return `'${val.slice(1, -1).replace(/'/g, "''")}'`;
  if (/^-?\d+(\.\d+)?$/.test(val)) return val;
  return `'${val.replace(/'/g, "''")}'`;
}

function translateHash(input: string): string | null {
  const m = input.match(/clave\s+subrogada\s+hash\s*\(\s*(.+?)\s*\)\s*$/i);
  if (!m) return null;
  const args = m[1]
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
  if (args.length === 0) return null;
  const parts = args.map((a) => `COALESCE(${a}, '')`).join(' || ');
  return `MD5(${parts})`;
}

export function translateDsl(input: string | undefined | null): TranslateResult {
  const warnings: string[] = [];
  if (!input) return { sql: '', warnings };

  const cleaned = preprocess(input);
  if (!cleaned) return { sql: '', warnings };

  // 1) Constante
  const constSql = translateConstant(cleaned);
  if (constSql != null) return { sql: constSql, warnings };

  // 2) Hash
  const hashSql = translateHash(cleaned);
  if (hashSql != null) return { sql: hashSql, warnings };

  // 3) If chain
  if (/\bSI\b/i.test(cleaned) && /\bENTONCES\b/i.test(cleaned)) {
    return { sql: translateIfChain(cleaned, warnings), warnings };
  }

  // 4) "Asignación directa" textual sin nombre de campo
  if (/^asignaci[oó]n\s+directa$/i.test(cleaned)) {
    warnings.push(
      'Expresión "Asignación directa" sin nombre de campo — el SQL emitido queda vacío. Reemplazá por el nombre del campo origen.',
    );
    return { sql: '', warnings };
  }

  // 5) Literal pass-through
  return { sql: cleaned, warnings };
}

export function translateDslOrPlaceholder(
  input: string | undefined | null,
  fallback: string,
): TranslateResult {
  const r = translateDsl(input);
  if (r.sql) return r;
  return {
    sql: fallback,
    warnings: [...r.warnings, `Transformación vacía — usando placeholder: ${fallback}`],
  };
}

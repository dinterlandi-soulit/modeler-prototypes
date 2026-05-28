import type { Mapping } from '@/types/process'

/**
 * Traduce un mapping a una expresión SQL (lo que va antes del AS en el SELECT).
 *
 * Cobertura actual del DSL:
 *  - DIRECT_MAPPING       → `source.field` (pass-through)
 *  - FUNCTION             → `function` (con normalización para ODATE)
 *  - TRANSFORMATION:
 *      - Constante = 'X'                       → 'X' (literal SQL)
 *      - clave subrogada hash(c1, c2, ...)     → MD5(COALESCE(CAST(c1 AS VARCHAR),'') || '-' || ...)
 *      - Si <cond> Entonces <a> Sino <b>       → CASE WHEN <cond> THEN <a> ELSE <b> END
 *        (chain Sino Si → múltiples WHEN; case-insensitive)
 *      - CAST(...) / Concat (||) / SQL crudo  → pass-through
 *
 * Post-procesamiento:
 *  - `+` adyacente a literal de string → `||` (estilo T-SQL → Redshift)
 *
 * Lo NO cubierto todavía:
 *  - Nesting en el THEN de una rama Si-Entonces-Sino
 *  - Normalización de comillas dobles a simples
 *  - Subquery DEFAULT del DSL del Excel
 */
export function translateMapping(m: Mapping): string {
  let result: string
  if (m.type === 'DIRECT_MAPPING') {
    result = m.source.field || 'NULL'
  } else if (m.type === 'FUNCTION') {
    result = translateFunction(m.function)
  } else {
    result = translateTransformation(m.transformation)
  }
  return normalizeStringConcatPlus(result)
}

function translateFunction(fn: string): string {
  const t = fn.trim()
  if (!t) return 'NULL'
  if (/^ODATE(\s|$)/i.test(t)) return 'CURRENT_DATE'
  return t
}

export function translateTransformation(s: string): string {
  const t = s.trim()
  if (!t) return 'NULL'

  // Constante = 'X' (o sin comillas)
  const cm = /^Constante\s*=\s*(.+)$/i.exec(t)
  if (cm) {
    let val = cm[1]!.trim()
    if (/^['"]/.test(val) && /['"]$/.test(val)) {
      val = val.slice(1, -1)
    }
    return `'${val}'`
  }

  // clave subrogada hash(c1, c2, ...)
  const hm = /^clave\s+subrogada\s+hash\s*\((.*)\)\s*$/i.exec(t)
  if (hm) {
    const cols = hm[1]!
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
    if (cols.length === 0) return `MD5('')`
    const parts = cols.map((c) => `COALESCE(CAST(${c} AS VARCHAR), '')`)
    return `MD5(${parts.join(" || '-' || ")})`
  }

  // Si ... Entonces ... Sino ...
  if (/^Si\s/i.test(t)) {
    const translated = translateCondition(t)
    if (translated !== t) return translated
  }

  // CAST(...) / Concat (||) / SQL crudo → pass-through
  return t
}

// ─── Si-Entonces-Sino: parser + builder estructural ──────────────────────────

export type ParsedCondition = {
  branches: Array<{ cond: string; then: string }>
  elseExpr: string
}

type Tok =
  | { type: 'KW'; v: 'SI' | 'ENTONCES' | 'SINO' }
  | { type: 'TXT'; v: string }

function tokenize(s: string): Tok[] {
  const toks: Tok[] = []
  const re = /\b(Si|Entonces|Sino)\b/gi
  let last = 0
  for (const m of s.matchAll(re)) {
    const idx = m.index!
    if (idx > last) {
      const txt = s.slice(last, idx).trim()
      if (txt) toks.push({ type: 'TXT', v: txt })
    }
    toks.push({
      type: 'KW',
      v: m[1]!.toUpperCase() as 'SI' | 'ENTONCES' | 'SINO',
    })
    last = idx + m[1]!.length
  }
  if (last < s.length) {
    const txt = s.slice(last).trim()
    if (txt) toks.push({ type: 'TXT', v: txt })
  }
  return toks
}

/**
 * Parsea un DSL `Si ... Entonces ... Sino ...` en su forma estructural.
 * Soporta chains `Sino Si ... Entonces ... Sino ...`.
 * Devuelve `null` si la entrada no empieza con `Si` o está malformada.
 */
export function parseCondition(dsl: string): ParsedCondition | null {
  const toks = tokenize(dsl)
  if (toks[0]?.type !== 'KW' || toks[0].v !== 'SI') return null

  const branches: Array<{ cond: string; then: string }> = []
  let elseExpr = ''
  let i = 0

  while (i < toks.length) {
    const t = toks[i]
    if (!(t.type === 'KW' && t.v === 'SI')) {
      // Texto suelto → ELSE
      let el = ''
      while (i < toks.length) {
        if (toks[i].type === 'TXT') el += ' ' + toks[i].v
        i++
      }
      elseExpr = el.trim()
      break
    }
    i++ // consumir SI

    let cond = ''
    while (
      i < toks.length &&
      !(toks[i].type === 'KW' && toks[i].v === 'ENTONCES')
    ) {
      if (toks[i].type === 'TXT') cond += ' ' + toks[i].v
      i++
    }
    cond = cond.trim()
    if (i >= toks.length) return null // malformado
    i++ // consumir ENTONCES

    let then_ = ''
    while (
      i < toks.length &&
      !(toks[i].type === 'KW' && toks[i].v === 'SINO')
    ) {
      if (toks[i].type === 'TXT') then_ += ' ' + toks[i].v
      i++
    }
    then_ = then_.trim()
    branches.push({ cond, then: then_ })

    if (i < toks.length && toks[i].type === 'KW' && toks[i].v === 'SINO') {
      i++ // consumir SINO
    } else {
      break
    }
  }

  if (branches.length === 0) return null
  return { branches, elseExpr }
}

/**
 * Construye un DSL `Si...Entonces...Sino` canónico a partir de la forma estructural.
 */
export function buildConditionDsl(p: ParsedCondition): string {
  if (p.branches.length === 0) return ''
  const parts: string[] = []
  for (let i = 0; i < p.branches.length; i++) {
    const b = p.branches[i]!
    if (i === 0) parts.push(`Si ${b.cond} Entonces ${b.then}`.trim())
    else parts.push(`Sino Si ${b.cond} Entonces ${b.then}`.trim())
  }
  if (p.elseExpr.trim()) parts.push(`Sino ${p.elseExpr}`.trim())
  return parts.join(' ')
}

export function translateCondition(dsl: string): string {
  const parsed = parseCondition(dsl)
  if (!parsed) return dsl
  const whens = parsed.branches
    .map((b) => `WHEN ${b.cond} THEN ${b.then}`)
    .join(' ')
  const elsePart = parsed.elseExpr ? ` ELSE ${parsed.elseExpr}` : ''
  return `CASE ${whens}${elsePart} END`
}

// ─── Post-procesamiento ──────────────────────────────────────────────────────

/**
 * Convierte `+` adyacente a un literal de string ('...') en `||`.
 * No toca `+` puramente numéricos.
 */
export function normalizeStringConcatPlus(s: string): string {
  let out = s
  // Repetir hasta no haber más cambios (para chains tipo 'a' + 'b' + 'c').
  for (let i = 0; i < 5; i++) {
    const next = out
      .replace(/('[^']*')\s*\+/g, '$1 ||')
      .replace(/\+\s*('[^']*')/g, '|| $1')
    if (next === out) break
    out = next
  }
  return out
}

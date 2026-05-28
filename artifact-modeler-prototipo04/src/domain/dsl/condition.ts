/**
 * Parser y builder estructural del DSL "Si <cond> Entonces <expr> Sino <expr>".
 * Soporta chains `Sino Si ...`. Case-insensitive.
 *
 * Portado de prototipo03/src/dsl/translate.ts.
 */

export interface ParsedCondition {
  branches: { cond: string; then: string }[];
  elseExpr: string;
}

type Tok =
  | { type: 'KW'; v: 'SI' | 'ENTONCES' | 'SINO' }
  | { type: 'TXT'; v: string };

function tokenize(s: string): Tok[] {
  const toks: Tok[] = [];
  const re = /\b(Si|Entonces|Sino)\b/gi;
  let last = 0;
  for (const m of s.matchAll(re)) {
    const idx = m.index!;
    if (idx > last) {
      const txt = s.slice(last, idx).trim();
      if (txt) toks.push({ type: 'TXT', v: txt });
    }
    toks.push({
      type: 'KW',
      v: m[1]!.toUpperCase() as 'SI' | 'ENTONCES' | 'SINO',
    });
    last = idx + m[1]!.length;
  }
  if (last < s.length) {
    const txt = s.slice(last).trim();
    if (txt) toks.push({ type: 'TXT', v: txt });
  }
  return toks;
}

/** Parsea el DSL en forma estructural o null si está malformado o no es SI. */
export function parseCondition(dsl: string): ParsedCondition | null {
  const toks = tokenize(dsl);
  if (toks[0]?.type !== 'KW' || toks[0].v !== 'SI') return null;

  const branches: { cond: string; then: string }[] = [];
  let elseExpr = '';
  let i = 0;

  while (i < toks.length) {
    const t = toks[i];
    if (!(t.type === 'KW' && t.v === 'SI')) {
      let el = '';
      while (i < toks.length) {
        if (toks[i].type === 'TXT') el += ' ' + (toks[i] as { v: string }).v;
        i++;
      }
      elseExpr = el.trim();
      break;
    }
    i++; // consumir SI

    let cond = '';
    while (
      i < toks.length &&
      !(toks[i].type === 'KW' && (toks[i] as { v: string }).v === 'ENTONCES')
    ) {
      if (toks[i].type === 'TXT') cond += ' ' + (toks[i] as { v: string }).v;
      i++;
    }
    cond = cond.trim();
    if (i >= toks.length) return null;
    i++; // consumir ENTONCES

    let then_ = '';
    while (
      i < toks.length &&
      !(toks[i].type === 'KW' && (toks[i] as { v: string }).v === 'SINO')
    ) {
      if (toks[i].type === 'TXT') then_ += ' ' + (toks[i] as { v: string }).v;
      i++;
    }
    then_ = then_.trim();
    branches.push({ cond, then: then_ });

    if (i < toks.length && toks[i].type === 'KW' && (toks[i] as { v: string }).v === 'SINO') {
      i++;
    } else {
      break;
    }
  }

  if (branches.length === 0) return null;
  return { branches, elseExpr };
}

/** Genera DSL canónico desde la forma estructural. */
export function buildConditionDsl(p: ParsedCondition): string {
  if (p.branches.length === 0) return '';
  const parts: string[] = [];
  for (let i = 0; i < p.branches.length; i++) {
    const b = p.branches[i]!;
    if (i === 0) parts.push(`Si ${b.cond} Entonces ${b.then}`.trim());
    else parts.push(`Sino Si ${b.cond} Entonces ${b.then}`.trim());
  }
  if (p.elseExpr.trim()) parts.push(`Sino ${p.elseExpr}`.trim());
  return parts.join(' ');
}

/** Traduce el DSL a SQL CASE WHEN. Si no parsea como SI, devuelve el input tal cual. */
export function translateCondition(dsl: string): string {
  const parsed = parseCondition(dsl);
  if (!parsed) return dsl;
  const whens = parsed.branches
    .map((b) => `WHEN ${b.cond} THEN ${b.then}`)
    .join(' ');
  const elsePart = parsed.elseExpr ? ` ELSE ${parsed.elseExpr}` : '';
  return `CASE ${whens}${elsePart} END`;
}

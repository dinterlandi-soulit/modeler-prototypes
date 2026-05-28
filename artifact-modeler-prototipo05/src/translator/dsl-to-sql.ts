// Traductor de DSL en español → SQL (Redshift-flavored).
// Cubre el mínimo viable del Excel de Banco Galicia.
// NO replicar bugs del Python (ver Análisis/02-bugs-python.md).

const KW = {
  IF: /\bSI\b/i,
  THEN: /\bENTONCES\b/i,
  ELSE: /\bSINO\b/i,
};

export type TranslateResult = {
  sql: string;
  notes: string[];
};

export function translateExpression(input: string): TranslateResult {
  const notes: string[] = [];
  let src = input.trim();
  if (!src) return { sql: "", notes };

  // hash / clave subrogada → MD5(COALESCE(...))
  // Detecta heurísticamente: contiene "hash(" o "clave subrogada" o "md5("
  const hashLike = /\b(hash|clave\s+subrogada|md5)\s*\(/i.exec(src);
  if (hashLike) {
    const args = extractParenGroup(src, hashLike.index + hashLike[0].length - 1);
    if (args) {
      const cols = args.body
        .split(/[,;]/)
        .map((c) => c.trim())
        .filter(Boolean);
      const md5 = `MD5(${cols
        .map((c) => `COALESCE(CAST(${c} AS VARCHAR), '')`)
        .join(" || '|' || ")})`;
      return { sql: md5, notes };
    }
  }

  // Constante = 'X'  → 'X'
  const constMatch = /^(?:constante|literal)\s*=\s*(.+)$/i.exec(src);
  if (constMatch) {
    return { sql: constMatch[1].trim(), notes };
  }

  // Si arranca con SI ... ENTONCES ... -> CASE WHEN
  if (KW.IF.test(src.slice(0, 4))) {
    return { sql: translateIfChain(src, notes), notes };
  }

  // SQL Server-style concat '+' → '||' cuando aparece entre strings/cols
  // Solo lo aplicamos si no hay aritmética obvia (números puros).
  const concatTranslated = translatePlusConcat(src);
  if (concatTranslated !== src) {
    return { sql: concatTranslated, notes };
  }

  // fallback: devolver tal cual (asume que ya es SQL válido)
  return { sql: src, notes };
}

// ----------- helpers -----------

function translatePlusConcat(s: string): string {
  // Heurística: reemplazar `+` por `||` solo si alguno de los operandos parece string o identificador (no número).
  // No tocar literales numéricos sumados.
  const parts = splitTopLevel(s, "+");
  if (parts.length < 2) return s;
  const looksConcat = parts.some((p) => /['"]|[a-zA-Z_]/.test(p.trim()));
  if (!looksConcat) return s;
  return parts.map((p) => p.trim()).join(" || ");
}

function translateIfChain(src: string, notes: string[]): string {
  // Parseo recursivo. Estructura esperada:
  // SI <cond> ENTONCES <then> [SINO SI <cond2> ENTONCES <then2>]* [SINO <else>]
  const tokens = tokenize(src);
  const result = parseIf(tokens, notes);
  return result.sql;
}

type Token = { kind: "SI" | "ENTONCES" | "SINO" | "TEXT"; text: string };

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  // Partimos respetando paréntesis y strings.
  const upper = src.toUpperCase();
  let i = 0;
  let acc = "";
  const flush = () => {
    if (acc.trim()) out.push({ kind: "TEXT", text: acc.trim() });
    acc = "";
  };
  while (i < src.length) {
    // strings
    const ch = src[i];
    if (ch === "'" || ch === '"') {
      const end = findStringEnd(src, i);
      acc += src.slice(i, end + 1);
      i = end + 1;
      continue;
    }
    // paréntesis: consumimos en bloque (mantiene CAST, etc. unidos)
    if (ch === "(") {
      const end = findParenEnd(src, i);
      acc += src.slice(i, end + 1);
      i = end + 1;
      continue;
    }
    // palabra reservada en boundary
    const boundary =
      i === 0 || /[^A-Za-zÁÉÍÓÚÑáéíóúñ_0-9]/.test(src[i - 1] ?? " ");
    if (boundary) {
      if (upper.startsWith("SI ", i) || upper.startsWith("SI\t", i)) {
        flush();
        out.push({ kind: "SI", text: "SI" });
        i += 2;
        continue;
      }
      if (upper.startsWith("ENTONCES", i)) {
        const after = src[i + 8];
        if (!after || /\s/.test(after)) {
          flush();
          out.push({ kind: "ENTONCES", text: "ENTONCES" });
          i += 8;
          continue;
        }
      }
      if (upper.startsWith("SINO", i)) {
        const after = src[i + 4];
        if (!after || /\s/.test(after)) {
          flush();
          out.push({ kind: "SINO", text: "SINO" });
          i += 4;
          continue;
        }
      }
    }
    acc += ch;
    i++;
  }
  flush();
  return out;
}

function parseIf(tokens: Token[], notes: string[]): { sql: string } {
  // tokens DEBE empezar con SI
  if (tokens.length === 0 || tokens[0].kind !== "SI") {
    return { sql: tokens.map((t) => t.text).join(" ") };
  }
  const whens: { cond: string; then: string }[] = [];
  let elseExpr: string | undefined;

  let i = 0;
  while (i < tokens.length) {
    if (tokens[i].kind !== "SI") {
      notes.push(`Token inesperado en posición ${i}: ${tokens[i].text}`);
      break;
    }
    i++; // consume SI
    // condition until ENTONCES
    const condParts: string[] = [];
    while (i < tokens.length && tokens[i].kind !== "ENTONCES") {
      condParts.push(tokens[i].text);
      i++;
    }
    if (i >= tokens.length) {
      notes.push("Falta ENTONCES después de una condición SI");
      break;
    }
    i++; // consume ENTONCES
    // then until SINO
    const thenParts: string[] = [];
    while (i < tokens.length && tokens[i].kind !== "SINO") {
      thenParts.push(tokens[i].text);
      i++;
    }
    whens.push({
      cond: condParts.join(" ").trim(),
      then: thenParts.join(" ").trim(),
    });
    if (i >= tokens.length) break;
    // consume SINO
    i++;
    // ¿Otro SI? o else literal?
    if (tokens[i]?.kind === "SI") {
      continue;
    }
    const elseParts: string[] = [];
    while (i < tokens.length && tokens[i].kind !== "SI") {
      elseParts.push(tokens[i].text);
      i++;
    }
    elseExpr = elseParts.join(" ").trim();
    if (i < tokens.length) {
      notes.push("SI extra encontrado después de una rama ELSE — se ignora");
      break;
    }
  }

  const sqlLines: string[] = [];
  sqlLines.push("CASE");
  for (const w of whens) {
    sqlLines.push(
      `  WHEN ${translatePlusConcat(w.cond)} THEN ${translatePlusConcat(w.then)}`
    );
  }
  if (elseExpr !== undefined) {
    sqlLines.push(`  ELSE ${translatePlusConcat(elseExpr)}`);
  }
  sqlLines.push("END");
  return { sql: sqlLines.join("\n") };
}

function findStringEnd(src: string, start: number): number {
  const q = src[start];
  let i = start + 1;
  while (i < src.length) {
    if (src[i] === "\\" && i + 1 < src.length) {
      i += 2;
      continue;
    }
    if (src[i] === q) return i;
    i++;
  }
  return src.length - 1;
}

function findParenEnd(src: string, start: number): number {
  let depth = 0;
  let i = start;
  while (i < src.length) {
    if (src[i] === "'" || src[i] === '"') {
      i = findStringEnd(src, i) + 1;
      continue;
    }
    if (src[i] === "(") depth++;
    else if (src[i] === ")") {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return src.length - 1;
}

function extractParenGroup(src: string, openIdx: number) {
  if (src[openIdx] !== "(") return null;
  const close = findParenEnd(src, openIdx);
  return { body: src.slice(openIdx + 1, close), end: close };
}

function splitTopLevel(s: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let acc = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === "'" || ch === '"') {
      const end = findStringEnd(s, i);
      acc += s.slice(i, end + 1);
      i = end + 1;
      continue;
    }
    if (ch === "(") {
      depth++;
      acc += ch;
      i++;
      continue;
    }
    if (ch === ")") {
      depth--;
      acc += ch;
      i++;
      continue;
    }
    if (depth === 0 && s.slice(i, i + sep.length) === sep) {
      out.push(acc);
      acc = "";
      i += sep.length;
      continue;
    }
    acc += ch;
    i++;
  }
  if (acc) out.push(acc);
  return out;
}

// ----------- Para mappings de tipo FUNCTION -----------
// La función ODATE en el Excel se refiere a la fecha de proceso.
// Lo dejamos como un placeholder Jinja para que dbt lo resuelva con var('process_date').
const FUNCTION_LOOKUP: Record<string, string> = {
  ODATE: "{{ var('process_date', run_started_at) }}::date",
};

export function translateFunction(raw: string): string {
  const trimmed = raw.trim();
  const head = trimmed.split(/\s+/)[0]?.toUpperCase() ?? "";
  if (FUNCTION_LOOKUP[head]) return FUNCTION_LOOKUP[head];
  // fallback: devolver como literal comentario
  return `/* FUNCTION: ${trimmed.replace(/\*\//g, "* /")} */ NULL`;
}

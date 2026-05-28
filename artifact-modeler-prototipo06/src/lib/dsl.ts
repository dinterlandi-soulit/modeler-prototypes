// Traductor del DSL en español del Excel/JSON al SQL para Redshift (dbt-compatible).
//
// Soporta:
//   - SI <cond> ENTONCES <then> SINO <else>   →  CASE WHEN ... THEN ... ELSE ... END
//     (anidaciones de SI ... SINO SI ... resuelven a CASE WHEN ... WHEN ... ELSE ...)
//   - hash(a, b, c)                            →  MD5(COALESCE(CAST(a AS VARCHAR),'') || ...)
//   - 'literal' / "literal"                    →  passthrough con comillas SQL
//   - identificadores y todo lo demás          →  passthrough
//   - '+' como concatenación                   →  '||' (Redshift)
//
// Pragmático y permisivo: si no parsea, pasa el texto crudo.

export function dslToSql(input: string): string {
  if (!input) return '';
  const s = input.trim();
  if (!s) return '';

  // Caso especial: anidación de SI ... ENTONCES ... SINO SI ... → CASE WHEN ...
  if (/^SI\s/i.test(s)) {
    const parts = parseIfChain(s);
    if (parts) {
      const whens = parts.cases
        .map((c) => `        WHEN ${normalize(c.condition)} THEN ${normalize(c.thenBranch)}`)
        .join('\n');
      return `CASE\n${whens}\n        ELSE ${normalize(parts.elseBranch)}\n    END`;
    }
  }

  // Caso especial: hash(...)
  const hashMatch = s.match(/^hash\s*\(\s*(.+)\s*\)\s*$/i);
  if (hashMatch) {
    const fields = splitTopLevelCommas(hashMatch[1]).map((f) => f.trim());
    return `MD5(${fields.map((f) => `COALESCE(CAST(${normalize(f)} AS VARCHAR), '')`).join(' || ')})`;
  }

  return normalize(s);
}

// Reemplazos puntuales de concatenación + DSL bookkeeping.
function normalize(expr: string): string {
  const trimmed = expr.trim();
  // '+' fuera de literales → '||' (concat Redshift). Heurística simple: si entre dos identificadores/strings.
  return trimmed.replace(/(?<=[\w'\)"])\s*\+\s*(?=[\w'\("])/g, ' || ');
}

interface IfChain {
  cases: { condition: string; thenBranch: string }[];
  elseBranch: string;
}

function parseIfChain(s: string): IfChain | null {
  // Algoritmo: tokenizar respetando paréntesis y strings, dividir en bloques SI/ENTONCES/SINO.
  // Por simplicidad usamos split por keywords con lookahead que respete comillas:
  // - Identificamos la "topmost" cadena SI ... SINO SI ... SINO X.

  const cases: { condition: string; thenBranch: string }[] = [];
  let rest = s;
  while (true) {
    const m = matchIfThen(rest);
    if (!m) return null;
    cases.push({ condition: m.condition, thenBranch: m.thenBranch });
    rest = m.elseRest.trim();
    if (/^SI\s/i.test(rest)) {
      continue; // anidado: seguimos
    } else {
      return { cases, elseBranch: rest };
    }
  }
}

// Matchea "SI <cond> ENTONCES <then> SINO <rest>" en el inicio de la cadena.
// Respeta paréntesis y strings.
function matchIfThen(
  s: string,
): { condition: string; thenBranch: string; elseRest: string } | null {
  if (!/^SI\s/i.test(s)) return null;
  const afterSi = s.slice(2).trimStart();

  const cond = readUntilKeyword(afterSi, 'ENTONCES');
  if (!cond) return null;

  const afterEntonces = afterSi.slice(cond.length).replace(/^ENTONCES\s+/i, '');

  const thenBranch = readUntilKeyword(afterEntonces, 'SINO');
  if (!thenBranch) return null;

  const afterSino = afterEntonces.slice(thenBranch.length).replace(/^SINO\s+/i, '');

  return {
    condition: cond.trim(),
    thenBranch: thenBranch.trim(),
    elseRest: afterSino,
  };
}

function readUntilKeyword(s: string, kw: string): string | null {
  // Lee hasta encontrar la keyword (case-insensitive, word-boundary), respetando strings y paréntesis.
  const upperKw = kw.toUpperCase();
  let depth = 0;
  let inString: '"' | "'" | null = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inString) {
      if (ch === inString) inString = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch as '"' | "'";
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (depth === 0) {
      // chequear si arranca la keyword acá (con boundary antes y después)
      const slice = s.slice(i, i + upperKw.length).toUpperCase();
      if (slice === upperKw) {
        const before = s[i - 1];
        const after = s[i + upperKw.length];
        const okBefore = !before || /\s/.test(before);
        const okAfter = !after || /\s/.test(after);
        if (okBefore && okAfter) {
          return s.slice(0, i).trim() + ' ';
        }
      }
    }
  }
  return null;
}

function splitTopLevelCommas(s: string): string[] {
  const out: string[] = [];
  let buf = '';
  let depth = 0;
  let inString: '"' | "'" | null = null;
  for (const ch of s) {
    if (inString) {
      buf += ch;
      if (ch === inString) inString = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch as '"' | "'";
      buf += ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(buf);
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) out.push(buf);
  return out;
}

// Traduce una llamada a una función especial del dominio (ODATE, etc.).
// Por ahora minimal — el banco puede ampliar.
export function functionToSql(fn: string): string {
  const trimmed = fn.trim();
  if (!trimmed) return 'NULL';
  if (/^ODATE\b/i.test(trimmed)) {
    return "{{ var('process_date', run_started_at) }}";
  }
  return trimmed;
}

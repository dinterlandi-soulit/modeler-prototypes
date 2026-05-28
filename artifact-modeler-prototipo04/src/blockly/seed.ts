/**
 * Convierte el valor actual de `transformation` (DSL en español o SQL crudo)
 * en un XML de workspace de Blockly que reconstruye los bloques equivalentes.
 *
 * Cobertura:
 *  - Vacío → solo `transform_root`
 *  - "Constante = 'X'"            → expr_constant_text(VAL=X)
 *  - "clave subrogada hash(...)"  → expr_md5_surrogate(COL1..COL5 = expr_source_col(...))
 *  - SI/ENTONCES/SINO chain       → nested expr_case_when con cond_raw + expr_raw_sql
 *  - Resto                        → expr_raw_sql con el value tal cual
 */
import { parseCondition } from '../domain/dsl/condition';

const ROOT_OPEN = `<xml xmlns="https://developers.google.com/blockly/xml"><block type="transform_root" x="40" y="40" deletable="false"><value name="EXPR">`;
const ROOT_CLOSE = `</value></block></xml>`;
const EMPTY_ROOT_XML = `<xml xmlns="https://developers.google.com/blockly/xml"><block type="transform_root" x="40" y="40" deletable="false"></block></xml>`;

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function rawSqlBlock(value: string): string {
  return `<block type="expr_raw_sql"><field name="RAW">${escapeXml(value)}</field></block>`;
}

function condRawBlock(value: string): string {
  return `<block type="cond_raw"><field name="RAW">${escapeXml(value)}</field></block>`;
}

function sourceColBlock(name: string): string {
  return `<block type="expr_source_col"><field name="NAME">${escapeXml(name)}</field></block>`;
}

function constantTextBlock(val: string): string {
  return `<block type="expr_constant_text"><field name="VAL">${escapeXml(val)}</field></block>`;
}

function tryBuildConstantBlock(value: string): string | null {
  const m = /^\s*Constante\s*=\s*(.+?)\s*$/i.exec(value);
  if (!m) return null;
  let val = m[1].trim();
  if (/^['"]/.test(val) && /['"]$/.test(val)) val = val.slice(1, -1);
  return constantTextBlock(val);
}

function tryBuildHashBlock(value: string): string | null {
  const m = /^\s*clave\s+subrogada\s+hash\s*\((.*)\)\s*$/i.exec(value);
  if (!m) return null;
  const cols = m[1]
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 5);
  if (cols.length === 0) return null;
  const slots = ['COL1', 'COL2', 'COL3', 'COL4', 'COL5'];
  const inner = cols
    .map((c, i) => `<value name="${slots[i]}">${sourceColBlock(c)}</value>`)
    .join('');
  return `<block type="expr_md5_surrogate">${inner}</block>`;
}

function tryBuildConditionBlock(value: string): string | null {
  const parsed = parseCondition(value);
  if (!parsed || parsed.branches.length === 0) return null;

  // Construir nested case_when desde el último al primero
  // SI A ENTONCES B SINO SI C ENTONCES D SINO E
  // → case_when(A, B, case_when(C, D, E))
  let elseBlock = parsed.elseExpr.trim()
    ? rawSqlBlock(parsed.elseExpr)
    : `<block type="expr_null"></block>`;

  for (let i = parsed.branches.length - 1; i >= 0; i--) {
    const b = parsed.branches[i]!;
    elseBlock = `<block type="expr_case_when"><value name="COND">${condRawBlock(b.cond)}</value><value name="THEN">${rawSqlBlock(b.then)}</value><value name="ELSE">${elseBlock}</value></block>`;
  }
  return elseBlock;
}

/** Devuelve el XML del workspace correspondiente al valor de transformación dado. */
export function transformationToBlocklyXml(value: string | undefined | null): string {
  const v = (value ?? '').trim();
  if (!v) return EMPTY_ROOT_XML;

  const inner =
    tryBuildConstantBlock(v) ??
    tryBuildHashBlock(v) ??
    tryBuildConditionBlock(v) ??
    rawSqlBlock(v);

  return `${ROOT_OPEN}${inner}${ROOT_CLOSE}`;
}

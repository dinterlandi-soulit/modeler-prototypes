/**
 * Helpers de inspección del DSL — útiles para el BuilderMode.
 * El parse "real" no se necesita en el MVP; toSql.ts hace la traducción directa.
 */

export type DslKind = 'empty' | 'direct' | 'constant' | 'cast' | 'if-chain' | 'hash' | 'custom';

export function classifyDsl(input: string | undefined | null): DslKind {
  if (!input) return 'empty';
  const s = input.trim();
  if (!s) return 'empty';
  if (/^constante\s*=/i.test(s)) return 'constant';
  if (/^cast\s*\(/i.test(s) && !/\bsi\b/i.test(s)) return 'cast';
  if (/\bsi\b.*\bentonces\b/i.test(s)) return 'if-chain';
  if (/clave\s+subrogada\s+hash/i.test(s)) return 'hash';
  if (/^[a-z_][a-z0-9_]*$/i.test(s)) return 'direct';
  return 'custom';
}

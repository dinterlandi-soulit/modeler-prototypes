/**
 * Smoke tests del traductor DSL → SQL.
 * Casos reales extraídos de SoulIT/process.json y Banco Galicia/Ejemplo de respuesta/clientes_empresas.json.
 *
 * Ejecutar: npx tsx scripts/testDsl.ts
 */
import { translateDsl } from '../src/domain/dsl/toSql';

interface Case {
  name: string;
  input: string;
  expectIncludes?: string[];
  expectExcludes?: string[];
  expectWarnings?: number;
}

const cases: Case[] = [
  {
    name: 'Asignación directa (campo simple)',
    input: 'num_clie',
    expectIncludes: ['num_clie'],
  },
  {
    name: 'Constante con comillas',
    input: "Constante = 'S'",
    expectIncludes: ["'S'"],
  },
  {
    name: 'Constante sin comillas',
    input: 'Constante = N',
    expectIncludes: ["'N'"],
  },
  {
    name: 'Cast directo',
    input: 'CAST(num_clie AS DECIMAL(18,0))',
    expectIncludes: ['CAST(num_clie AS DECIMAL(18,0))'],
  },
  {
    name: 'If chain flat (process.json party_id)',
    input:
      "SI CAST(num_clie AS INT) < 1000 ENTONCES '00000' + num_clie SINO SI CAST(num_clie AS INT) < 10000 ENTONCES '0000' + num_clie SINO num_clie",
    expectIncludes: ['CASE WHEN', 'WHEN', 'THEN', 'ELSE', 'END'],
  },
  {
    name: 'Predicado "es una fecha valida" multilínea (Excel real)',
    input:
      "Si CAST(SUBSTR(falta, 1, 4) + '-' + SUBSTR(falta, 5, 2) + '-' + SUBSTR(falta, 7, 2) AS DATE) es una fecha valida\nEntonces \nCAST(SUBSTR(falta, 1, 4) + '-' + SUBSTR(falta, 5, 2) + '-' + SUBSTR(falta, 7, 2) AS DATE)\nSino NULL\n\nEn caso de que no sea DATE se registra como error, en la tabla de Rechazos -->",
    expectIncludes: ['CASE WHEN TRIM(', "~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'", 'THEN', 'ELSE NULL', 'END'],
    expectExcludes: ['En caso de que', '-->', 'es una fecha valida'],
  },
  {
    name: 'Predicado "es numérico" con Else (Excel real)',
    input:
      'Si CAST(suc_madre AS INTEGER) es numérico\nEntonces CAST(suc_madre AS INTEGER)\nElse NULL\n\nEn caso de que no sea INTEGER se registra como error, en la tabla de Rechazos -->',
    expectIncludes: ['CASE WHEN', '~', 'THEN CAST(suc_madre AS INTEGER)', 'ELSE NULL', 'END'],
    expectExcludes: ['es numérico', 'Else', 'En caso de que'],
  },
  {
    name: 'Asignación directa textual con typo + comentario',
    input: 'Asiganación directa\n\nEn caso de que el campo está vacio, se registra como error -->',
    expectIncludes: [],
    expectWarnings: 1,
  },
  {
    name: 'Clave subrogada hash',
    input: 'clave subrogada hash(num_clie, sucursal)',
    expectIncludes: ['MD5(', "COALESCE(num_clie, '')", "COALESCE(sucursal, '')", '||'],
  },
  {
    name: 'Concat + en contexto string → ||',
    input: "SI x = 1 ENTONCES 'A' + y SINO 'B'",
    expectIncludes: ['||'],
    expectExcludes: [' + '],
  },
];

let passed = 0;
let failed = 0;

console.log('═'.repeat(60));
console.log('  Test DSL → SQL');
console.log('═'.repeat(60));

for (const c of cases) {
  const r = translateDsl(c.input);
  const errors: string[] = [];

  for (const inc of c.expectIncludes ?? []) {
    if (!r.sql.includes(inc)) errors.push(`falta incluir: "${inc}"`);
  }
  for (const exc of c.expectExcludes ?? []) {
    if (r.sql.includes(exc)) errors.push(`debería excluir: "${exc}"`);
  }
  if (c.expectWarnings != null && r.warnings.length !== c.expectWarnings) {
    errors.push(`warnings esperados: ${c.expectWarnings}, recibidos: ${r.warnings.length}`);
  }

  if (errors.length === 0) {
    passed++;
    console.log(`  ✓ ${c.name}`);
  } else {
    failed++;
    console.log(`  ✗ ${c.name}`);
    console.log(`      input:  ${c.input.replace(/\n/g, '\\n').slice(0, 100)}${c.input.length > 100 ? '…' : ''}`);
    console.log(`      output: ${r.sql.slice(0, 200)}${r.sql.length > 200 ? '…' : ''}`);
    if (r.warnings.length) console.log(`      warnings: ${r.warnings.join(' | ')}`);
    for (const e of errors) console.log(`      → ${e}`);
  }
}

console.log('\n' + '─'.repeat(60));
console.log(`  ${passed} pasaron · ${failed} fallaron`);
console.log('─'.repeat(60));

if (failed > 0) process.exit(1);

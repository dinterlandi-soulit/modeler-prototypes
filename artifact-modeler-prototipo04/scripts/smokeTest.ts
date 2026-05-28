/**
 * Smoke test: carga SoulIT/process.json (JSONC), corre los generators
 * y vuelca a `scripts/output/`. Imprime un reporte vs Banco Galicia/Ejemplo de respuesta/.
 *
 * Ejecutar:
 *   npx tsx scripts/smokeTest.ts
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ProcessSchema } from '../src/schema/process';
import { generateJsonSpec } from '../src/domain/generators/jsonSpec';
import { generateSourcesYml } from '../src/domain/generators/sourcesYml';
import { generateSchemaYml } from '../src/domain/generators/schemaYml';
import { generateModelSql } from '../src/domain/generators/modelSql';
import { slugify } from '../src/utils/slug';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..', '..', '..');
const PROCESS_JSON = join(ROOT, 'SoulIT', 'process.json');
const EXAMPLE_DIR = join(ROOT, 'Banco Galicia', 'Ejemplo de respuesta');
const OUT_DIR = resolve(__dirname, 'output');

function stripJsonComments(input: string): string {
  return input
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
    .replace(/,(\s*[}\]])/g, '$1');
}

function ensureDir(p: string) {
  mkdirSync(p, { recursive: true });
}

function writeFile(p: string, content: string) {
  ensureDir(dirname(p));
  writeFileSync(p, content);
}

function listFilesRec(dir: string, base = dir): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) out.push(...listFilesRec(full, base));
    else out.push(full.replace(base + '\\', '').replace(base + '/', ''));
  }
  return out.sort();
}

function main() {
  console.log('═'.repeat(60));
  console.log('  Smoke test · prototipo04 generators');
  console.log('═'.repeat(60));

  // 1) Cargar process.json
  console.log('\n[1] Cargando process.json …');
  const raw = readFileSync(PROCESS_JSON, 'utf-8');
  const stripped = stripJsonComments(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripped);
  } catch (e) {
    console.error('  ✗ JSON.parse falló:', e instanceof Error ? e.message : e);
    process.exit(1);
  }
  console.log('  ✓ JSON parseado');

  // 2) Validar con zod
  console.log('\n[2] Validando con Zod …');
  const result = ProcessSchema.safeParse(parsed);
  if (!result.success) {
    console.error('  ✗ Validación falló:');
    for (const i of result.error.issues) {
      console.error(`    ${i.path.join('.')}: ${i.message}`);
    }
    process.exit(1);
  }
  const proc = result.data;
  console.log(
    `  ✓ Proceso "${proc.name}" — Bronze:${proc.stages.bronze.length}  Silver:${proc.stages.silver.length}  Gold:${proc.stages.gold.length}`,
  );

  // 3) Generar
  console.log('\n[3] Generando artefactos …');
  ensureDir(OUT_DIR);

  const slug = slugify(proc.name) || 'proceso';

  writeFile(join(OUT_DIR, 'sources.yml'), generateSourcesYml(proc));
  writeFile(join(OUT_DIR, `${slug}.json`), JSON.stringify(generateJsonSpec(proc), null, 2));
  for (const [p, c] of Object.entries(generateSchemaYml(proc))) {
    writeFile(join(OUT_DIR, p), c);
  }
  for (const [p, c] of Object.entries(generateModelSql(proc))) {
    writeFile(join(OUT_DIR, p), c);
  }

  const ourFiles = listFilesRec(OUT_DIR);
  console.log(`  ✓ ${ourFiles.length} archivos en ${OUT_DIR}`);
  for (const f of ourFiles) console.log(`    · ${f}`);

  // 4) Comparar con Ejemplo de respuesta
  console.log('\n[4] Diff vs Banco Galicia/Ejemplo de respuesta/ …');
  const exampleFiles = listFilesRec(EXAMPLE_DIR);

  const ours = new Set(ourFiles);
  const theirs = new Set(exampleFiles);

  const onlyOurs = ourFiles.filter((f) => !theirs.has(f));
  const onlyTheirs = exampleFiles.filter((f) => !ours.has(f));
  const both = ourFiles.filter((f) => theirs.has(f));

  console.log(`  ◇ Archivos en común: ${both.length}`);
  for (const f of both) console.log(`    ✓ ${f}`);
  if (onlyTheirs.length > 0) {
    console.log(`  ◇ Solo en el ejemplo (faltan en nuestro output): ${onlyTheirs.length}`);
    for (const f of onlyTheirs) console.log(`    - ${f}`);
  }
  if (onlyOurs.length > 0) {
    console.log(`  ◇ Solo en nuestro output: ${onlyOurs.length}`);
    for (const f of onlyOurs) console.log(`    + ${f}`);
  }

  console.log('\n[OK] Smoke test completado.\n');
}

main();

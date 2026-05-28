// Genera los artefactos dbt esperados a partir del estado del proceso.
// Output target:
//   sources.yml
//   <slug>.json
//   marts/schema.yml
//   marts/<model>.sql
//   intermediate/schema.yml (si schema contiene "inter")
//   intermediate/<model>.sql

import yaml from "js-yaml";
import type {
  Process,
  BronzeStep,
  SilverGoldStep,
  Mapping,
  Layer,
} from "@/types/process";
import { slugify } from "@/lib/utils";
import { translateExpression, translateFunction } from "./dsl-to-sql";

export type Artifact = { path: string; content: string };

export function generateArtifacts(process: Process): Artifact[] {
  const out: Artifact[] = [];
  const processSlug = slugify(process.name) || "process";

  // sources.yml — agrupa Bronze por system
  out.push({ path: "sources.yml", content: buildSourcesYml(process) });

  // <slug>.json — el spec intermedio
  out.push({
    path: `${processSlug}.json`,
    content: JSON.stringify(stripUIOnlyFields(process), null, 2),
  });

  // marts vs intermediate (por schema name)
  const martsModels: Array<{ step: SilverGoldStep; layer: "silver" | "gold" }> =
    [];
  const interModels: Array<{ step: SilverGoldStep; layer: "silver" | "gold" }> =
    [];
  for (const step of process.stages.silver) {
    (step.destination.schema?.toLowerCase().includes("inter")
      ? interModels
      : martsModels
    ).push({ step, layer: "silver" });
  }
  for (const step of process.stages.gold) {
    (step.destination.schema?.toLowerCase().includes("inter")
      ? interModels
      : martsModels
    ).push({ step, layer: "gold" });
  }

  if (martsModels.length) {
    out.push({
      path: "marts/schema.yml",
      content: buildSchemaYml(
        martsModels.map((m) => m.step),
        "marts"
      ),
    });
    for (const m of martsModels) {
      out.push({
        path: `marts/${modelName(m.step)}.sql`,
        content: buildModelSql(m.step, m.layer, process, "table"),
      });
    }
  }

  if (interModels.length) {
    out.push({
      path: "intermediate/schema.yml",
      content: buildSchemaYml(
        interModels.map((m) => m.step),
        "intermediate"
      ),
    });
    for (const m of interModels) {
      out.push({
        path: `intermediate/${modelName(m.step)}.sql`,
        content: buildModelSql(m.step, m.layer, process, "view"),
      });
    }
  }

  return out;
}

function stripUIOnlyFields(p: Process): Process {
  // Los 4 ítems diferidos no se exportan (materialized, destination.description,
  // destination.field.description, validCode como objeto).
  const clone: Process = JSON.parse(JSON.stringify(p));
  const stripDest = (dest: { materialized?: unknown; description?: unknown }) => {
    delete dest.materialized;
    delete dest.description;
  };
  const stripFieldDesc = (
    field: { description?: unknown } | undefined
  ) => {
    if (field) delete field.description;
  };
  for (const layer of ["bronze", "silver", "gold"] as const) {
    for (const step of clone.stages[layer]) {
      stripDest(step.destination);
      for (const m of step.mappings) {
        stripFieldDesc(m.destination);
      }
    }
  }
  return clone;
}

function modelName(step: SilverGoldStep): string {
  return `${step.destination.schema}__${step.destination.table}`;
}

function buildSourcesYml(p: Process): string {
  const bySystem: Record<string, BronzeStep[]> = {};
  for (const step of p.stages.bronze) {
    const sys = step.source.system || step.source.name || "default";
    (bySystem[sys] ??= []).push(step);
  }
  const sources = Object.entries(bySystem).map(([name, steps]) => ({
    name,
    description: steps[0]?.source.description || undefined,
    schema: steps[0]?.destination.schema,
    tables: steps.map((s) => ({
      name: s.destination.table,
      description: s.source.description || undefined,
      columns: s.mappings.map((m) => ({
        name: m.destination.field,
        description: m.source?.description || undefined,
      })),
    })),
  }));
  return yaml.dump({ version: 2, sources }, { noRefs: true, lineWidth: 100 });
}

function buildSchemaYml(steps: SilverGoldStep[], _folder: string): string {
  const models = steps.map((s) => ({
    name: modelName(s),
    description: undefined as string | undefined,
    columns: s.mappings.map((m) => ({
      name: m.destination.field,
      tests: buildTests(m),
    })),
  }));
  return yaml.dump({ version: 2, models }, { noRefs: true, lineWidth: 100 });
}

function buildTests(m: Mapping): string[] | undefined {
  const tests: string[] = [];
  if (m.destination.isKey) tests.push("unique", "not_null");
  else if (m.destination.nullable === false) tests.push("not_null");
  if (m.validations?.format) tests.push("not_null");
  return tests.length ? Array.from(new Set(tests)) : undefined;
}

export function buildModelSql(
  step: SilverGoldStep,
  layer: "silver" | "gold",
  process: Process,
  materialized: "table" | "view" | "incremental"
): string {
  const upstream = resolveUpstream(step, layer, process);
  const preHooks = (step.before ?? []).map((h) =>
    JSON.stringify(h.sql.trim())
  );
  const configBits: string[] = [`materialized='${materialized}'`];
  if (preHooks.length) configBits.push(`pre_hook=[${preHooks.join(", ")}]`);

  const selectLines = step.mappings.map((m) => formatMappingLine(m));

  const lines: string[] = [];
  lines.push(`{{ config(${configBits.join(", ")}) }}`);
  lines.push("");
  lines.push("SELECT");
  lines.push(selectLines.map((l) => `  ${l}`).join(",\n"));
  lines.push(`FROM ${upstream.fromExpr}`);
  if (step.source.filter) {
    lines.push(`WHERE ${step.source.filter}`);
  }
  return lines.join("\n") + "\n";
}

function resolveUpstream(
  step: SilverGoldStep,
  layer: "silver" | "gold",
  process: Process
): { fromExpr: string } {
  // Si la tabla upstream existe en Bronze.destination → {{ source(...) }}
  const isBronzeRef = process.stages.bronze.some(
    (b) =>
      b.destination.schema === step.source.schema &&
      b.destination.table === step.source.table
  );
  if (layer === "silver" || isBronzeRef) {
    // intentar primero source(); si no matches, ref().
    if (isBronzeRef) {
      const bronzeStep = process.stages.bronze.find(
        (b) =>
          b.destination.schema === step.source.schema &&
          b.destination.table === step.source.table
      )!;
      const sys = bronzeStep.source.system || bronzeStep.source.name || "default";
      return {
        fromExpr: `{{ source('${sys}', '${step.source.table}') }}`,
      };
    }
  }
  // upstream es Silver: buscar match
  const silverMatch = process.stages.silver.find(
    (s) =>
      s.destination.schema === step.source.schema &&
      s.destination.table === step.source.table
  );
  if (silverMatch) {
    return { fromExpr: `{{ ref('${modelName(silverMatch)}') }}` };
  }
  // fallback: tabla literal
  return { fromExpr: `${step.source.schema}.${step.source.table}` };
}

function formatMappingLine(m: Mapping): string {
  const alias = m.destination.field;
  if (m.type === "DIRECT_MAPPING") {
    const src = m.source?.field ?? "NULL";
    return `${src} AS ${alias}`;
  }
  if (m.type === "FUNCTION") {
    return `${translateFunction(m.function ?? "")} AS ${alias}`;
  }
  // TRANSFORMATION
  const expr = m.transformation?.trim() || (m.source?.field ?? "NULL");
  const { sql } = translateExpression(expr);
  // Si es multilínea, indentar visualmente
  if (sql.includes("\n")) {
    return `${sql.replace(/\n/g, "\n  ")} AS ${alias}`;
  }
  return `${sql} AS ${alias}`;
}

import { useMemo, useState } from "react";
import { Check, Copy, FileCode2, ChevronDown, ChevronRight } from "lucide-react";
import { useProcessStore } from "@/store/process-store";
import { type Layer, type BronzeStep, type SilverGoldStep } from "@/types/process";
import { Button } from "@/components/ui/button";
import { buildModelSql } from "@/translator/dbt-artifacts";
import yaml from "js-yaml";

export function SqlPreview({
  layer,
  stepId,
}: {
  layer: Layer;
  stepId: number;
}) {
  const process = useProcessStore((s) => s.process)!;
  const step = process.stages[layer].find((x) => x.id === stepId);
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);

  const { content, filename, language } = useMemo(() => {
    if (!step) return { content: "", filename: "", language: "sql" };
    if (layer === "bronze") {
      const s = step as BronzeStep;
      const sys = s.source.system || s.source.name || "default";
      const yml = yaml.dump(
        {
          version: 2,
          sources: [
            {
              name: sys,
              description: s.source.description || undefined,
              schema: s.destination.schema,
              tables: [
                {
                  name: s.destination.table,
                  description: s.source.description || undefined,
                  columns: s.mappings.map((m) => ({
                    name: m.destination.field,
                    description: m.source?.description || undefined,
                  })),
                },
              ],
            },
          ],
        },
        { noRefs: true, lineWidth: 100 }
      );
      return {
        content: yml,
        filename: "sources.yml",
        language: "yaml",
      };
    }
    const s = step as SilverGoldStep;
    const folder = s.destination.schema?.toLowerCase().includes("inter")
      ? "intermediate"
      : "marts";
    const mat = s.destination.materialized ?? (folder === "intermediate" ? "view" : "table");
    const sql = buildModelSql(s, layer as "silver" | "gold", process, mat);
    return {
      content: sql,
      filename: `${folder}/${s.destination.schema}__${s.destination.table}.sql`,
      language: "sql",
    };
  }, [layer, step, process]);

  if (!step) return null;

  const copy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="border-t border-line pt-7">
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 text-muted-foreground hover:text-ink transition-colors"
        >
          {open ? (
            <ChevronDown className="size-3.5" />
          ) : (
            <ChevronRight className="size-3.5" />
          )}
          <FileCode2 className="size-3.5" />
          <span className="label-eyebrow">Artefacto generado</span>
          <span className="mono text-2xs text-ink/70 normal-case tracking-normal">
            {filename}
          </span>
        </button>
        {open && (
          <Button variant="ghost" size="sm" onClick={copy}>
            {copied ? <Check className="text-success" /> : <Copy />}
            {copied ? "Copiado" : "Copiar"}
          </Button>
        )}
      </div>
      {open && (
        <div className="bg-code-bg text-code-fg rounded-md overflow-hidden border border-code-line">
          <div className="px-4 py-2 border-b border-code-line flex items-center gap-2">
            <span className="size-2 rounded-full bg-code-fg/20" />
            <span className="size-2 rounded-full bg-code-fg/20" />
            <span className="size-2 rounded-full bg-code-fg/20" />
            <span className="ml-2 mono text-2xs text-code-fg/50 tracking-normal normal-case">
              {language === "yaml" ? "YAML" : "SQL"}
            </span>
          </div>
          <pre className="mono text-[12.5px] leading-[1.55] p-5 overflow-x-auto scrollbar-clean whitespace-pre">
            <code>{highlight(content, language)}</code>
          </pre>
        </div>
      )}
    </section>
  );
}

// Minimal token highlighting (regex-based). Sufficient para preview.
function highlight(src: string, language: string): React.ReactNode {
  if (language === "yaml") return highlightYaml(src);
  return highlightSql(src);
}

const SQL_KEYWORDS = [
  "SELECT", "FROM", "WHERE", "CASE", "WHEN", "THEN", "ELSE", "END",
  "AS", "AND", "OR", "NOT", "NULL", "IS", "IN", "ON", "JOIN",
  "INNER", "LEFT", "RIGHT", "OUTER", "GROUP", "ORDER", "BY", "HAVING",
  "DELETE", "INSERT", "UPDATE", "INTO", "SET", "CAST", "COALESCE", "MD5",
];
const SQL_KEYWORD_RE = new RegExp(`\\b(${SQL_KEYWORDS.join("|")})\\b`, "g");

function highlightSql(src: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let i = 0;
  // Tokenize: jinja {{ }}, strings, comments, then keywords/numbers
  const re = /(\{\{[^}]+\}\})|(--[^\n]*)|('[^']*'|"[^"]*")|(\b\d+(?:\.\d+)?\b)/g;
  let m: RegExpExecArray | null;
  let lastIdx = 0;
  while ((m = re.exec(src))) {
    if (m.index > lastIdx) {
      parts.push(applyKeywords(src.slice(lastIdx, m.index), i++));
    }
    if (m[1]) parts.push(<span key={i++} className="text-bronze-soft">{m[1]}</span>);
    else if (m[2]) parts.push(<span key={i++} className="text-paper/40 italic">{m[2]}</span>);
    else if (m[3]) parts.push(<span key={i++} className="text-gold-soft">{m[3]}</span>);
    else if (m[4]) parts.push(<span key={i++} className="text-silver-soft">{m[4]}</span>);
    lastIdx = re.lastIndex;
  }
  if (lastIdx < src.length) parts.push(applyKeywords(src.slice(lastIdx), i++));
  return parts;
}

function applyKeywords(text: string, k: number): React.ReactNode {
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  SQL_KEYWORD_RE.lastIndex = 0;
  let j = 0;
  while ((m = SQL_KEYWORD_RE.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <span key={`${k}-${j++}`} className="text-bronze-soft font-medium">
        {m[0]}
      </span>
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <span key={`kw-${k}`}>{out}</span>;
}

function highlightYaml(src: string): React.ReactNode {
  const lines = src.split("\n");
  return lines.map((line, i) => {
    const keyMatch = /^(\s*-?\s*)([A-Za-z0-9_]+)(:)(.*)$/.exec(line);
    if (keyMatch) {
      return (
        <span key={i}>
          {keyMatch[1]}
          <span className="text-bronze-soft">{keyMatch[2]}</span>
          <span className="text-paper/50">{keyMatch[3]}</span>
          {keyMatch[4]}
          {"\n"}
        </span>
      );
    }
    return <span key={i}>{line}{"\n"}</span>;
  });
}

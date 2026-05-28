import JSZip from "jszip";
import type { Process } from "@/types/process";
import { generateArtifacts } from "@/translator/dbt-artifacts";
import { slugify } from "@/lib/utils";

export async function exportProcessAsZip(process: Process): Promise<Blob> {
  const zip = new JSZip();
  const artifacts = generateArtifacts(process);
  for (const a of artifacts) {
    zip.file(a.path, a.content);
  }
  return await zip.generateAsync({ type: "blob" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportAndDownload(process: Process) {
  const blob = await exportProcessAsZip(process);
  const slug = slugify(process.name) || "process";
  downloadBlob(blob, `${slug}.zip`);
}

export function downloadProcessJson(process: Process) {
  const slug = slugify(process.name) || "process";
  const blob = new Blob([JSON.stringify(process, null, 2)], {
    type: "application/json",
  });
  downloadBlob(blob, `${slug}.json`);
}

export async function readJsonFile(file: File): Promise<unknown> {
  const text = await file.text();
  return parseLenientJson(text);
}

// Acepta JSON con comentarios JS (`//`, `/* */`) y trailing commas — útil para
// importar el process.json original del repo, que está anotado con comentarios.
export function parseLenientJson(src: string): unknown {
  const cleaned = stripCommentsAndTrailingCommas(src);
  return JSON.parse(cleaned);
}

function stripCommentsAndTrailingCommas(src: string): string {
  let out = "";
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    // strings: copiar entero respetando escapes
    if (ch === '"' || ch === "'") {
      const quote = ch;
      out += ch;
      i++;
      while (i < n) {
        const c = src[i];
        out += c;
        if (c === "\\" && i + 1 < n) {
          out += src[i + 1];
          i += 2;
          continue;
        }
        i++;
        if (c === quote) break;
      }
      continue;
    }
    // line comment
    if (ch === "/" && src[i + 1] === "/") {
      i += 2;
      while (i < n && src[i] !== "\n") i++;
      continue;
    }
    // block comment
    if (ch === "/" && src[i + 1] === "*") {
      i += 2;
      while (i < n && !(src[i] === "*" && src[i + 1] === "/")) i++;
      i += 2;
      continue;
    }
    out += ch;
    i++;
  }
  // trailing commas: , antes de } o ]
  return out.replace(/,(\s*[}\]])/g, "$1");
}

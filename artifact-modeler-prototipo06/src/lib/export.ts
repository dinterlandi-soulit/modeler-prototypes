// Empaqueta los artefactos dbt en un zip listo para descargar.
//
// Estructura (alineada con Banco Galicia/Ejemplo de respuesta/):
//   <slug>/
//     <slug>.json
//     sources.yml
//     marts/
//       schema.yml
//       <model>.sql
//     intermediate/                  (solo si hay destinos con schema contiene "inter")
//       <model>.sql

import JSZip from 'jszip';
import {
  buildSourcesYaml,
  buildSchemaYaml,
  processSlug,
  stepModelName,
  stepToSql,
} from './generate';
import { exportProcessSpec } from './spec';
import type { Process } from '@/domain/types';

export async function exportProcessZip(p: Process): Promise<{ blob: Blob; filename: string }> {
  const zip = new JSZip();
  const root = processSlug(p);
  const folder = zip.folder(root)!;

  // 1) JSON spec del proceso
  folder.file(`${root}.json`, JSON.stringify(exportProcessSpec(p), null, 2));

  // 2) sources.yml — solo si hay steps Bronze
  if (p.steps.some((s) => s.stage === 'bronze')) {
    folder.file('sources.yml', buildSourcesYaml(p));
  }

  // 3) marts/ y intermediate/
  const martsModels = p.steps.filter((s) => s.stage !== 'bronze' && !/inter/i.test(s.destination.schema));
  const intermediateModels = p.steps.filter(
    (s) => s.stage !== 'bronze' && /inter/i.test(s.destination.schema),
  );

  if (martsModels.length > 0) {
    const marts = folder.folder('marts')!;
    marts.file('schema.yml', buildSchemaYaml({ ...p, steps: martsModels }));
    martsModels.forEach((step) => {
      marts.file(`${stepModelName(step)}.sql`, stepToSql(step));
    });
  }

  if (intermediateModels.length > 0) {
    const intermediate = folder.folder('intermediate')!;
    intermediate.file('schema.yml', buildSchemaYaml({ ...p, steps: intermediateModels }));
    intermediateModels.forEach((step) => {
      intermediate.file(`${stepModelName(step)}.sql`, stepToSql(step));
    });
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  return { blob, filename: `${root}.zip` };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

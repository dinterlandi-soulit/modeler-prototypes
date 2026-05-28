import JSZip from 'jszip';
import type { Process } from '../schema/process';
import { generateJsonSpec } from './generators/jsonSpec';
import { generateSourcesYml } from './generators/sourcesYml';
import { generateSchemaYml } from './generators/schemaYml';
import { generateModelSql } from './generators/modelSql';
import { slugify } from '../utils/slug';

export interface PackagedArtifact {
  blob: Blob;
  filename: string;
  files: string[];
}

export interface ArtifactsBundle {
  slug: string;
  files: Record<string, string>; // path → contenido textual
}

/** Genera todos los artefactos en memoria — sin armar el ZIP. */
export function buildArtifacts(process: Process): ArtifactsBundle {
  const slug = slugify(process.name) || 'proceso';
  const files: Record<string, string> = {};

  files['sources.yml'] = generateSourcesYml(process);
  files[`${slug}.json`] = JSON.stringify(generateJsonSpec(process), null, 2);
  Object.assign(files, generateSchemaYml(process));
  Object.assign(files, generateModelSql(process));

  return { slug, files };
}

export async function packageProcess(process: Process): Promise<PackagedArtifact> {
  const { slug, files } = buildArtifacts(process);
  const zip = new JSZip();
  for (const [path, content] of Object.entries(files)) {
    zip.file(path, content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  return {
    blob,
    filename: `${slug}.zip`,
    files: Object.keys(files).sort(),
  };
}

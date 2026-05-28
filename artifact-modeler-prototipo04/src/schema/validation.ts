import type { ZodError, ZodIssue } from 'zod';
import { ProcessSchema, type Process } from './process';

export interface ValidationIssue {
  path: string;
  message: string;
  code: string;
}

export interface ValidationResult {
  ok: boolean;
  data?: Process;
  issues: ValidationIssue[];
}

function formatPath(issue: ZodIssue): string {
  if (issue.path.length === 0) return '(root)';
  return issue.path
    .map((p) => (typeof p === 'number' ? `[${p}]` : `.${p}`))
    .join('')
    .replace(/^\./, '');
}

function toIssues(err: ZodError): ValidationIssue[] {
  return err.issues.map((i) => ({
    path: formatPath(i),
    message: i.message,
    code: i.code,
  }));
}

/** Parsea + valida JSON crudo (string o objeto). */
export function validateProcessInput(input: unknown): ValidationResult {
  const result = ProcessSchema.safeParse(input);
  if (result.success) return { ok: true, data: result.data, issues: [] };
  return { ok: false, issues: toIssues(result.error) };
}

/** Re-valida un Process en memoria — útil antes de exportar ZIP. */
export function validateProcess(p: Process): ValidationResult {
  return validateProcessInput(p);
}

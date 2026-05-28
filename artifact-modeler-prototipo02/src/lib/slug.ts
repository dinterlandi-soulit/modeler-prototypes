/**
 * Convierte un nombre arbitrario en un slug snake_case válido para nombres de archivo.
 * - Quita tildes (rango Unicode de combining diacritics U+0300..U+036F)
 * - Lowercase
 * - Reemplaza no-alfanum por underscore, colapsa underscores
 * - Trim de underscores extremos
 */
const DIACRITICS = /[̀-ͯ]/g

export function toSlug(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(DIACRITICS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return cleaned || 'untitled_process'
}

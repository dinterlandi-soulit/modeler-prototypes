// Cliente liviano de Shiki — singleton highlighter cargado bajo demanda.

import { createHighlighter, type Highlighter } from 'shiki';

let highlighterPromise: Promise<Highlighter> | null = null;

export function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-light', 'github-dark'],
      langs: ['sql', 'yaml', 'json'],
    });
  }
  return highlighterPromise;
}

export async function highlightTo(
  code: string,
  lang: 'sql' | 'yaml' | 'json',
  theme: 'github-light' | 'github-dark',
): Promise<string> {
  const h = await getHighlighter();
  return h.codeToHtml(code, { lang, theme });
}

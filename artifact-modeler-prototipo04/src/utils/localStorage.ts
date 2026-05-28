const STORAGE_KEY_PROCESS = 'artifact-modeler-prototipo04:process';
const STORAGE_KEY_THEME = 'artifact-modeler-prototipo04:theme';

export function loadProcessRaw(): unknown {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROCESS);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveProcessRaw(value: unknown): void {
  try {
    localStorage.setItem(STORAGE_KEY_PROCESS, JSON.stringify(value));
  } catch (e) {
    console.warn('No se pudo persistir el proceso en localStorage', e);
  }
}

export function clearProcessRaw(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_PROCESS);
  } catch {
    /* noop */
  }
}

export function loadThemeMode(): 'dark' | 'light' {
  try {
    const v = localStorage.getItem(STORAGE_KEY_THEME);
    return v === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveThemeMode(mode: 'dark' | 'light'): void {
  try {
    localStorage.setItem(STORAGE_KEY_THEME, mode);
  } catch {
    /* noop */
  }
}

export type ConsoleLevel = 'log' | 'warn' | 'error' | 'info';

export type StudioShortcutAction =
  | 'escape'
  | 'run'
  | 'preview'
  | 'next'
  | 'prev'
  | 'hint'
  | 'shortcuts';

export interface StudioShortcutInput {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  target?: EventTarget | null;
}

export function extractDocumentTitle(html: string): string {
  if (!html || !html.trim()) return '';

  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);

  return match ? match[1].trim() : '';
}

export function normalizeConsoleLevel(level: string | undefined): ConsoleLevel {
  if (level === 'warn' || level === 'error' || level === 'info') {
    return level;
  }

  return 'log';
}

export function clampEditorFontSize(size: number): number {
  if (!Number.isFinite(size)) return 14;

  return Math.min(20, Math.max(12, size));
}

export function filterSearchItems<T extends { searchText: string }>(
  items: T[],
  query: string,
  emptyLimit = 30,
  matchLimit = 50
): T[] {
  const q = query.trim().toLowerCase();

  if (!q) return items.slice(0, emptyLimit);

  const terms = q.split(/\s+/);

  return items
    .filter((item) => terms.every((t) => item.searchText.includes(t)))
    .slice(0, matchLimit);
}

export function isTextInputTarget(target: EventTarget | null | undefined): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tag = target.tagName.toLowerCase();

  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    Boolean(target.isContentEditable) ||
    Boolean(target.closest?.('.cm-editor'))
  );
}

export function resolveStudioShortcut(e: StudioShortcutInput): StudioShortcutAction | null {
  if (e.key === 'Escape') return 'escape';

  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) return 'run';

  if (e.key === 'Enter' && e.shiftKey) return 'preview';

  if (e.altKey && e.key === 'ArrowRight') return 'next';

  if (e.altKey && e.key === 'ArrowLeft') return 'prev';

  if (e.altKey && (e.key === 'h' || e.key === 'H')) return 'hint';

  if (e.key === '?' || (e.shiftKey && e.key === '/')) {
    return isTextInputTarget(e.target) ? null : 'shortcuts';
  }

  return null;
}

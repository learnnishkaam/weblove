import levelLessonMap from '../data/level_lesson_map.json';

const STORAGE_KEY_COMPLETED = 'weblove_completed_lessons';
const STORAGE_KEY_ASSISTED = 'weblove_assisted_lessons';
const STORAGE_KEY_CURRENT = 'weblove_current_lesson';
const STORAGE_KEY_DRAFTS = 'weblove_drafts';
const STORAGE_KEY_PROJECT_CODE = 'weblove_project_code';
const STORAGE_KEY_PLAYGROUND = 'weblove_playground_projects';

export const PROGRESS_SCHEMA_ID = 'learnnishkaam-weblove-progress';
export const PROGRESS_SCHEMA_VERSION = 3;

export interface CurrentLessonCoordinates {
  levelId: string;
  trackId: string;
  lessonId: string;
}

export type PlaygroundMode = 'web' | 'svelte' | 'sql';

export interface PlaygroundProject {
  id: string;
  title: string;
  mode: PlaygroundMode;
  html: string;
  css: string;
  js: string;
  updatedAt: string;
}

let inMemoryCompleted = new Set<string>();
let inMemoryAssisted = new Set<string>();
let inMemoryDrafts: Record<string, Record<string, string>> = {};
let inMemoryProjectCode: Record<string, Record<string, string>> = {};
let inMemoryPlayground: PlaygroundProject[] = [];
let inMemoryCurrent: CurrentLessonCoordinates | null = null;

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function safeSetItem(key: string, value: string): void {
  if (!hasStorage()) return;

  try {
    localStorage.setItem(key, value);
  } catch (e) {
    console.warn(`Failed to write localStorage key "${key}":`, e);
  }
}

function safeRemoveItem(key: string): void {
  if (!hasStorage()) return;

  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.warn(`Failed to remove localStorage key "${key}":`, e);
  }
}

const COLLIDING_LESSON_IDS: ReadonlySet<string> = (() => {
  const counts = new Map<string, number>();

  for (const entries of Object.values(levelLessonMap)) {
    for (const entry of entries) {
      const bareId = entry.includes(':') ? entry.slice(entry.indexOf(':') + 1) : entry;
      counts.set(bareId, (counts.get(bareId) || 0) + 1);
    }
  }

  const dupes = new Set<string>();

  for (const [id, count] of counts.entries()) {
    if (count > 1) dupes.add(id);
  }

  return dupes;
})();

function toLessonKey(lessonId: string, trackId?: string): string {
  if (trackId && !lessonId.includes(':')) {
    return `${trackId}:${lessonId}`;
  }

  return lessonId;
}

function normalizePlaygroundMode(raw?: string): PlaygroundMode {
  if (raw === 'svelte' || raw === 'sql') return raw;

  return 'web';
}

function normalizePlaygroundList(items: PlaygroundProject[]): PlaygroundProject[] {
  return items.flatMap((item) => {
    if (!item || !item.id || !item.title) return [];

    return [{
      id: String(item.id),
      title: String(item.title),
      mode: normalizePlaygroundMode(item.mode),
      html: item.html ?? '',
      css: item.css ?? '',
      js: item.js ?? '',
      updatedAt: item.updatedAt || new Date().toISOString()
    }];
  });
}

function loadState(): void {
  if (!hasStorage()) return;

  try {
    const comp = localStorage.getItem(STORAGE_KEY_COMPLETED);

    if (comp) inMemoryCompleted = new Set(JSON.parse(comp));

    const assist = localStorage.getItem(STORAGE_KEY_ASSISTED);

    if (assist) inMemoryAssisted = new Set(JSON.parse(assist));

    const drafts = localStorage.getItem(STORAGE_KEY_DRAFTS);

    if (drafts) inMemoryDrafts = JSON.parse(drafts);

    const projCode = localStorage.getItem(STORAGE_KEY_PROJECT_CODE);

    if (projCode) inMemoryProjectCode = JSON.parse(projCode);

    const playground = localStorage.getItem(STORAGE_KEY_PLAYGROUND);

    if (playground) {
      const parsed = JSON.parse(playground);

      if (Array.isArray(parsed)) {
        inMemoryPlayground = normalizePlaygroundList(parsed);
      }
    }

    const curr = localStorage.getItem(STORAGE_KEY_CURRENT);

    if (curr) inMemoryCurrent = JSON.parse(curr);
  } catch (e) {
    console.error('Failed to load local storage state:', e);
  }
}

// Initial load
loadState();

export function markCompleted(lessonId: string, trackId?: string): void {
  inMemoryCompleted.add(toLessonKey(lessonId, trackId));
  safeSetItem(STORAGE_KEY_COMPLETED, JSON.stringify(Array.from(inMemoryCompleted)));
}

export function isCompleted(lessonId: string, trackId?: string): boolean {
  if (trackId && !lessonId.includes(':')) {
    if (inMemoryCompleted.has(`${trackId}:${lessonId}`)) return true;

    // Allow legacy bare completion keys ONLY when the lessonId is globally unique across tracks
    return !COLLIDING_LESSON_IDS.has(lessonId) && inMemoryCompleted.has(lessonId);
  }

  return inMemoryCompleted.has(lessonId);
}

export function getCompletedIds(): string[] {
  return Array.from(inMemoryCompleted);
}

export function getCompletedCount(): number {
  return inMemoryCompleted.size;
}

export interface LevelCompletionProgress {
  completed: number;
  total: number;
  percent: number;
}

const LEVEL_LESSON_INDEX = new Map<string, readonly string[]>(Object.entries(levelLessonMap));

export function getLevelCompletion(levelId: string, fallbackTotal = 0): LevelCompletionProgress {
  const ids = LEVEL_LESSON_INDEX.get(levelId) ?? [];
  const total = ids.length || fallbackTotal;

  if (total === 0) {
    return { completed: 0, total: 0, percent: 0 };
  }

  let completed = 0;

  for (const id of ids) {
    const colonIdx = id.indexOf(':');

    const done = colonIdx !== -1
      ? isCompleted(id.slice(colonIdx + 1), id.slice(0, colonIdx))
      : isCompleted(id);

    if (done) {
      completed++;
    }
  }

  const percent = Math.min(100, Math.round((completed / total) * 100));

  return { completed, total, percent };
}

export function markAssisted(lessonId: string, trackId?: string): void {
  inMemoryAssisted.add(toLessonKey(lessonId, trackId));
  safeSetItem(STORAGE_KEY_ASSISTED, JSON.stringify(Array.from(inMemoryAssisted)));
}

export function isAssisted(lessonId: string, trackId?: string): boolean {
  if (trackId && !lessonId.includes(':')) {
    if (inMemoryAssisted.has(`${trackId}:${lessonId}`)) return true;

    return !COLLIDING_LESSON_IDS.has(lessonId) && inMemoryAssisted.has(lessonId);
  }

  return inMemoryAssisted.has(lessonId);
}

export function clearAssisted(lessonId: string, trackId?: string): void {
  const scopedKey = toLessonKey(lessonId, trackId);
  let changed = false;

  if (inMemoryAssisted.delete(scopedKey)) {
    changed = true;
  }

  if (trackId && !COLLIDING_LESSON_IDS.has(lessonId) && inMemoryAssisted.delete(lessonId)) {
    changed = true;
  }

  if (changed) {
    safeSetItem(STORAGE_KEY_ASSISTED, JSON.stringify(Array.from(inMemoryAssisted)));
  }
}

export interface ReviewQueueItem {
  key: string;
  trackId: string;
  lessonId: string;
}

export function getReviewQueue(limit = 12): ReviewQueueItem[] {
  const items: ReviewQueueItem[] = [];

  for (const key of inMemoryAssisted) {
    const colonIdx = key.indexOf(':');

    if (colonIdx !== -1) {
      items.push({
        key,
        trackId: key.slice(0, colonIdx),
        lessonId: key.slice(colonIdx + 1)
      });
    } else {
      items.push({
        key,
        trackId: '',
        lessonId: key
      });
    }

    if (items.length >= limit) {
      break;
    }
  }

  return items;
}

export function saveDraft(trackId: string, lessonId: string, code: Record<string, string>): void {
  const key = `${trackId}:${lessonId}`;
  inMemoryDrafts[key] = code;
  safeSetItem(STORAGE_KEY_DRAFTS, JSON.stringify(inMemoryDrafts));
}

export function getDraft(trackId: string, lessonId: string): Record<string, string> | null {
  const key = `${trackId}:${lessonId}`;

  return inMemoryDrafts[key] || null;
}

export function saveProjectCode(projectId: string, code: Record<string, string>): void {
  inMemoryProjectCode[projectId] = code;
  safeSetItem(STORAGE_KEY_PROJECT_CODE, JSON.stringify(inMemoryProjectCode));
}

export function getProjectCode(projectId: string): Record<string, string> | null {
  return inMemoryProjectCode[projectId] || null;
}

export function setCurrentLesson(levelId: string, trackId: string, lessonId: string): void {
  inMemoryCurrent = { levelId, trackId, lessonId };
  safeSetItem(STORAGE_KEY_CURRENT, JSON.stringify(inMemoryCurrent));
}

export function getCurrentLesson(): CurrentLessonCoordinates | null {
  return inMemoryCurrent;
}

export function getPlaygroundProjects(): PlaygroundProject[] {
  return inMemoryPlayground.map((p) => ({ ...p }));
}

export function savePlaygroundProject(project: PlaygroundProject): void {
  const updated: PlaygroundProject = {
    ...project,
    updatedAt: new Date().toISOString()
  };

  const idx = inMemoryPlayground.findIndex((p) => p.id === project.id);

  if (idx >= 0) {
    inMemoryPlayground = inMemoryPlayground.map((p, i) => (i === idx ? updated : p));
  } else {
    inMemoryPlayground = [updated, ...inMemoryPlayground];
  }

  safeSetItem(STORAGE_KEY_PLAYGROUND, JSON.stringify(inMemoryPlayground));
}

export function createPlaygroundProject(
  title = 'Untitled Project',
  initial?: { mode?: PlaygroundMode; html?: string; css?: string; js?: string }
): PlaygroundProject {
  const mode: PlaygroundMode = initial?.mode ?? 'web';

  const project: PlaygroundProject = {
    id: `pg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: title.trim() || 'Untitled Project',
    mode,
    html: initial?.html ?? '<main class="card">\n  <h1>Hello Playground</h1>\n  <p>Build anything offline.</p>\n</main>\n',
    css: initial?.css ?? 'body {\n  font-family: system-ui, sans-serif;\n  padding: 2rem;\n}\n\n.card {\n  padding: 1.5rem;\n  border: 2px solid #e2e8f0;\n  border-radius: 12px;\n}\n',
    js: initial?.js ?? 'console.log("Playground ready");\n',
    updatedAt: new Date().toISOString()
  };

  savePlaygroundProject(project);

  return project;
}

export function deletePlaygroundProject(id: string): void {
  inMemoryPlayground = inMemoryPlayground.filter((p) => p.id !== id);
  safeSetItem(STORAGE_KEY_PLAYGROUND, JSON.stringify(inMemoryPlayground));
}

interface ProgressImportPayload {
  schema?: string;
  version?: number;
  completed?: string[];
  assisted?: string[];
  drafts?: Record<string, Record<string, string>>;
  projectCode?: Record<string, Record<string, string>>;
  playgroundProjects?: PlaygroundProject[];
  current?: CurrentLessonCoordinates;
}

function normalizeStringList(items: string[]): string[] {
  return items.filter((item) => item.length > 0 && item.trim().length > 0);
}

export function exportProgress(): string {
  return JSON.stringify({
    schema: PROGRESS_SCHEMA_ID,
    version: PROGRESS_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    completed: Array.from(inMemoryCompleted),
    assisted: Array.from(inMemoryAssisted),
    drafts: inMemoryDrafts,
    projectCode: inMemoryProjectCode,
    playgroundProjects: inMemoryPlayground,
    current: inMemoryCurrent,
  }, null, 2);
}

export function importProgress(jsonString: string, options: { merge?: boolean } = {}): boolean {
  const merge = options.merge ?? true;

  try {
    // SAFETY: JSON.parse returns a dynamically typed value; we validate every field below before reading.
    const data = JSON.parse(jsonString) as ProgressImportPayload | null;

    if (!data || !(data instanceof Object) || Array.isArray(data)) return false;

    const hasKnownField =
      'completed' in data ||
      'assisted' in data ||
      'drafts' in data ||
      'projectCode' in data ||
      'playgroundProjects' in data ||
      'current' in data;

    if (!hasKnownField) return false;

    if (Array.isArray(data.completed)) {
      const incoming = normalizeStringList(
        data.completed.map((v) => (Object.prototype.toString.call(v) === '[object String]' ? v : ''))
      );

      inMemoryCompleted = merge ? new Set([...inMemoryCompleted, ...incoming]) : new Set(incoming);

      if (hasStorage()) {
        localStorage.setItem(STORAGE_KEY_COMPLETED, JSON.stringify(Array.from(inMemoryCompleted)));
      }
    }

    if (Array.isArray(data.assisted)) {
      const incoming = normalizeStringList(
        data.assisted.map((v) => (Object.prototype.toString.call(v) === '[object String]' ? v : ''))
      );

      inMemoryAssisted = merge ? new Set([...inMemoryAssisted, ...incoming]) : new Set(incoming);

      if (hasStorage()) {
        localStorage.setItem(STORAGE_KEY_ASSISTED, JSON.stringify(Array.from(inMemoryAssisted)));
      }
    }

    if (data.drafts && data.drafts instanceof Object && !Array.isArray(data.drafts)) {
      inMemoryDrafts = merge ? { ...inMemoryDrafts, ...data.drafts } : data.drafts;

      if (hasStorage()) {
        localStorage.setItem(STORAGE_KEY_DRAFTS, JSON.stringify(inMemoryDrafts));
      }
    }

    if (data.projectCode && data.projectCode instanceof Object && !Array.isArray(data.projectCode)) {
      inMemoryProjectCode = merge ? { ...inMemoryProjectCode, ...data.projectCode } : data.projectCode;

      if (hasStorage()) {
        localStorage.setItem(STORAGE_KEY_PROJECT_CODE, JSON.stringify(inMemoryProjectCode));
      }
    }

    if (Array.isArray(data.playgroundProjects)) {
      const incoming = normalizePlaygroundList(data.playgroundProjects);

      if (merge) {
        const byId = new Map<string, PlaygroundProject>();

        for (const p of inMemoryPlayground) byId.set(p.id, p);

        for (const p of incoming) {
          const existing = byId.get(p.id);

          if (!existing || p.updatedAt >= existing.updatedAt) {
            byId.set(p.id, p);
          }
        }

        inMemoryPlayground = Array.from(byId.values());
      } else {
        inMemoryPlayground = incoming;
      }

      if (hasStorage()) {
        localStorage.setItem(STORAGE_KEY_PLAYGROUND, JSON.stringify(inMemoryPlayground));
      }
    }

    if (data.current && data.current instanceof Object && !Array.isArray(data.current)) {
      inMemoryCurrent = data.current;

      if (hasStorage()) {
        localStorage.setItem(STORAGE_KEY_CURRENT, JSON.stringify(inMemoryCurrent));
      }
    }

    return true;
  } catch (e) {
    console.error('Failed to import progress:', e);

    return false;
  }
}

export function resetAllProgress(): void {
  inMemoryCompleted = new Set<string>();
  inMemoryAssisted = new Set<string>();
  inMemoryDrafts = {};
  inMemoryProjectCode = {};
  inMemoryCurrent = null;

  safeRemoveItem(STORAGE_KEY_COMPLETED);
  safeRemoveItem(STORAGE_KEY_ASSISTED);
  safeRemoveItem(STORAGE_KEY_DRAFTS);
  safeRemoveItem(STORAGE_KEY_PROJECT_CODE);
  safeRemoveItem(STORAGE_KEY_CURRENT);
}

const STORAGE_KEY_THEME = 'weblove_theme';

export function getStoredTheme(): 'dark' | 'light' {
  if (hasStorage()) {
    const val = localStorage.getItem(STORAGE_KEY_THEME);

    if (val === 'dark' || val === 'light') return val;

    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  }

  return 'light';
}

export function setStoredTheme(theme: 'dark' | 'light'): void {
  safeSetItem(STORAGE_KEY_THEME, theme);
}

export type HomeViewMode = 'explorer' | 'levels';

const STORAGE_KEY_HOME_VIEW_MODE = 'weblove_home_view_mode';

export function getHomeViewMode(): HomeViewMode {
  if (hasStorage() && localStorage.getItem(STORAGE_KEY_HOME_VIEW_MODE) === 'levels') {
    return 'levels';
  }

  return 'explorer';
}

export function setHomeViewMode(mode: HomeViewMode): void {
  safeSetItem(STORAGE_KEY_HOME_VIEW_MODE, mode);
}

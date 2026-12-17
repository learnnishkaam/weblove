import masterCurriculum from '../data/master_curriculum.json';
import { normalizeTrackLessons } from './curriculumCore';

export interface TrackMetadata {
  id: string;
  title: string;
  source: string;
  lessonCount: number;
  testCount: number;
}

export interface Level {
  id: string;
  folder: string;
  title: string;
  tagline: string;
  type: string;
  tracks: TrackMetadata[];
}

export interface LessonTest {
  expected?: {
    type?: string;
    value?: any;
    inverse?: boolean;
    property?: string;
  };
  properties?: {
    byValue?: string;
    by?: string;
    type?: string;
    attribute?: string;
    attr?: string;
    operator?: string;
    code?: string;
    stdin?: string;
    regex?: string;
    flags?: string;
    property?: string;
    selector?: string;
    action?: string;
    actionValue?: any;
    width?: string;
    height?: string;
    typeValue?: string;
    source?: string;
    compiledPattern?: string;
    sourcePattern?: string;
    commandCode?: string;
    expectedStatus?: number;
    expectedMethod?: string;
    expectedPath?: string;
    expectedExitCode?: number;
    expectedHops?: number;
    stdoutIncludes?: string[];
    stderrIncludes?: string[];
    requestHeaderKey?: string;
    requestHeaderIncludes?: string;
    sqlSeed?: {
      tables: Record<string, Array<Record<string, string | number | boolean | null>>>;
      indexes?: Record<string, string[][]>;
    };
    sqlParams?: Array<string | number | boolean | null>;
    expectedColumns?: string[];
    expectedRowCount?: number;
    expectedRows?: Array<Record<string, string | number | boolean | null>>;
    expectedPlanContains?: string;
    forbidSelectStar?: boolean;
    requireParam?: boolean;
  };
  description?: string;
}

export interface LessonQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  sectionId?: string;
  chapterIndex?: number;
  chapterTitle?: string;
  title: string;
  body: string;
  task: string;
  hints?: string[];
  starterCodes?: Record<string, string>;
  solutionCodes?: Record<string, string>;
  tests: LessonTest[];
  questions?: LessonQuestion[];
  diagramId?: string;
}

export interface Track {
  id: string;
  title: string;
  description?: string;
  chapters?: Array<{
    index: number;
    title: string;
    lessonCount: number;
    lessonIds: string[];
  }>;
  lessons: Lesson[];
}

// Map of all curriculum files in Vite/Vitest
const curriculumModules = import.meta.glob<{ default: any }>('../data/curriculum/**/*.json');
const trackCache = new Map<string, Track>();

export function getCachedTrack(trackId: string): Track | undefined {
  return trackCache.get(trackId);
}

export function getLevels(): Level[] {
  // SAFETY: masterCurriculum JSON data schema is verified at build time
  return masterCurriculum.levels as Level[];
}

export function getLevel(levelId: string): Level | undefined {
  return getLevels().find(l => l.id === levelId);
}

export interface TrackLocationInfo {
  levelNumber: number;
  levelTitle: string;
  levelId: string;
  trackNumber: number;
  trackTotal: number;
  trackTitle: string;
  trackId: string;
}

export function getTrackLocation(trackId: string): TrackLocationInfo | undefined {
  const levels = getLevels();

  for (let lIdx = 0; lIdx < levels.length; lIdx++) {
    const lvl = levels[lIdx];
    const tIdx = lvl.tracks.findIndex(t => t.id === trackId);

    if (tIdx !== -1) {
      return {
        levelNumber: lIdx + 1,
        levelTitle: lvl.title,
        levelId: lvl.id,
        trackNumber: tIdx + 1,
        trackTotal: lvl.tracks.length,
        trackTitle: lvl.tracks[tIdx].title,
        trackId: lvl.tracks[tIdx].id
      };
    }
  }

  return undefined;
}

export async function getTrack(trackId: string): Promise<Track | undefined> {
  const cached = trackCache.get(trackId);

  if (cached) return cached;

  const levels = getLevels();
  let trackMeta: TrackMetadata | undefined;

  for (const lvl of levels) {
    const found = lvl.tracks.find(t => t.id === trackId);

    if (found) {
      trackMeta = found;
      break;
    }
  }

  if (!trackMeta) return undefined;

  // Source path from master curriculum, e.g. "curriculum/level_01_html/01_fundamentals.json"
  const cleanPath = trackMeta.source.replace(/^curriculum\//, '');
  const moduleKey = `../data/curriculum/${cleanPath}`;
  const loadModule = curriculumModules[moduleKey];

  if (!loadModule) {
    throw new Error(`Curriculum module not found for key: ${moduleKey}`);
  }

  const moduleData = await loadModule();
  const rawTrack = moduleData.default || moduleData;

  // Normalize lessons into array
  const lessonsList = normalizeTrackLessons<Lesson>(rawTrack);

  const normalized: Track = {
    id: rawTrack.id || trackMeta.id,
    title: rawTrack.title || trackMeta.title,
    description: rawTrack.description || '',
    chapters: rawTrack.chapters || [],
    lessons: lessonsList,
  };

  trackCache.set(trackId, normalized);

  return normalized;
}

export async function getLesson(trackId: string, lessonId: string): Promise<Lesson | undefined> {
  const track = await getTrack(trackId);

  if (!track) return undefined;

  return track.lessons.find(l => l.id === lessonId);
}

export type ProjectKind = 'multi-lesson' | 'single-lesson' | 'concept';

export interface ProjectInfo {
  type: ProjectKind;
  projectName: string;
  projectId: string;
  step?: number;
  totalSteps?: number;
}

/**
 * Classifies whether a lesson is a multi-lesson progressive project,
 * a standalone single-lesson capstone project, or a conceptual lesson.
 */
export function getLessonProjectInfo(lesson?: Lesson, track?: Track): ProjectInfo | null {
  if (!lesson) return null;

  // 1. Dedicated Multi-Lesson Project Track
  if (track) {
    const isDedicatedTrack = /^(project:|major milestone:|ui drill:)/i.test(track.title) || /clone/i.test(track.title);

    if (isDedicatedTrack) {
      const idx = track.lessons.findIndex(l => l.id === lesson.id);
      const cleanName = track.title.replace(/^(project:\s*|major milestone:\s*|ui drill:\s*)/i, '').trim();
      const slugId = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

      return {
        type: 'multi-lesson',
        projectName: cleanName,
        projectId: `${track.id}:${slugId}`,
        step: idx !== -1 ? idx + 1 : undefined,
        totalSteps: track.lessons.length
      };
    }
  }

  // 2. Embedded Multi-Lesson Project (e.g. "Project: Recipe Page - Ingredients" or chapter-grouped project series)
  if (track) {
    const chapter = track.chapters?.find(
      (ch) => ch.index === lesson.chapterIndex || ch.lessonIds?.includes(lesson.id)
    );

    const chapterLessons = chapter?.lessonIds?.length
      ? chapter.lessonIds
          .map((id) => track.lessons.find((l) => l.id === id))
          .filter((l): l is Lesson => Boolean(l))
      : lesson.chapterIndex !== undefined
        ? track.lessons.filter((l) => l.chapterIndex === lesson.chapterIndex)
        : [];

    const firstInChapter = chapterLessons[0];

    const chapterStartsWithProject =
      Boolean(firstInChapter) &&
      (/^project\b/i.test(firstInChapter.title) || /^project_/i.test(firstInChapter.id));

    const chapterTitleIsProject = Boolean(chapter?.title && /\bproject\b/i.test(chapter.title));

    const allPrefixedProject =
      chapterLessons.length > 1 && chapterLessons.every((l) => /^project:\s*/i.test(l.title));

    if (
      chapterLessons.length > 1 &&
      (allPrefixedProject || chapterStartsWithProject || chapterTitleIsProject)
    ) {
      // Preserve explicit "Project: <Name> - <Step>" naming when present across sibling steps
      const nameSource =
        /^project:\s*/i.test(lesson.title) && !allPrefixedProject
          ? lesson.title.replace(/^project:\s*/i, '').split(/\s*[-–—:]\s*/)[0]
          : chapter?.title && !/^chapter\s*\d+$/i.test(chapter.title.trim())
            ? chapter.title.replace(/^(chapter\s*\d+\s*[-–—:]\s*)/i, '')
            : firstInChapter
              ? firstInChapter.title.replace(/^project:\s*/i, '').split(/\s*[-–—:]\s*/)[0]
              : 'Project';

      const projectName = (nameSource || 'Project').trim();
      const slugId = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
      const stepIdx = chapterLessons.findIndex((l) => l.id === lesson.id);

      // If every step has a distinct "Project: X" title in the same chapter (e.g. intermediate_typescript Ch 6),
      // group all sibling steps under the shared chapter projectId so code carries forward.
      const distinctProjectPrefixes = new Set(
        chapterLessons.map((l) =>
          l.title.replace(/^project:\s*/i, '').split(/\s*[-–—:]\s*/)[0].trim().toLowerCase()
        )
      );

      const sharedId =
        allPrefixedProject && distinctProjectPrefixes.size > 1 && chapter
          ? `${track.id}:chapter_${chapter.index}`
          : `${track.id}:${slugId}`;

      return {
        type: 'multi-lesson',
        projectName,
        projectId: sharedId,
        step: stepIdx !== -1 ? stepIdx + 1 : undefined,
        totalSteps: chapterLessons.length
      };
    }
  }

  if (/^project:\s*/i.test(lesson.title)) {
    const parts = lesson.title.replace(/^project:\s*/i, '').split(/\s*[-–—:]\s*/);
    const projectName = parts[0]?.trim() || 'Project';
    const slugId = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const trackPrefix = track?.id || 'track';

    if (track) {
      const siblings = track.lessons.filter(
        (l) =>
          (lesson.chapterIndex !== undefined && l.chapterIndex === lesson.chapterIndex) ||
          l.title.toLowerCase().startsWith(`project: ${projectName.toLowerCase()}`)
      );

      const stepIdx = siblings.findIndex((l) => l.id === lesson.id);

      return {
        type: 'multi-lesson',
        projectName,
        projectId: `${trackPrefix}:${slugId}`,
        step: stepIdx !== -1 ? stepIdx + 1 : undefined,
        totalSteps: siblings.length
      };
    }

    return {
      type: 'multi-lesson',
      projectName,
      projectId: `${trackPrefix}:${slugId}`
    };
  }

  // 3. Single-Lesson Project Capstone
  if (
    /^(practice\s*-\s*|challenge:\s*|milestone:\s*)/i.test(lesson.title) ||
    /^proj_/i.test(lesson.id) ||
    /_card$/i.test(lesson.id)
  ) {
    if (lesson.task && lesson.tests && lesson.tests.length >= 1) {
      const cleanName = lesson.title.replace(/^(practice\s*-\s*|challenge:\s*|milestone:\s*)/i, '').trim();
      const slugId = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
      const trackPrefix = track?.id || 'track';

      return {
        type: 'single-lesson',
        projectName: cleanName,
        projectId: `${trackPrefix}:capstone:${slugId}:${lesson.id}`
      };
    }
  }

  return null;
}

/**
 * Determines whether a lesson is a conceptual reading lesson
 * (has theory/body content or no interactive tests, and is not a project).
 */
export function isConceptualReadingLesson(lesson?: Lesson, track?: Track): boolean {
  if (!lesson) return false;

  const proj = getLessonProjectInfo(lesson, track);

  if (proj) return false;

  const hasTests = Boolean(lesson.tests && lesson.tests.length > 0);
  const hasTask = Boolean(lesson.task && lesson.task.trim().length > 0);

  // If there are no automated tests, it's a reading/theory lesson
  if (!hasTests) return true;

  // If there's no coding task requirement, it's conceptual reading
  if (!hasTask) return true;

  return false;
}

/**
 * Finds the first uncompleted lesson in a level (across all its tracks in order).
 * If every lesson in the level is completed, falls back to the first lesson of the first track.
 */
export async function getNextUnsolvedLessonInLevel(
  levelId: string,
  isLessonCompleted: (lessonId: string, trackId?: string) => boolean
): Promise<{ trackId: string; lessonId: string } | null> {
  const level = getLevel(levelId);

  if (!level) return null;

  let firstFallback: { trackId: string; lessonId: string } | null = null;

  for (const trackMeta of level.tracks) {
    const track = await getTrack(trackMeta.id);

    if (!track || track.lessons.length === 0) continue;

    if (!firstFallback) {
      firstFallback = { trackId: track.id, lessonId: track.lessons[0].id };
    }

    for (const lesson of track.lessons) {
      if (!isLessonCompleted(lesson.id, track.id)) {
        return { trackId: track.id, lessonId: lesson.id };
      }
    }
  }

  return firstFallback;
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

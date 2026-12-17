import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  PROGRESS_SCHEMA_ID,
  PROGRESS_SCHEMA_VERSION,
  markCompleted,
  isCompleted,
  markAssisted,
  isAssisted,
  clearAssisted,
  getReviewQueue,
  getCompletedCount,
  getCompletedIds,
  getLevelCompletion,
  saveDraft,
  getDraft,
  saveProjectCode,
  getProjectCode,
  setCurrentLesson,
  getCurrentLesson,
  createPlaygroundProject,
  savePlaygroundProject,
  getPlaygroundProjects,
  deletePlaygroundProject,
  exportProgress,
  importProgress,
  resetAllProgress
} from '../src/lib/storage';

describe('Progress Storage, Review Queue & Playground Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    resetAllProgress();

    for (const p of getPlaygroundProjects()) {
      deletePlaygroundProject(p.id);
    }
  });

  it('tracks completed lessons, drafts, cumulative multi-lesson projects, and active coordinates', () => {
    expect(isCompleted('lesson_1')).toBe(false);
    expect(getCompletedCount()).toBe(0);

    markCompleted('lesson_1');
    markCompleted('lesson_2');
    expect(isCompleted('lesson_1')).toBe(true);
    expect(getCompletedCount()).toBe(2);

    const draftCode = { html: '<h1>Draft</h1>', css: 'h1 { color: red; }' };
    saveDraft('track_html', 'lesson_1', draftCode);
    expect(getDraft('track_html', 'lesson_1')).toEqual(draftCode);
    expect(getDraft('track_html', 'non_existent')).toBeNull();

    saveProjectCode('html_fundamentals:recipe_page', { html: '<h1>Recipe</h1>', css: '', js: '' });
    saveProjectCode('html_fundamentals:recipe_page', { html: '<h1>Recipe</h1>\n<p>Updated</p>', css: '', js: '' });
    expect(getProjectCode('html_fundamentals:recipe_page')?.html).toContain('<p>Updated</p>');

    setCurrentLesson('level_1', 'track_1', 'lesson_5');
    expect(getCurrentLesson()).toEqual({ levelId: 'level_1', trackId: 'track_1', lessonId: 'lesson_5' });
  });

  it('isolates colliding bare lesson IDs across tracks and counts level completion accurately', () => {
    markCompleted('universal_tag', 'loaders');
    markAssisted('universal_tag', 'loaders');

    expect(isCompleted('universal_tag', 'loaders')).toBe(true);
    expect(isCompleted('universal_tag', 'speedy_truck')).toBe(false);
    expect(isCompleted('universal_tag', 'solar_eclipse')).toBe(false);

    expect(isAssisted('universal_tag', 'loaders')).toBe(true);
    expect(isAssisted('universal_tag', 'speedy_truck')).toBe(false);

    const prog = getLevelCompletion('level_3_animations_and_clones');
    expect(prog.completed).toBe(1);
  });

  it('tracks assisted lessons in the spaced-repetition review queue and clears them on unassisted mastery', () => {
    expect(isAssisted('review_probe', 'css_grid_modern')).toBe(false);

    markAssisted('review_probe', 'css_grid_modern');
    expect(isAssisted('review_probe', 'css_grid_modern')).toBe(true);

    const queue = getReviewQueue(50);
    expect(queue.some((item) => item.trackId === 'css_grid_modern' && item.lessonId === 'review_probe')).toBe(true);

    clearAssisted('review_probe', 'css_grid_modern');
    expect(isAssisted('review_probe', 'css_grid_modern')).toBe(false);
  });

  it('handles localStorage QuotaExceededError gracefully without throwing', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    expect(() => markCompleted('l1', 't1')).not.toThrow();
    expect(() => saveDraft('t1', 'l1', { html: '<p>hi</p>' })).not.toThrow();
    spy.mockRestore();
  });

  it('exports and imports v3 progress backups, merges legacy IDs, and rejects invalid JSON', () => {
    markCompleted('lesson_1');
    markCompleted('lesson_2');
    markAssisted('lesson_2');
    saveDraft('t1', 'l1', { html: '<code>hello</code>' });
    saveProjectCode('t1:proj', { html: '<code>pipeline</code>' });
    const proj = createPlaygroundProject('Demo Card');

    const exportedRaw = exportProgress();
    const exported = JSON.parse(exportedRaw);
    expect(exported.schema).toBe(PROGRESS_SCHEMA_ID);
    expect(exported.version).toBe(PROGRESS_SCHEMA_VERSION);
    expect(exported.completed).toContain('lesson_1');
    expect(exported.playgroundProjects).toHaveLength(1);
    expect(exported.playgroundProjects[0].id).toBe(proj.id);

    resetAllProgress();
    expect(getCompletedCount()).toBe(0);
    expect(getDraft('t1', 'l1')).toBeNull();

    expect(importProgress(exportedRaw)).toBe(true);
    expect(isCompleted('lesson_1')).toBe(true);
    expect(isCompleted('lesson_2')).toBe(true);
    expect(isAssisted('lesson_2')).toBe(true);
    expect(getDraft('t1', 'l1')).toEqual({ html: '<code>hello</code>' });
    expect(getProjectCode('t1:proj')).toEqual({ html: '<code>pipeline</code>' });

    // Merge legacy backup without losing existing IDs
    const legacyBackup = JSON.stringify({
      version: 1,
      completed: ['new-lesson-added-in-v2', 123, ''],
      drafts: { 'track:new-lesson': { html: '<p>Draft</p>' } }
    });

    expect(importProgress(legacyBackup)).toBe(true);
    expect(getCompletedIds()).toContain('lesson_1');
    expect(getCompletedIds()).toContain('new-lesson-added-in-v2');

    // Reject malformed payloads safely
    expect(importProgress('{not-valid-json')).toBe(false);
    expect(importProgress('null')).toBe(false);
  });

  it('supports playground project CRUD and preserves playground projects when resetting curriculum progress', () => {
    const p1 = createPlaygroundProject('First');
    savePlaygroundProject({ ...p1, html: '<h1>Updated</h1>' });

    expect(getPlaygroundProjects()).toHaveLength(1);
    expect(getPlaygroundProjects()[0].html).toBe('<h1>Updated</h1>');

    markCompleted('html-1');
    resetAllProgress();
    expect(isCompleted('html-1')).toBe(false);
    expect(getPlaygroundProjects().map((p) => p.id)).toEqual([p1.id]);

    deletePlaygroundProject(p1.id);
    expect(getPlaygroundProjects()).toHaveLength(0);
  });
});

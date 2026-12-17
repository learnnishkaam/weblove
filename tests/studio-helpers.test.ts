import { describe, it, expect } from 'vitest';
import {
  extractDocumentTitle,
  normalizeConsoleLevel,
  clampEditorFontSize,
  isTextInputTarget,
  resolveStudioShortcut
} from '../src/features/studio/studioHelpers';
import { filterSearchItems } from '../src/lib/curriculum';

describe('Studio Helpers (Preview Title, Console, Search, Font Size & Keyboard Shortcuts)', () => {
  it('extracts and trims <title> from HTML documents and returns empty string otherwise', () => {
    expect(extractDocumentTitle('<html><head><title>My First Web Page</title></head><body></body></html>')).toBe(
      'My First Web Page'
    );
    expect(extractDocumentTitle('<title>\n   WebLove Playground \n</title>')).toBe('WebLove Playground');
    expect(extractDocumentTitle('<div class="card"><h1>No Title</h1></div>')).toBe('');
    expect(extractDocumentTitle('')).toBe('');
    expect(extractDocumentTitle('   \n  ')).toBe('');
    expect(extractDocumentTitle('console.log("Hello JavaScript!");')).toBe('');
  });

  it('normalizes preview console message levels safely', () => {
    expect(normalizeConsoleLevel('error')).toBe('error');
    expect(normalizeConsoleLevel('warn')).toBe('warn');
    expect(normalizeConsoleLevel('info')).toBe('info');
    expect(normalizeConsoleLevel('debug')).toBe('log');
    expect(normalizeConsoleLevel(undefined)).toBe('log');
  });

  it('clamps editor font size between 12 and 20 and falls back on non-finite input', () => {
    expect(clampEditorFontSize(10)).toBe(12);
    expect(clampEditorFontSize(15)).toBe(15);
    expect(clampEditorFontSize(24)).toBe(20);
    expect(clampEditorFontSize(Number.NaN)).toBe(14);
  });

  it('filters multi-term lesson search queries across title, track, and level', () => {
    const items = [
      { title: 'Flexbox Alignment', searchText: 'flexbox alignment css layout level 2' },
      { title: 'Grid Template Areas', searchText: 'grid template areas css layout level 2' },
      { title: 'Array Map & Filter', searchText: 'array map & filter javascript basics level 5' }
    ];

    expect(filterSearchItems(items, '')).toHaveLength(3);
    expect(filterSearchItems(items, 'css grid')).toEqual([items[1]]);
    expect(filterSearchItems(items, 'level 2')).toHaveLength(2);
    expect(filterSearchItems(items, 'nonexistent')).toEqual([]);
  });

  it('resolves studio keyboard shortcuts and prevents ? from firing inside inputs or CodeMirror editors', () => {
    expect(resolveStudioShortcut({ key: 'Escape' })).toBe('escape');
    expect(resolveStudioShortcut({ key: 'Enter', ctrlKey: true })).toBe('run');
    expect(resolveStudioShortcut({ key: 'Enter', metaKey: true })).toBe('run');
    expect(resolveStudioShortcut({ key: 'Enter', shiftKey: true })).toBe('preview');
    expect(resolveStudioShortcut({ key: 'ArrowRight', altKey: true })).toBe('next');
    expect(resolveStudioShortcut({ key: 'ArrowLeft', altKey: true })).toBe('prev');
    expect(resolveStudioShortcut({ key: 'h', altKey: true })).toBe('hint');
    expect(resolveStudioShortcut({ key: 'H', altKey: true })).toBe('hint');

    const div = document.createElement('div');
    const input = document.createElement('input');
    const textarea = document.createElement('textarea');
    const cmWrapper = document.createElement('div');
    cmWrapper.className = 'cm-editor';
    const cmContent = document.createElement('div');
    cmWrapper.appendChild(cmContent);

    expect(isTextInputTarget(div)).toBe(false);
    expect(isTextInputTarget(input)).toBe(true);
    expect(isTextInputTarget(textarea)).toBe(true);
    expect(isTextInputTarget(cmContent)).toBe(true);

    expect(resolveStudioShortcut({ key: '?', target: div })).toBe('shortcuts');
    expect(resolveStudioShortcut({ key: '/', shiftKey: true, target: div })).toBe('shortcuts');
    expect(resolveStudioShortcut({ key: '?', target: input })).toBeNull();
    expect(resolveStudioShortcut({ key: '?', target: textarea })).toBeNull();
    expect(resolveStudioShortcut({ key: '?', target: cmContent })).toBeNull();
  });
});

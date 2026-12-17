import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { parse } from '@markmap/parse';
import { toPlainText, walkTree } from '@markmap/core';
import {
  buildMindMapMarkdown,
  findMindMapItemByText,
  searchMindMapItems,
  handleMindMapKeyZoom,
  handleMindMapWheelZoom,
  listenToNativeZoom
} from '../src/features/mindmap/mindMap';
import { getMindMapForLevel } from '../src/features/mindmap/data';

describe('MindMap Coverage & Zoom Isolation', () => {
  it('uses scoped @markmap/* 1.x packages and parses all 13 level mind maps without dropped raw HTML', () => {
    const pkgRaw = fs.readFileSync(path.resolve(__dirname, '..', 'package.json'), 'utf8');

    // SAFETY: package.json conforms to standard npm manifest JSON shape.
    const pkg = JSON.parse(pkgRaw) as { dependencies: Record<string, string> };

    expect(pkg.dependencies['@markmap/parse']).toBeDefined();
    expect(pkg.dependencies['@markmap/view']).toBeDefined();
    expect(pkg.dependencies['@markmap/core']).toBeDefined();
    expect(pkg.dependencies['markmap-lib']).toBeUndefined();
    expect(pkg.dependencies['markmap-view']).toBeUndefined();

    const checkedIds = new Set<string>();

    for (let lvl = 1; lvl <= 17; lvl++) {
      const map = getMindMapForLevel(lvl);
      expect(map, `Expected MindMapConfig for level ${lvl}`).not.toBeNull();
      expect(map!.categories.length).toBeGreaterThan(0);

      if (checkedIds.has(map!.id)) continue;

      checkedIds.add(map!.id);

      const markdown = buildMindMapMarkdown(map!);
      expect(markdown).toMatch(/^# \*\*/);
      expect(markdown).not.toContain('# <strong>');
      expect(markdown).not.toContain('### <code>');
      expect(markdown).not.toContain('  - <code>');

      const { root } = parse(markdown);
      expect(toPlainText(root.content)).toBe(map!.rootTitle);

      const allNodeTexts: string[] = [];

      walkTree(root, (node) => {
        const text = toPlainText(node.content).trim();
        expect(text.length, `Unexpected empty node in ${map!.id}`).toBeGreaterThan(0);
        allNodeTexts.push(text);
      });

      for (const cat of map!.categories) {
        for (const item of cat.items) {
          expect(
            allNodeTexts.some((t) => t.includes(item.key) && t.includes(item.label)),
            `Expected parsed node for ${item.key} · ${item.label} in ${map!.id}`
          ).toBe(true);
        }
      }
    }
  });

  it('routes Level 17 Full-Stack Security to the Full-Stack Backend MindMap rather than Level 9 Systems', () => {
    const l17ByNumberAndTitle = getMindMapForLevel(17, 'Level 17: Full-Stack Auth, OAuth 2.0 & Server Security');
    const l17ByTitleOnly = getMindMapForLevel(undefined, 'Level 17: Full-Stack Auth, OAuth 2.0 & Server Security');
    const l9ByNumberAndTitle = getMindMapForLevel(9, 'Level 9: Frontend Security & In-RAM Cryptography');

    expect(l17ByNumberAndTitle?.id).toBe('fullstack_backend');
    expect(l17ByTitleOnly?.id).toBe('fullstack_backend');
    expect(l9ByNumberAndTitle?.id).toBe('systems');
  });

  it('matches mind map items by exact heading tokens without substring collisions and searches entries', () => {
    const htmlMap = getMindMapForLevel(1)!;
    const anchor = findMindMapItemByText(htmlMap, '<a> · Anchor Link');
    const unrelated = findMindMapItemByText(htmlMap, 'Random text mentioning <a> inline');

    expect(anchor?.key).toBe('<a>');
    expect(unrelated).toBeNull();

    const matches = searchMindMapItems(htmlMap, 'iframe');

    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].item.key).toBe('<iframe>');

    // Every mind map across all 17 levels must have deep mental-model coverage and clean writing hygiene
    const checked = new Set<string>();

    for (let lvl = 1; lvl <= 17; lvl++) {
      const map = getMindMapForLevel(lvl)!;

      if (checked.has(map.id)) continue;

      checked.add(map.id);

      const totalItems = map.categories.reduce((acc, cat) => acc + cat.items.length, 0);

      expect(totalItems, `Mind map '${map.id}' is too shallow`).toBeGreaterThanOrEqual(10);

      const serialized = JSON.stringify(map);

      expect(serialized, `Em/en dash found in mind map '${map.id}'`).not.toMatch(/[—–]/);
      expect(serialized, `Non-official domain found in mind map '${map.id}'`).not.toMatch(
        /example\.com|weblove\.dev/i
      );
    }

    // Verify search finds JS array methods and curl flags
    const jsMap = getMindMapForLevel(5)!;
    const curlMap = getMindMapForLevel(14)!;

    expect(searchMindMapItems(jsMap, 'reduce').length).toBeGreaterThan(0);
    expect(searchMindMapItems(curlMap, '--fail-with-body').length).toBeGreaterThan(0);
    expect(searchMindMapItems(curlMap, '%{time_starttransfer}').length).toBeGreaterThan(0);
  });

  it('ignores non-ctrl/non-meta wheel events so normal scroll/pan works', () => {
    const preventDefault = vi.fn();
    const stopPropagation = vi.fn();
    const rescale = vi.fn();

    const handled = handleMindMapWheelZoom(
      { ctrlKey: false, metaKey: false, deltaY: -120, preventDefault, stopPropagation },
      rescale
    );

    expect(handled).toBe(false);
    expect(preventDefault).not.toHaveBeenCalled();
    expect(stopPropagation).not.toHaveBeenCalled();
    expect(rescale).not.toHaveBeenCalled();
  });

  it('prevents WebKitGTK page zoom and rescales Markmap on ctrl+wheel / pinch', () => {
    const preventDefault = vi.fn();
    const stopPropagation = vi.fn();
    const rescale = vi.fn();

    expect(
      handleMindMapWheelZoom(
        { ctrlKey: true, metaKey: false, deltaY: -100, preventDefault, stopPropagation },
        rescale
      )
    ).toBe(true);
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(rescale).toHaveBeenCalledWith(1.12);

    expect(
      handleMindMapWheelZoom(
        { ctrlKey: false, metaKey: true, deltaY: 100, preventDefault, stopPropagation },
        rescale
      )
    ).toBe(true);
    expect(rescale).toHaveBeenLastCalledWith(0.89);
  });

  it('intercepts Ctrl/Cmd +/-/0 keyboard zoom shortcuts for Markmap', () => {
    const preventDefault = vi.fn();
    const stopPropagation = vi.fn();
    const rescale = vi.fn();
    const fit = vi.fn();

    expect(
      handleMindMapKeyZoom({ ctrlKey: true, metaKey: false, key: '=', preventDefault, stopPropagation }, { rescale, fit })
    ).toBe(true);
    expect(rescale).toHaveBeenLastCalledWith(1.2);

    expect(
      handleMindMapKeyZoom({ ctrlKey: true, metaKey: false, key: '-', preventDefault, stopPropagation }, { rescale, fit })
    ).toBe(true);
    expect(rescale).toHaveBeenLastCalledWith(0.83);

    expect(
      handleMindMapKeyZoom({ ctrlKey: false, metaKey: true, key: '0', preventDefault, stopPropagation }, { rescale, fit })
    ).toBe(true);
    expect(fit).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(3);
  });

  it('subscribes to Tauri native-zoom events and forwards valid scale factors', async () => {
    interface MockTauriZoomWindow extends Window {
      __TAURI_INTERNALS__?: {
        invoke: typeof invoke;
        transformCallback: typeof transformCallback;
      };
    }

    const callbacks: Array<(event: { payload?: number }) => void> = [];
    const invoke = vi.fn().mockResolvedValue(42);

    const transformCallback = vi.fn((cb: (event: { payload?: number }) => void) => {
      callbacks.push(cb);

      return 7;
    });

    // SAFETY: MockTauriZoomWindow extends Window with optional Tauri desktop IPC internals.
    const tauriWindow = window as MockTauriZoomWindow;
    const prevInternals = tauriWindow.__TAURI_INTERNALS__;
    tauriWindow.__TAURI_INTERNALS__ = { invoke, transformCallback };

    try {
      const onZoom = vi.fn();
      const unlisten = await listenToNativeZoom(onZoom);

      expect(invoke).toHaveBeenCalledWith('plugin:event|listen', {
        event: 'native-zoom',
        target: { kind: 'Any' },
        handler: 7
      });

      callbacks[0]?.({ payload: 1.12 });
      callbacks[0]?.({ payload: -1 });
      expect(onZoom).toHaveBeenCalledTimes(1);
      expect(onZoom).toHaveBeenCalledWith(1.12);

      unlisten();
      expect(invoke).toHaveBeenCalledWith('plugin:event|unlisten', {
        event: 'native-zoom',
        eventId: 42
      });
    } finally {
      tauriWindow.__TAURI_INTERNALS__ = prevInternals;
    }
  });
});

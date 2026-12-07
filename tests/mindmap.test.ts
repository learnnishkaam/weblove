import { describe, expect, it, vi } from 'vitest';
import { handleMindMapKeyZoom, handleMindMapWheelZoom, listenToNativeZoom } from '../src/lib/mindMap';
import { getMindMapForLevel } from '../src/data/mindMaps';

describe('MindMap Coverage & Zoom Isolation', () => {
  it('provides Mind Maps across all 13 levels', () => {
    for (let lvl = 1; lvl <= 13; lvl++) {
      const map = getMindMapForLevel(lvl);
      expect(map, `Expected MindMapConfig for level ${lvl}`).not.toBeNull();
      expect(map!.categories.length).toBeGreaterThan(0);
    }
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
    const callbacks: Array<(event: { payload?: number }) => void> = [];
    const invoke = vi.fn().mockResolvedValue(42);
    const transformCallback = vi.fn((cb: (event: { payload?: number }) => void) => {
      callbacks.push(cb);

      return 7;
    });

    const prevInternals = (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = { invoke, transformCallback };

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
      (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = prevInternals;
    }
  });
});

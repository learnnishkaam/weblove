import type { MindMapConfig } from '../lib/mindMap';
import { HTML5_MIND_MAP_CONFIG } from './html5MindMap';
import { CSS_MIND_MAP_CONFIG } from './cssMindMap';
import {
  JS_DOM_MIND_MAP_CONFIG,
  TS_OOP_MIND_MAP_CONFIG,
  SYSTEMS_MIND_MAP_CONFIG,
  SVELTE_TAURI_MIND_MAP_CONFIG
} from './advancedMindMaps';

export function getMindMapForLevel(
  levelNumber?: number,
  folderOrTitle?: string
): MindMapConfig | null {
  const normalized = (folderOrTitle || '').toLowerCase();

  if (levelNumber === 1 || normalized.includes('html')) {
    return HTML5_MIND_MAP_CONFIG;
  }

  if (
    levelNumber === 2 ||
    levelNumber === 3 ||
    levelNumber === 4 ||
    normalized.includes('css') ||
    normalized.includes('tailwind')
  ) {
    return CSS_MIND_MAP_CONFIG;
  }

  if (
    levelNumber === 5 ||
    levelNumber === 6 ||
    levelNumber === 7 ||
    normalized.includes('javascript') ||
    normalized.includes('dom') ||
    normalized.includes('async')
  ) {
    return JS_DOM_MIND_MAP_CONFIG;
  }

  if (
    levelNumber === 8 ||
    normalized.includes('typescript') ||
    normalized.includes('oop')
  ) {
    return TS_OOP_MIND_MAP_CONFIG;
  }

  if (
    levelNumber === 9 ||
    levelNumber === 10 ||
    levelNumber === 11 ||
    normalized.includes('security') ||
    normalized.includes('offline') ||
    normalized.includes('performance')
  ) {
    return SYSTEMS_MIND_MAP_CONFIG;
  }

  if (
    levelNumber === 12 ||
    levelNumber === 13 ||
    normalized.includes('svelte') ||
    normalized.includes('tauri')
  ) {
    return SVELTE_TAURI_MIND_MAP_CONFIG;
  }

  return null;
}

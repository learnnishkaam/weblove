import type { MindMapConfig } from '../mindMap';
import { HTML5_MIND_MAP_CONFIG } from './html5MindMap';
import { CSS_MIND_MAP_CONFIG } from './cssMindMap';
import {
  JS_DOM_MIND_MAP_CONFIG,
  TS_OOP_MIND_MAP_CONFIG,
  SYSTEMS_MIND_MAP_CONFIG,
  SVELTE_TAURI_MIND_MAP_CONFIG,
  DEVTOOLS_CURL_MIND_MAP_CONFIG,
  FULLSTACK_BACKEND_MIND_MAP_CONFIG
} from './advancedMindMaps';

export function getMindMapForLevel(
  levelNumber?: number,
  folderOrTitle?: string
): MindMapConfig | null {
  if (levelNumber !== undefined) {
    if (levelNumber === 1) return HTML5_MIND_MAP_CONFIG;

    if (levelNumber >= 2 && levelNumber <= 4) return CSS_MIND_MAP_CONFIG;

    if (levelNumber >= 5 && levelNumber <= 7) return JS_DOM_MIND_MAP_CONFIG;

    if (levelNumber === 8) return TS_OOP_MIND_MAP_CONFIG;

    if (levelNumber >= 9 && levelNumber <= 11) return SYSTEMS_MIND_MAP_CONFIG;

    if (levelNumber === 12 || levelNumber === 13) return SVELTE_TAURI_MIND_MAP_CONFIG;

    if (levelNumber === 14) return DEVTOOLS_CURL_MIND_MAP_CONFIG;

    if (levelNumber >= 15 && levelNumber <= 17) return FULLSTACK_BACKEND_MIND_MAP_CONFIG;
  }

  const normalized = (folderOrTitle || '').toLowerCase();

  if (normalized.includes('html')) {
    return HTML5_MIND_MAP_CONFIG;
  }

  if (normalized.includes('css') || normalized.includes('tailwind')) {
    return CSS_MIND_MAP_CONFIG;
  }

  if (
    normalized.includes('javascript') ||
    normalized.includes('dom') ||
    normalized.includes('async')
  ) {
    return JS_DOM_MIND_MAP_CONFIG;
  }

  if (normalized.includes('typescript') || normalized.includes('oop')) {
    return TS_OOP_MIND_MAP_CONFIG;
  }

  if (
    normalized.includes('fullstack') ||
    normalized.includes('full-stack') ||
    normalized.includes('backend') ||
    normalized.includes('sql')
  ) {
    return FULLSTACK_BACKEND_MIND_MAP_CONFIG;
  }

  if (
    normalized.includes('security') ||
    normalized.includes('offline') ||
    normalized.includes('performance')
  ) {
    return SYSTEMS_MIND_MAP_CONFIG;
  }

  if (normalized.includes('svelte') || normalized.includes('tauri')) {
    return SVELTE_TAURI_MIND_MAP_CONFIG;
  }

  if (normalized.includes('devtools') || normalized.includes('curl')) {
    return DEVTOOLS_CURL_MIND_MAP_CONFIG;
  }

  return null;
}

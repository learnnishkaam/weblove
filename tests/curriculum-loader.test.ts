import { describe, it, expect } from 'vitest';
import {
  getLevels,
  getLevel,
  getTrack,
  getLesson,
  getTrackLocation,
  getLessonProjectInfo,
  getNextUnsolvedLessonInLevel,
  isConceptualReadingLesson
} from '../src/lib/curriculum';
import { profileCurriculum } from '../src/features/curriculum/curriculumInspector';
import { SNAKE_LEVELS } from '../src/features/curriculum/snake_levels';

describe('Curriculum Loader, Navigation & Inspector', () => {
  it('loads all 17 core curriculum levels and retrieves levels, tracks, and lessons', async () => {
    const levels = getLevels();
    expect(levels.length).toBe(17);
    expect(levels[0].id).toBe('level_1_html_craftsperson');
    expect(levels[0].title).toContain('HTML Craftsperson');

    const level1 = getLevel('level_1_html_craftsperson');
    expect(level1).toBeDefined();
    expect(level1?.tracks.length).toBeGreaterThan(0);
    expect(level1?.tracks[0].id).toBe('html_fundamentals');

    const track = await getTrack('html_fundamentals');
    expect(track).toBeDefined();
    expect(track?.id).toBe('html_fundamentals');
    expect(track?.lessons.length).toBeGreaterThan(0);

    const firstLesson = track!.lessons[0];
    expect(firstLesson.id).toBeDefined();
    expect(firstLesson.title).toBeDefined();
    expect(firstLesson.task).toBeDefined();
    expect(Array.isArray(firstLesson.tests)).toBe(true);

    const fetched = await getLesson('html_fundamentals', firstLesson.id);
    expect(fetched).toBeDefined();
    expect(fetched?.id).toBe(firstLesson.id);
    expect(fetched?.starterCodes).toBeDefined();
  });

  it('maps tracks across all levels to their exact parent level and returns undefined for unknown tracks', () => {
    const testCases = [
      { trackId: 'html_fundamentals', expectedLevel: 'level_1_html_craftsperson', expectedLevelNumber: 1 },
      { trackId: 'cool_tags', expectedLevel: 'level_1_html_craftsperson', expectedLevelNumber: 1 },
      { trackId: 'seo_and_metadata', expectedLevel: 'level_1_html_craftsperson', expectedLevelNumber: 1 },
      { trackId: 'css_styling', expectedLevel: 'level_2_css_mastery', expectedLevelNumber: 2 },
      { trackId: 'css_grid_modern', expectedLevel: 'level_2_css_mastery', expectedLevelNumber: 2 },
      { trackId: 'css_animations', expectedLevel: 'level_3_animations_and_clones', expectedLevelNumber: 3 },
      { trackId: 'tailwind_fundamentals', expectedLevel: 'level_4_tailwind_branch', expectedLevelNumber: 4 },
      { trackId: 'js_fundamentals', expectedLevel: 'level_5_js_fundamentals_and_logic', expectedLevelNumber: 5 },
      { trackId: 'wcag_a11y_and_web_apis', expectedLevel: 'level_6_dom_and_interactive_apps', expectedLevelNumber: 6 },
      { trackId: 'html5_browser_apis', expectedLevel: 'level_6_dom_and_interactive_apps', expectedLevelNumber: 6 },
      { trackId: 'intro_typescript', expectedLevel: 'level_8_typescript_and_oop', expectedLevelNumber: 8 },
      { trackId: 'testing_and_debugging', expectedLevel: 'level_8_typescript_and_oop', expectedLevelNumber: 8 },
      { trackId: 'svelte5_reactive_ui', expectedLevel: 'level_12_svelte_modern_ui', expectedLevelNumber: 12 },
      { trackId: 'tauri2_desktop_bridge', expectedLevel: 'level_13_tauri_native_desktop', expectedLevelNumber: 13 },
      { trackId: 'production_workflow', expectedLevel: 'level_13_tauri_native_desktop', expectedLevelNumber: 13 },
      { trackId: 'browser_devtools_mastery', expectedLevel: 'level_14_devtools_and_curl', expectedLevelNumber: 14 },
      { trackId: 'curl_http_cli_mastery', expectedLevel: 'level_14_devtools_and_curl', expectedLevelNumber: 14 },
      { trackId: 'backend_rest_architecture', expectedLevel: 'level_15_backend_apis', expectedLevelNumber: 15 },
      { trackId: 'sql_and_injection_defense', expectedLevel: 'level_16_sql_databases', expectedLevelNumber: 16 },
      { trackId: 'fullstack_server_security', expectedLevel: 'level_17_fullstack_security', expectedLevelNumber: 17 }
    ];

    for (const tc of testCases) {
      const loc = getTrackLocation(tc.trackId);
      expect(loc).toBeDefined();
      expect(loc?.levelId).toBe(tc.expectedLevel);
      expect(loc?.levelNumber).toBe(tc.expectedLevelNumber);
    }

    expect(getTrackLocation('non_existent_track_xyz')).toBeUndefined();
  });

  it('classifies multi-lesson projects, chapter project groups, and single-lesson capstones accurately', async () => {
    const htmlTrack = await getTrack('html_fundamentals');
    expect(htmlTrack).toBeDefined();

    const recipeStep = htmlTrack!.lessons.find((l) => l.id === 'recipe_title_and_description');
    expect(recipeStep).toBeDefined();

    const projectInfo = getLessonProjectInfo(recipeStep!, htmlTrack!);
    expect(projectInfo?.type).toBe('multi-lesson');
    expect(projectInfo?.projectName).toBe('Recipe Page');
    expect(projectInfo?.projectId).toBe('html_fundamentals:recipe_page');
    expect(projectInfo?.totalSteps).toBe(3);
    expect(isConceptualReadingLesson(recipeStep!, htmlTrack!)).toBe(false);

    const capstoneLesson = htmlTrack!.lessons.find((l) => l.id === 'simple_profile_card');
    expect(capstoneLesson).toBeDefined();
    const capstoneInfo = getLessonProjectInfo(capstoneLesson!, htmlTrack!);
    expect(capstoneInfo?.type).toBe('single-lesson');
    expect(isConceptualReadingLesson(capstoneLesson!, htmlTrack!)).toBe(false);

    const tsTrack = await getTrack('intermediate_typescript');
    expect(tsTrack).toBeDefined();
    const orderModel = tsTrack!.lessons.find((l) => l.id === 'project_order_model');
    const validateOrders = tsTrack!.lessons.find((l) => l.id === 'project_validate_orders');
    expect(orderModel).toBeDefined();
    expect(validateOrders).toBeDefined();

    const info1 = getLessonProjectInfo(orderModel!, tsTrack!);
    const info2 = getLessonProjectInfo(validateOrders!, tsTrack!);
    expect(info1?.type).toBe('multi-lesson');
    expect(info2?.type).toBe('multi-lesson');
    expect(info1?.projectId).toBe(info2?.projectId);
  });

  it('navigates to the next unsolved lesson in a level and starts Level 13 at Lesson 1', async () => {
    const first = await getNextUnsolvedLessonInLevel('level_1_html_craftsperson', () => false);
    expect(first?.lessonId).toBe('basic_structure_of_an_html');

    const next = await getNextUnsolvedLessonInLevel(
      'level_1_html_craftsperson',
      (id) => id === 'basic_structure_of_an_html'
    );

    expect(next).not.toBeNull();
    expect(next?.lessonId).not.toBe('basic_structure_of_an_html');

    const level13 = SNAKE_LEVELS.find((l) => l.id === 'level_13_tauri_native_desktop');
    expect(level13?.firstLessonId).toBe('tauri_web_to_desktop_config');
  });

  it('profiles all 1,268 lessons with healthy SVGs, solutions, and progressive hints', () => {
    const { profiles, stats } = profileCurriculum();

    expect(profiles.length).toBe(1268);
    expect(stats.totalLessons).toBe(1268);
    expect(stats.totalLevels).toBe(17);
    expect(stats.totalTracks).toBe(64);
    expect(stats.withSolutionCount).toBe(1268);
    expect(stats.missingSolutionCount).toBe(0);
    expect(stats.withAnySvg).toBeGreaterThan(0);
    expect(stats.brokenSvgCount).toBe(0);
    expect(stats.noHintsCount).toBe(0);
    expect(stats.multipleHintsCount).toBeGreaterThan(0);

    const sample = profiles[0];
    expect(sample).toHaveProperty('levelId');
    expect(sample).toHaveProperty('trackId');
    expect(sample).toHaveProperty('lessonId');
    expect(sample).toHaveProperty('hasBody');
    expect(sample).toHaveProperty('hasTask');
    expect(sample).toHaveProperty('hintCount');
    expect(sample).toHaveProperty('hasSolution', true);
    expect(Array.isArray(sample.solutionLanguages)).toBe(true);
    expect(sample).toHaveProperty('svgHealth');

    const svgExercises = profiles.filter((p) => p.hasInlineSvg || p.hasSvgAssets);
    expect(svgExercises.length).toBeGreaterThanOrEqual(30);

    for (const p of svgExercises) {
      expect(p.svgHealth).toBe('healthy');
      expect(p.svgIssues.length).toBe(0);
    }
  });
});

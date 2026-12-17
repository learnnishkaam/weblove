import {
  Code2,
  Flame,
  Zap,
  Shield,
  Database,
  Cpu,
  Terminal,
  Server
} from '@lucide/svelte';
import masterCurriculum from '../../data/master_curriculum.json';

export interface SnakeLevelItem {
  id: string;
  levelNumber: number;
  title: string;
  shortTitle: string;
  tagline: string;
  badgeText: string;
  color: string;
  borderColor: string;
  textColor: string;
  icon: any;
  trackCount: number;
  lessonCount: number;
  testCount: number;
  firstTrackId: string;
  firstLessonId: string;
  row: number; // 0, 1, 2
  col: number; // 0 to 4
  direction: 'ltr' | 'rtl';
}

const RAW_SNAKE_LEVELS: SnakeLevelItem[] = [
  // Row 1: Left to Right (Levels 1 to 5)
  {
    id: 'level_1_html_craftsperson',
    levelNumber: 1,
    title: 'HTML Core Fundamentals',
    shortTitle: 'HTML5',
    tagline: 'Semantic markup, modern tags, and media shells',
    badgeText: 'HTML5',
    color: '#E34F26',
    borderColor: '#B83510',
    textColor: '#ffffff',
    icon: Code2,
    trackCount: 4,
    lessonCount: 72,
    testCount: 363,
    firstTrackId: 'html_fundamentals',
    firstLessonId: 'basic_structure_of_an_html',
    row: 0,
    col: 0,
    direction: 'ltr'
  },
  {
    id: 'level_2_css_mastery',
    levelNumber: 2,
    title: 'Modern CSS & Layouts',
    shortTitle: 'CSS3',
    tagline: 'Box model, selectors, flexbox, and modern centering',
    badgeText: 'CSS3',
    color: '#1572B6',
    borderColor: '#0E5080',
    textColor: '#ffffff',
    icon: Code2,
    trackCount: 7,
    lessonCount: 124,
    testCount: 673,
    firstTrackId: 'css_styling',
    firstLessonId: 'css_syntax',
    row: 0,
    col: 1,
    direction: 'ltr'
  },
  {
    id: 'level_3_animations_and_clones',
    levelNumber: 3,
    title: 'CSS Keyframes & Clones',
    shortTitle: 'Animations',
    tagline: 'Hardware-accelerated animations & UI milestones (LearnNishkaam)',
    badgeText: 'Motion',
    color: '#DC2626',
    borderColor: '#991B1B',
    textColor: '#ffffff',
    icon: Flame,
    trackCount: 14,
    lessonCount: 239,
    testCount: 1056,
    firstTrackId: 'css_mastery',
    firstLessonId: 'descendant_selector',
    row: 0,
    col: 2,
    direction: 'ltr'
  },
  {
    id: 'level_4_tailwind_branch',
    levelNumber: 4,
    title: 'Tailwind CSS Mastery',
    shortTitle: 'Tailwind',
    tagline: 'Utility classes, JIT compiler, and responsive layouts',
    badgeText: 'Tailwind',
    color: '#0891B2',
    borderColor: '#0E7490',
    textColor: '#ffffff',
    icon: Zap,
    trackCount: 2,
    lessonCount: 104,
    testCount: 1941,
    firstTrackId: 'tailwind_fundamentals',
    firstLessonId: 'choosing_utilities',
    row: 0,
    col: 3,
    direction: 'ltr'
  },
  {
    id: 'level_5_js_fundamentals_and_logic',
    levelNumber: 5,
    title: 'JavaScript Logic & Algorithms',
    shortTitle: 'JS Logic',
    tagline: 'Types, control flow, functions, and 30-day logic drills',
    badgeText: 'JS Core',
    color: '#F7DF1E',
    borderColor: '#C9B50C',
    textColor: '#1c1917',
    icon: Code2,
    trackCount: 4,
    lessonCount: 162,
    testCount: 645,
    firstTrackId: 'js_fundamentals',
    firstLessonId: 'hello_world',
    row: 0,
    col: 4,
    direction: 'ltr'
  },

  // Row 2: Right to Left (Levels 6 to 9)
  {
    id: 'level_6_dom_and_interactive_apps',
    levelNumber: 6,
    title: 'DOM & Interactive Apps',
    shortTitle: 'DOM & Events',
    tagline: 'Event delegation, state binding, calculator & stopwatch',
    badgeText: 'DOM',
    color: '#EAB308',
    borderColor: '#CA8A04',
    textColor: '#1c1917',
    icon: Code2,
    trackCount: 9,
    lessonCount: 149,
    testCount: 652,
    firstTrackId: 'practical_frontend',
    firstLessonId: 'using_css_variables',
    row: 1,
    col: 4,
    direction: 'rtl'
  },
  {
    id: 'level_7_modern_es6_functional_async',
    levelNumber: 7,
    title: 'ES6+ & Async JavaScript',
    shortTitle: 'Async JS',
    tagline: 'Functional map/filter/reduce, closures, Promises, Fetch',
    badgeText: 'Async',
    color: '#F59E0B',
    borderColor: '#D97706',
    textColor: '#1c1917',
    icon: Zap,
    trackCount: 5,
    lessonCount: 71,
    testCount: 470,
    firstTrackId: 'array_methods',
    firstLessonId: 'introduction_to_array',
    row: 1,
    col: 3,
    direction: 'rtl'
  },
  {
    id: 'level_8_typescript_and_oop',
    levelNumber: 8,
    title: 'TypeScript & Clean OOP',
    shortTitle: 'TypeScript',
    tagline: 'Static types, interfaces, generics, and class design',
    badgeText: 'TypeScript',
    color: '#3178C6',
    borderColor: '#235A96',
    textColor: '#ffffff',
    icon: Code2,
    trackCount: 3,
    lessonCount: 154,
    testCount: 279,
    firstTrackId: 'intro_typescript',
    firstLessonId: 'your_first_typescript_code',
    row: 1,
    col: 2,
    direction: 'rtl'
  },
  {
    id: 'level_9_security_and_cryptography',
    levelNumber: 9,
    title: 'Security & Web Crypto',
    shortTitle: 'Security',
    tagline: 'Bundle leaks, DOM XSS, PBKDF2 & RAM-decrypted vault',
    badgeText: 'Crypto',
    color: '#DC2626',
    borderColor: '#991B1B',
    textColor: '#ffffff',
    icon: Shield,
    trackCount: 1,
    lessonCount: 15,
    testCount: 22,
    firstTrackId: 'frontend_security',
    firstLessonId: 'bundle_secrets_and_the_client_trap',
    row: 1,
    col: 1,
    direction: 'rtl'
  },

  // Row 3: Left to Right (Levels 10 to 13)
  {
    id: 'level_10_offline_first_and_indexeddb',
    levelNumber: 10,
    title: 'IndexedDB & Service Workers',
    shortTitle: 'Offline',
    tagline: 'Offline-first, object stores, transactions, and PWA caching',
    badgeText: 'Storage',
    color: '#0891B2',
    borderColor: '#0E7490',
    textColor: '#ffffff',
    icon: Database,
    trackCount: 1,
    lessonCount: 9,
    testCount: 9,
    firstTrackId: 'offline_first',
    firstLessonId: 'opening_indexeddb_and_schema_upgrades',
    row: 2,
    col: 1,
    direction: 'ltr'
  },
  {
    id: 'level_11_rendering_and_performance',
    levelNumber: 11,
    title: 'Rendering & Core Web Vitals',
    shortTitle: 'Performance',
    tagline: 'Paint pipeline, layout thrashing, debounce, and LCP/CLS',
    badgeText: 'Perf',
    color: '#475569',
    borderColor: '#334155',
    textColor: '#ffffff',
    icon: Cpu,
    trackCount: 1,
    lessonCount: 8,
    testCount: 9,
    firstTrackId: 'rendering_performance',
    firstLessonId: 'layout_thrashing_and_forced_reflows',
    row: 2,
    col: 2,
    direction: 'ltr'
  },
  {
    id: 'level_12_svelte_modern_ui',
    levelNumber: 12,
    title: 'Svelte 5 Reactive UI',
    shortTitle: 'Svelte 5',
    tagline: 'Zero Virtual DOM, Runes ($state, $derived), and transitions',
    badgeText: 'Svelte',
    color: '#FF3E00',
    borderColor: '#CC3200',
    textColor: '#ffffff',
    icon: Zap,
    trackCount: 1,
    lessonCount: 14,
    testCount: 18,
    firstTrackId: 'svelte5_reactive_ui',
    firstLessonId: 'state_rune_reactive_variables',
    row: 2,
    col: 3,
    direction: 'ltr'
  },
  {
    id: 'level_13_tauri_native_desktop',
    levelNumber: 13,
    title: 'Tauri 2 Native Desktop',
    shortTitle: 'Tauri 2',
    tagline: 'Rust IPC with invoke(), OS capabilities & Linux Flatpak',
    badgeText: 'Desktop',
    color: '#24C8D8',
    borderColor: '#18939F',
    textColor: '#1c1917',
    icon: Cpu,
    trackCount: 2,
    lessonCount: 20,
    testCount: 61,
    firstTrackId: 'tauri2_desktop_bridge',
    firstLessonId: 'tauri_web_to_desktop_config',
    row: 2,
    col: 4,
    direction: 'ltr'
  },

  // Row 4: Right to Left (Full-Stack & Tooling — Levels 14 to 17)
  {
    id: 'level_14_devtools_and_curl',
    levelNumber: 14,
    title: 'Browser DevTools, HTTP & curl',
    shortTitle: 'DevTools & curl',
    tagline: 'Elements, Network waterfall, Sources breakpoints & curl HTTP CLI mastery',
    badgeText: 'Tooling',
    color: '#059669',
    borderColor: '#047857',
    textColor: '#ffffff',
    icon: Terminal,
    trackCount: 2,
    lessonCount: 18,
    testCount: 31,
    firstTrackId: 'browser_devtools_mastery',
    firstLessonId: 'devtools_elements_box_model',
    row: 3,
    col: 4,
    direction: 'rtl'
  },
  {
    id: 'level_15_backend_apis',
    levelNumber: 15,
    title: 'Backend HTTP & REST APIs',
    shortTitle: 'Backend APIs',
    tagline: 'Routing, CORS, config, CRUD controllers, webhooks/SSE, caching & fetch integration',
    badgeText: 'Backend',
    color: '#4F46E5',
    borderColor: '#3730A3',
    textColor: '#ffffff',
    icon: Server,
    trackCount: 1,
    lessonCount: 16,
    testCount: 32,
    firstTrackId: 'backend_rest_architecture',
    firstLessonId: 'backend_rest_routing_and_params',
    row: 3,
    col: 3,
    direction: 'rtl'
  },
  {
    id: 'level_16_sql_databases',
    levelNumber: 16,
    title: 'Relational SQL & Injection Defense',
    shortTitle: 'SQL & DB',
    tagline: 'Schemas, JOINs, B-Tree indexes, ACID transactions & parameterized queries',
    badgeText: 'SQL',
    color: '#0284C7',
    borderColor: '#0369A1',
    textColor: '#ffffff',
    icon: Database,
    trackCount: 1,
    lessonCount: 12,
    testCount: 24,
    firstTrackId: 'sql_and_injection_defense',
    firstLessonId: 'sql_companion_learn_duckdb',
    row: 3,
    col: 2,
    direction: 'rtl'
  },
  {
    id: 'level_17_fullstack_security',
    levelNumber: 17,
    title: 'Full-Stack Auth, OAuth & Security',
    shortTitle: 'Server Security',
    tagline: 'Salted hashing, AuthN, RBAC/IDOR, OAuth 2.0 PKCE, Rate Limiting & Full-Stack Capstone',
    badgeText: 'Auth & Sec',
    color: '#B91C1C',
    borderColor: '#7F1D1D',
    textColor: '#ffffff',
    icon: Shield,
    trackCount: 1,
    lessonCount: 12,
    testCount: 25,
    firstTrackId: 'fullstack_server_security',
    firstLessonId: 'sec_password_hashing_and_salts',
    row: 3,
    col: 1,
    direction: 'rtl'
  }
];

const masterCountsByLevel = new Map(
  masterCurriculum.levels.map((level) => {
    const trackCount = level.tracks.length;
    const lessonCount = level.tracks.reduce((sum, t) => sum + t.lessonCount, 0);
    const testCount = level.tracks.reduce((sum, t) => sum + t.testCount, 0);

    return [level.id, { trackCount, lessonCount, testCount }];
  })
);

export const SNAKE_LEVELS: SnakeLevelItem[] = RAW_SNAKE_LEVELS.map((item) => {
  const counts = masterCountsByLevel.get(item.id);

  if (!counts) return item;

  return {
    ...item,
    trackCount: counts.trackCount,
    lessonCount: counts.lessonCount,
    testCount: counts.testCount
  };
});

const LEVEL_COMPETENCIES = new Map<number, string[]>([
  [1, ['Semantic Markup', 'Document Architecture', 'HTML Forms', 'Accessible Landmarks', 'Media & Tables']],
  [2, ['Box Model & Cascade', 'Flexbox & CSS Grid', 'Container Queries', 'Fluid Typography', 'Logical Properties']],
  [3, ['CSS Keyframes', 'GPU Transitions', '3D Transforms', 'Micro-Interactions', 'Responsive Clones']],
  [4, ['Utility-First Styling', 'Responsive Breakpoints', 'Theme Tokens', 'Design Systems', 'Dark Mode Patterns']],
  [5, ['Variables & Control Flow', 'Functions & Scope', 'Arrays & Objects', 'Data Transformations', 'Algorithmic Logic']],
  [6, ['DOM Queries & Events', 'WCAG 2.2 Accessibility', 'Native Dialog & Popover', 'Fetch & AbortController', 'Interactive Projects']],
  [7, ['Array Pipelines', 'Closures & Prototypes', 'Functional Patterns', 'Promises & Async/Await', 'HTTP Requests']],
  [8, ['Static Type Safety', 'Generics & Narrowing', 'OOP Architecture', 'Unit Testing & TDD', 'Async Debugging']],
  [9, ['XSS & Injection Defense', 'CSP & Origin Hygiene', 'Web Crypto API', 'AES-GCM & PBKDF2', 'In-RAM Vaults']],
  [10, ['IndexedDB Schemas', 'Atomic Transactions', 'Service Workers', 'Cache Strategies', 'Offline Sync']],
  [11, ['Critical Rendering Path', 'Zero Layout Thrashing', 'Debounce & Throttle', 'Core Web Vitals', 'Frame Budgets']],
  [12, ['Svelte 5 Runes', '$state & $derived', 'Compiled Components', 'Snippets & Transitions', 'Reactive Stores']],
  [13, ['Tauri IPC & Commands', 'Desktop Capabilities', 'Git & CI Pipelines', 'Env Secret Hygiene', 'HTTP Caching']],
  [14, ['DevTools Triage', 'Network Waterfall', 'curl HTTP CLI', 'Response Diagnosis', 'Authenticated Sessions']],
  [15, ['REST Routing', 'Middleware Chains', 'Schema Validation', 'ETag Caching', 'Idempotency Keys']],
  [16, ['Relational Schemas', 'SQL JOINs', 'B-Tree Indexes', 'ACID Transactions', 'Parameterized Queries']],
  [17, ['Argon2/PBKDF2 Hashing', 'Session Rotation', 'RBAC & IDOR Defense', 'OAuth 2.0 PKCE', 'Rate Limiting']]
]);

const DEFAULT_COMPETENCIES = [
  'Practical Problem Solving',
  'Clean Code Architecture',
  'Automated Verification',
  'Accessibility & Safety',
  'Production Readiness'
];

export function getLevelCompetencies(levelNumber?: number): string[] {
  return (levelNumber ? LEVEL_COMPETENCIES.get(levelNumber) : undefined) ?? DEFAULT_COMPETENCIES;
}

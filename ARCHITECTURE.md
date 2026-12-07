# WebLove architecture

**Audience:** Contributors and maintainers
**Scope:** Frontend Svelte 5 app, client-side compilers and validator, curriculum loader, and Tauri 2 desktop shell

---

## Agenda

1. High-level system flow
2. Frontend views, helpers, and state
3. Curriculum loading and inspection
4. Code execution and validation pipeline
5. Desktop shell and dual-channel updater

---

## 1. High-level system flow

WebLove runs completely client-side. The browser and Tauri desktop builds share the same Svelte 5 frontend, while Tauri adds a frameless native window, native audio fallback, and Rust update commands.

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   App.svelte     │────▶│  StudioLayout    │────▶│ CodeMirrorEditor │
│  (View Router)   │     │ (Workspace UI)   │     │ (HTML/CSS/JS/TS) │
└────────┬─────────┘     └────────┬─────────┘     └────────┬─────────┘
         │                        │                        │
         ▼                        ▼                        ▼
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│  curriculum.ts   │     │  BrowserPreview  │     │   validator.ts   │
│ (Lazy JSON load) │     │ (Yours / Target) │     │ (Sandbox + Comp) │
└──────────────────┘     └──────────────────┘     └──────────────────┘
```

---

## 2. Frontend views, helpers, and state

`src/App.svelte` coordinates five views using Svelte 5 `$state` variables (`currentView`, `activeLevelId`, `activeTrackId`, `activeLessonId`):

| View | Component | Responsibility |
| :--- | :--- | :--- |
| `explorer` | `CurriculumExplorer.svelte` | 13-level tactile snake roadmap with per-level completion halos |
| `levels` | `LevelsDashboard.svelte` | Compact 13-level card grid |
| `tracks` | `LevelTracksView.svelte` | Tracks, lesson lists, dynamic level competencies, Mind Map trigger, and spaced-repetition Review Queue |
| `playground` | `PlaygroundView.svelte` | Multi-file HTML/CSS/JS scratchpad with starter templates and ZIP export (`src/lib/projectExport.ts`) |
| `studio` | `StudioLayout.svelte` | Lesson theory, Quick Check formative quizzes, progressive hints, multi-tab CodeMirror editor, live preview, and test panel |

Global modals and shared modules:
- `SettingsModal.svelte`: Home layout switcher, sound controls, keyboard shortcuts reference, v3 JSON progress backup/import, desktop update checks, and the **Curriculum Inspector** launcher (closes Settings and opens the lazy-loaded inspector).
- `LessonSearchModal.svelte`: Instant multi-term search across all 1,199 lessons, tracks, and levels (`Ctrl+K`).
- `MindMapModal.svelte`: Interactive zoom-isolated Markmap reference covering all 13 levels (`src/data/mindMaps.ts` and `src/data/advancedMindMaps.ts`).
- `src/lib/studioHelpers.ts`: Pure UI helpers shared across studio components (`extractDocumentTitle`, `normalizeConsoleLevel`, `clampEditorFontSize`, `filterSearchItems`, `isTextInputTarget`, `resolveStudioShortcut`).
- `src/lib/storage.ts`: Track-scoped (`${trackId}:${lessonId}`) and `QuotaExceededError`-safe `localStorage` persistence for completed lessons, assisted review queue (`markAssisted`, `clearAssisted`, `getReviewQueue`), per-lesson drafts, multi-lesson project carry-over, playground projects, and v3 JSON backup export/import.

---

## 3. Curriculum loading and inspection

`src/data/master_curriculum.json` holds the top-level manifest for all **13 levels, 57 tracks, 1,199 lessons, and 6,589 tests**. `src/lib/curriculum.ts` uses `import.meta.glob('../data/curriculum/**/*.json')` so individual track JSON files are bundled as lazy chunks and loaded only when a user opens a track.

<details>
<summary><b>Normalization, mapping, and inspection utilities</b></summary>

- `src/lib/curriculumCore.ts`: `normalizeTrackLessons` converts either array-based or object-map `lessons` into an ordered array using `chapters[].lessonIds`, and `extractSvgAssets` scans lesson bodies for SVG asset paths.
- `src/data/level_lesson_map.json` and `src/data/snake_levels.ts`: Keep track-scoped lesson IDs per level and dynamically merge live track, lesson, and test counts from `master_curriculum.json`.
- `src/lib/curriculumInspector.ts` and `src/components/dev/CurriculumDevInspector.svelte`: Built-in inspection panel (opened from Settings or `Ctrl+Shift+D`) for auditing track integrity, SVG health, hint distribution, and solution coverage.
- `tests/`: 13 domain-organized Vitest suites covering curriculum loading, all 1,199 reference solutions, anti-cheat checks, compilers, validator engine, storage, editor enhancements, studio helpers, mind maps, media rendering, sound, and release workflow checks.

</details>

---

## 4. Code execution and validation pipeline

When a user runs tests in the studio, `evaluateCode` in `src/lib/validator.ts` validates syntax, compiles TypeScript/Tailwind/Svelte 5 offline, and executes assertions in an isolated sandbox:

```
User JS/TS     ──▶ tsCompiler (virtual lib) ──▶ protectLoops ──▶ sandboxed Function / AsyncFunction
                                                                        │
User HTML/SFC  ──▶ htmlSyntax / svelteRuntime / DOMParser / domResolver ┼──▶ TestResult[]
                                                                        │
User CSS       ──▶ cssSyntax / tailwindRuntime (v4) / css.ts ───────────┘
```

`BrowserPreview.svelte` renders both the user's code and the optional **Target** visual preview inside a sandboxed `srcdoc` iframe (without `allow-same-origin`), injecting a `<base>` tag for local assets, transpiling TypeScript, compiling Tailwind CSS v4 offline, shimming isolated in-memory `localStorage`/`sessionStorage`, and forwarding console output via `postMessage`.

<details>
<summary><b>Validator and compiler modules in src/lib/validator/</b></summary>

| Module | Role |
| :--- | :--- |
| `loopProtector.ts` | Inserts iteration guards across `for`, `for await`, `while`, `do`, and brace-less single-statement loops |
| `validator/tsCompiler.ts` | Type-checks and compiles TypeScript with a bundled ES2022/DOM/Node virtual `.d.ts` lib (`strictNullChecks: true`, `esModuleInterop: true`) and exports `transpileTypeScript()` for live preview |
| `validator/svelteRuntime.ts` | Compiles Svelte 5 rune components in-browser using `svelte/compiler` for `svelte_compile` assertions |
| `validator/tailwindRuntime.ts` | Offline Tailwind CSS v4 compiler supporting utilities, `@theme` tokens, arbitrary values, and responsive/dark/pseudo/ARIA variants |
| `validator/htmlSyntax.ts` | Validates HTML5, Svelte template blocks, and CSS syntax before evaluation |
| `validator/jsSyntax.ts` | Validates JavaScript syntax and produces CodeMirror diagnostic ranges |
| `validator/sandbox.ts` | Snapshots and restores exported globals on `globalThis`/`window`, executes inline `<script>` tags, and provides isolated `exports`/`module`/`require`/`console` bindings |
| `validator/text.ts` | Strips comments and TypeScript annotations and normalizes console output |
| `validator/domResolver.ts` | Resolves DOM elements by tag, class, id, CSS selector, or sandbox-scoped XPath |
| `validator/css.ts` | Extracts and normalizes CSS rules, named colors, transforms, shadows, and computed property values |
| `validator/inpMock.ts` | Simulates `inp` / `input` values for stdin-driven JS and TS exercises |
| `validator/types.ts` | Defines `TestResult` and `EvaluationOutcome` |

</details>

---

## 5. Desktop shell and dual-channel updater

In Tauri (`src-tauri/tauri.conf.json`), `"decorations": false` disables native OS window frames so `src/components/common/WindowControls.svelte` renders custom themed window controls.

`src/lib/updater.ts` checks for desktop updates at startup when `__TAURI_INTERNALS__` is present:

1. Invokes `check_channel_update` in `src-tauri/src/lib.rs` (`build_channel_updater`) for the `stable` channel (`releases/latest/download/latest.json`).
2. If no stable update is available and beta checks are enabled, checks the `beta` channel (`releases/download/beta/latest.json`) using a `beta` `version_comparator` so `1.0.0` base builds also detect `1.0.0-beta.X` releases.
3. Prompts the user to install the beta update (showing "Wait for Stable" only when `hasStableRelease` is `true`), saving dismissed beta versions in `localStorage` (`weblove_wait_stable_for_beta`).
4. Installs updates via `install_channel_update` without clearing `localStorage` user progress.

---

## Quick reference

| Task | Command |
| :--- | :--- |
| Run all 13 Vitest domain suites | `npm test` |
| Type-check Svelte and TS | `npx svelte-check` |
| Build web bundle | `npm run build` |
| Build desktop AppImage / NSIS | `npm run desktop:build` |
| Build Linux Flatpak bundle | `npm run desktop:flatpak` |

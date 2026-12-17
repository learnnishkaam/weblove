# WebLove architecture (v0.2.1)

**Scope:** Feature-colocated Svelte 5 frontend, offline compilers/SQL/curl runtimes, curriculum loader, and Tauri 2 desktop shell

---

## Agenda

1. High-level system flow
2. Feature-colocated views and state
3. Curriculum loading, caching, and inspection
4. Code execution, SQL engine, and validation pipeline
5. Desktop shell, loopback video bridge, and Flatpak updater

---

## 1. High-level system flow

WebLove runs completely client-side with zero required backend server. The browser and Tauri desktop builds share the same Svelte 5 frontend, while Tauri adds a frameless native window, a `127.0.0.1` loopback HTTP bridge (for external preview opening and inline YouTube embeds without Error 153), and native Flatpak update commands.

```text
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   App.svelte     │────▶│  StudioLayout    │────▶│ CodeMirrorEditor │
│ (Origin-Aware    │     │ (Workspace UI)   │     │ (HTML/CSS/JS/TS/ │
│  View Router)    │     └────────┬─────────┘     │  Svelte 5 / SQL) │
└────────┬─────────┘              │               └────────┬─────────┘
         │                        ▼                        ▼
         │               ┌──────────────────┐     ┌──────────────────┐
         ▼               │  BrowserPreview  │     │   validator.ts   │
┌──────────────────┐     │ (Yours / Target/ │     │ (AST / TS / SQL/ │
│  curriculum.ts   │     │  curl Container) │     │  Svelte / curl)  │
│ (Lazy + Cached)  │     └──────────────────┘     └──────────────────┘
└──────────────────┘
```

---

## 2. Feature-colocated views and state

`src/App.svelte` coordinates five views using Svelte 5 `$state` runes (`currentView`, `studioReturnView`, `activeLevelId`, `activeTrackId`, `activeLessonId`). Entering Studio records `studioReturnView` so the Back button returns to the view the user actually came from (`Roadmap`, `Level Cards`, `Track Overview`, or `Playground`), while the clickable track breadcrumb in `StudioHeader.svelte` provides one-click access to the Track Overview at any time.

| View | Feature Component | Responsibility |
| :--- | :--- | :--- |
| `explorer` | `src/features/curriculum/CurriculumExplorer.svelte` | 17-level tactile snake roadmap with transform-invariant SVG path layout and per-level completion halos |
| `levels` | `src/features/curriculum/LevelsDashboard.svelte` | Dynamic 17-level / 64-track card grid derived from `getLevels()` |
| `tracks` | `src/features/curriculum/LevelTracksView.svelte` | Track/chapter explorer, connected multi-step project timelines, Mind Map trigger, and spaced-repetition Review Queue |
| `playground` | `src/features/playground/PlaygroundView.svelte` | Multi-mode scratchpad driven by `playgroundModes.ts` (**Web**, **Svelte 5**, and **SQL Sandbox**) with starter templates and ZIP export |
| `studio` | `src/features/studio/StudioLayout.svelte` | Lesson theory + inline video embeds, Quick Check quizzes, progressive hints, CodeMirror 6 tabs, live preview + DevTools drawer, offline `curl` container, Flow Visualizer, and test runner |

Supporting feature directories and global modals:
- `src/components/common/`: `SettingsModal.svelte` (home view mode, audio, shortcuts, v3 JSON progress backup/import, updates, Curriculum Inspector trigger), `LessonSearchModal.svelte` (`Ctrl+K` instant search across all 1,284 lessons), and `WindowControls.svelte`.
- `src/features/flow-visualizer/`: Pan/zoom step-through Flow Visualizer with 29 static diagrams (`diagrams/`) plus live `curlToFlowDiagram()` tracing.
- `src/features/mindmap/`: Searchable Markmap modal (`MindMapModal.svelte`, `mindMap.ts`) with 8 dedicated reference map modules (`data/`).
- `src/features/curl-sandbox/`: Offline HTTP/2 `curl` parser, executor, stateful container DB (`api.haydermuhib.me`), 21 playbooks, and Flow Visualizer bridge.
- `src/lib/storage.ts`: Track-scoped (`${trackId}:${lessonId}`) and `QuotaExceededError`-safe `localStorage` persistence with O(1) `Map`-indexed level progress, normalized `PlaygroundProject` modes, per-lesson drafts, multi-lesson project carry-over, and v3 JSON backup export/import.

---

## 3. Curriculum loading, caching, and inspection

`src/data/master_curriculum.json` indexes all **17 levels, 64 tracks, 1,284 lessons, and 6,791 tests**. `src/lib/curriculum.ts` uses `import.meta.glob('../data/curriculum/**/*.json')` to bundle each track as a lazy chunk and caches normalized tracks in an in-memory `trackCache` (`getCachedTrack()`) so returning from Studio to Tracks renders on frame 0 without loading flashes.

<details>
<summary><b>Normalization, mapping, and verification utilities</b></summary>

- `src/lib/curriculumCore.ts`: `normalizeTrackLessons` converts array or object-map `lessons` into an ordered array using `chapters[].lessonIds`, and `extractSvgAssets` scans lesson bodies for SVG asset paths.
- `src/data/level_lesson_map.json` and `src/features/curriculum/snake_levels.ts`: Maintain track-scoped lesson IDs per level and merge live counts from `master_curriculum.json`.
- `src/features/curriculum/curriculumInspector.ts` and `CurriculumDevInspector.svelte`: Built-in inspection modal (`Ctrl+Shift+D`) for auditing track integrity, SVG health, hints, and solution coverage.
- `tests/`: 16 domain-organized Vitest suites (109 tests) verifying curriculum loading, all 1,284 reference solutions, anti-cheat checks, AST/TS/Svelte/SQL/curl evaluators, storage, Playground templates/exports, Mind Maps, Flow diagrams, media rendering, sound, and release version synchronization.

</details>

---

## 4. Code execution, SQL engine, and validation pipeline

When a user runs tests in the studio, `evaluateCode` in `src/lib/validator.ts` dispatches across co-located language compilers and test runners inside `src/lib/validator/`:

```text
User JS/TS     ──▶ tsCompiler (virtual lib) ──▶ protectLoops ──▶ sandbox.ts (runAsyncSandboxedCode)
User HTML/SFC  ──▶ htmlSyntax (@lezer/html) / svelteRuntime / domResolver ──┐
User CSS       ──▶ htmlSyntax (@lezer/css)  / tailwindRuntime / cssPropTest ┼──▶ TestResult[]
User curl      ──▶ curlExecTest ──▶ curl-sandbox (offline HTTP/2 container) │
User SQL       ──▶ sqlExecTest  ──▶ validator/sql/ (SELECT/EXPLAIN/DML) ────┘
```

`BrowserPreview.svelte` renders **Yours**, **Target**, and **Offline Container** previews inside a sandboxed `srcdoc` iframe (without `allow-same-origin`), hashing `lessonKey`, `sqlSeed`, and `sqlParams` alongside source code to prevent stale cache hits, transpiling TypeScript, compiling Tailwind CSS v4 and Svelte 5 offline, rendering SQL result tables with `affectedRows` and `EXPLAIN` plans, and forwarding console/DOM/network/storage telemetry to `DevToolsDrawer.svelte`.

<details>
<summary><b>Co-located validator modules in src/lib/validator/</b></summary>

| Module | Role |
| :--- | :--- |
| `validator.ts` | Orchestrates syntax gating, DOM setup, and assertion dispatch (< 1,000 lines) |
| `validator/sql/` | Decomposed offline SQL engine: `types.ts`, canonical `lexSql()` `scanner.ts`, `evaluator.ts`, `selectExecutor.ts` (`JOIN`/`GROUP BY`/`EXPLAIN`), `dmlExecutor.ts` (`INSERT ... RETURNING`, `UPDATE`, `DELETE`), re-exported via `sqlEngine.ts` |
| `validator/tsCompiler.ts` | Offline TypeScript type-checker and transpiler with bundled ES2022/DOM/Node virtual `.d.ts` lib (`strictNullChecks: true`) |
| `validator/svelteRuntime.ts` | Compiles Svelte 5 rune components in-browser using `svelte/compiler` |
| `validator/tailwindRuntime.ts` | Offline Tailwind CSS v4 compiler supporting utilities, `@theme` tokens, arbitrary values, and responsive/pseudo/ARIA variants |
| `validator/htmlSyntax.ts` & `jsSyntax.ts` | Real `@lezer/html`, `@lezer/css`, and JS AST diagnostics with exact line/column locations |
| `validator/sandbox.ts` & `loopProtector.ts` | Isolated global snapshots, inline script runner, `runAsyncSandboxedCode`, and runaway-loop guards |
| `validator/cssPropTest.ts`, `svelteCompileTest.ts`, `curlExecTest.ts`, `sqlExecTest.ts` | Dedicated assertion evaluators keeping `validator.ts` modular |
| `validator/domResolver.ts`, `css.ts`, `text.ts`, `inpMock.ts`, `types.ts` | DOM/XPath resolution, CSS normalization, comment/type stripping, stdin mocking, and result contracts |

</details>

---

## 5. Desktop shell, loopback video bridge, and Flatpak updater

In Tauri (`src-tauri/tauri.conf.json`), `"decorations": false` disables OS window frames so `WindowControls.svelte` renders custom themed controls.

`src-tauri/src/lib.rs` provides three native capabilities with zero extra crate bloat:
1. **Shared `127.0.0.1` loopback HTTP bridge (`ensure_local_bridge_server`):** Serves `/` for opening live previews in the external browser (`open_preview_in_browser`) and `/yt/<video_id>` (strictly validated 6-20 chars `[A-Za-z0-9_-]`) with `Referrer-Policy: strict-origin-when-cross-origin` so YouTube lesson videos play inline inside WebKitGTK without Error 153 (`get_embed_bridge_origin`).
2. **External URL opening (`open_external_url`):** Routes external `https://` links (GitHub, Buy Me a Coffee, Learn DuckDB, YouTube button) cleanly to the host browser on Linux/Flatpak.
3. **Stable-only Flatpak updater (`install_flatpak_update`):** `src/lib/updater.ts` queries `releases/latest`, ignores drafts/prereleases, streams live `update-progress` events (download, install, restart) while preserving user progress, and shows an indicator dot in Settings until installed.

---

## Quick reference

| Task | Command |
| :--- | :--- |
| Run `oxlint` (117 rules) | `npm run lint` |
| Type-check Svelte and TS | `npx svelte-check --threshold warning` |
| Run all 16 Vitest suites (109 tests) | `npm test` |
| Build web bundle (`dist/`) | `npm run build` |
| Build web + Tauri release + Linux Flatpak (`4.5 MB`) | `npm run flatpak:build` |
| Test local Flatpak in isolated sandbox | `npm run flatpak:test` |

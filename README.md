<div align="center">
  <img src="public/logo.svg" alt="WebLove Logo" width="96" height="96" />

  <h1>WebLove</h1>

  <p>
    Offline-first learning studio for modern full-stack web and native desktop engineering.<br />
    Runs in the browser and as a native Tauri 2 desktop app (4.5 MB Linux Flatpak) with CodeMirror 6, sandboxed live preview, DevTools drawer, offline <code>curl</code> HTTP container, offline SQL read/write engine, 29 pan/zoom Flow Diagrams, 8 searchable Mind Maps, and a 17-level curriculum.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Version-0.2.1-0F172A?style=flat-square" alt="Version 0.2.1" />
    <img src="https://img.shields.io/badge/Svelte-5-FF3E00?style=flat-square&logo=svelte&logoColor=white" alt="Svelte 5" />
    <img src="https://img.shields.io/badge/Tauri-2-24C8D8?style=flat-square&logo=tauri&logoColor=white" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 5" />
    <img src="https://img.shields.io/badge/Lessons-1%2C284-10B981?style=flat-square" alt="1,284 Lessons" />
    <img src="https://img.shields.io/badge/Tests-6%2C791-0284C7?style=flat-square" alt="6,791 Tests" />
    <img src="https://img.shields.io/badge/License-GPLv3-blue?style=flat-square" alt="License: GPLv3" />
  </p>

  <p>
    <a href="https://github.com/learnnishkaam/weblove/issues/new?template=bug_report.yml&labels=bug">
      <img src="https://img.shields.io/badge/Report%20Bug-EF4444?style=flat-square&logo=github&logoColor=white" alt="Report Bug" />
    </a>
    <a href="https://github.com/learnnishkaam/weblove/issues/new?template=feature_request.yml&labels=enhancement">
      <img src="https://img.shields.io/badge/Request%20Feature-8B5CF6?style=flat-square&logo=github&logoColor=white" alt="Request Feature" />
    </a>
    <a href="https://github.com/learnnishkaam/weblove/issues/new?template=lesson_request.yml&labels=curriculum">
      <img src="https://img.shields.io/badge/Request%20Lesson-10B981?style=flat-square&logo=github&logoColor=white" alt="Request Lesson" />
    </a>
    <a href="https://github.com/learnnishkaam/weblove/issues">
      <img src="https://img.shields.io/github/issues/learnnishkaam/weblove?style=flat-square&color=F59E0B" alt="Open Issues" />
    </a>
    <a href="https://buymeacoffee.com/haydermuhib">
      <img src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?style=flat-square&logo=buy-me-a-coffee&logoColor=1c1917" alt="Buy Me a Coffee" />
    </a>
  </p>
</div>

---

## Overview

WebLove pairs short interactive lessons with an offline engineering workspace. You write HTML, CSS, JavaScript, TypeScript, Svelte 5, `curl`, and SQL in one studio, inspect live previews and query plans, trace HTTP requests across an offline container, and run automated assertions with zero backend server.

| Component | Purpose |
| :--- | :--- |
| Curriculum | 17 levels, 64 tracks, 1,284 interactive lessons, 6,791 automated tests, and 518 Quick Check quizzes covering HTML5 & SEO, CSS Grid & Animations, Tailwind CSS v4, JavaScript, WCAG 2.2 Accessibility & Browser APIs, TypeScript, OOP & TDD, Client Security/JWT/TLS, IndexedDB & Service Workers, Performance, Svelte 5, Tauri 2 & Release Tooling, Browser DevTools, `curl` HTTP CLI, Backend REST Architecture & Fetch Integration, Relational SQL Read/Write CRUD & Injection Defense, and Full-Stack Auth/OAuth2/RBAC/Rate-Limiting + 4-Step Full-Stack Capstone |
| Editor | CodeMirror 6 tabs for HTML, CSS, JS, TS, Svelte 5, and SQL with IntelliSense completions, live AST/TypeScript/Svelte/SQL diagnostics, auto-closing tags, selection wrapping, inline CSS color swatches, and code formatting |
| Live preview, DevTools & `curl` lab | Sandboxed `iframe` with **Yours / Target / Offline Container** views, a 4-tab **DevTools Drawer** (`Console`, `Elements`, `Network` with Copy as `curl`, `Storage`), 21 interactive `curl` playbooks, 29 pan/zoom **Flow Diagrams** with live `curl` wire tracing, offline Tailwind CSS v4 runtime, offline Svelte 5 preview, and offline SQL result table / `EXPLAIN` plan viewer |
| Test runner & compilers | Client-side evaluator in `src/lib/validator.ts` + co-located modules under `src/lib/validator/` (`sql/`, `tsCompiler`, `svelteRuntime`, `tailwindRuntime`, `curlExecTest`, `sqlExecTest`, `cssPropTest`, `svelteCompileTest`) with infinite-loop protection |
| Learning tools | Progressive hints on every lesson, Quick Check quizzes, spaced-repetition **Review Queue**, 8 searchable reference **Mind Maps** covering all 17 levels, quick lesson search (`Ctrl+K`), and a multi-mode **Playground** (**Web**, **Svelte 5**, and **SQL Sandbox**) with starter templates and ZIP export |
| Companion SQL app | Level 16 and the SQL Playground link directly to [Learn DuckDB](https://learnnishkaam.github.io/learn-duckdb/) (with an inline tour video) for deep DuckDB-Wasm SQL practice, dialect-filtered cheat sheets, query visualization, and local CSV/Parquet uploads |
| Storage | Track-scoped `localStorage` persistence for completed lessons, drafts, multi-lesson projects, and playground scratchpads, with v3 JSON backup export/import |
| Desktop shell | Frameless Tauri 2 window with custom `WindowControls`, loopback HTTP embed bridge for inline lesson videos, Linux Flatpak (`com.weblove.studio`, 4.5 MB), and in-app stable updates |

---

## Tech stack

| Layer | Technology |
| :--- | :--- |
| UI framework | [Svelte 5](https://svelte.dev/) (Runes reactivity + bundled `svelte/compiler`) |
| Build tool | [Vite 5](https://vitejs.dev/) |
| Code editor | [CodeMirror 6](https://codemirror.net/) + `@lezer/html` & `@lezer/css` AST parsers |
| Styling | [Tailwind CSS](https://tailwindcss.com/) (plus offline Tailwind v4 runtime for lessons) and [Lucide Svelte](https://lucide.dev/) |
| Language & lint checks | [TypeScript 5](https://www.typescriptlang.org/) (bundled virtual-lib compiler for TS lessons), `svelte-check`, and `oxlint` |
| Testing | [Vitest](https://vitest.dev/), `jsdom`, and `playwright-core` (Chromium audit) |
| Desktop runtime | [Tauri 2](https://v2.tauri.app/) (Rust) |

---

## Getting started

### Web app

Open WebLove directly in any modern browser on Linux, macOS, Windows, or mobile:

- **Live Web App:** [learnnishkaam.github.io/weblove](https://learnnishkaam.github.io/weblove/)

### Linux desktop (Flatpak)

Install the latest Linux Flatpak (`com.weblove.studio`) from your terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/learnnishkaam/weblove/main/install.sh | bash
```

The installer runs entirely in the CLI with no GUI password popups. By default, it prompts you to pick either a current-user install (`--user`, no root password required) or a system-wide install (`--system`, authenticates in the terminal via `sudo`). You can also pass flags directly:

```bash
# Non-interactive current-user install (no sudo)
curl -fsSL https://raw.githubusercontent.com/learnnishkaam/weblove/main/install.sh | bash -s -- --user --yes

# System-wide install (CLI sudo)
curl -fsSL https://raw.githubusercontent.com/learnnishkaam/weblove/main/install.sh | bash -s -- --system --yes
```

To install manually from the [Releases](https://github.com/learnnishkaam/weblove/releases/latest) page, download `WebLove-x86_64.flatpak` and run:

```bash
# User-level install (recommended, no sudo)
flatpak install --user WebLove-x86_64.flatpak

# System-level install
sudo flatpak install --system WebLove-x86_64.flatpak
```

### Prerequisites

- Node.js 20 or newer (Node 22 recommended)
- npm 9 or newer
- Rust toolchain (`rustup`) and platform system libraries if building the Tauri desktop app

<details>
<summary><b>Install and run locally</b></summary>

```bash
# Install dependencies
npm install

# Start the Vite dev server (http://localhost:5173)
npm run dev

# Start the Tauri desktop app in development mode
npm run desktop:dev
```

</details>

<details>
<summary><b>Tests, linting, type-checking, and builds</b></summary>

```bash
# Run oxlint across all source and test files
npm run lint

# Run Svelte and TypeScript diagnostics
npx svelte-check --threshold warning

# Run all 16 Vitest domain suites (including all 1,284 reference solutions and anti-cheat checks)
npm test

# Build the web app into dist/
npm run build

# Build the web bundle, Tauri release binary, and Linux Flatpak bundle (GNOME 51)
npm run flatpak:build

# Test the local Flatpak bundle in an isolated temporary sandbox (no files installed to your system)
npm run flatpak:test
```

</details>

---

## Keyboard shortcuts

| Shortcut | Scope | Action |
| :--- | :--- | :--- |
| `Ctrl + Enter` / `Cmd + Enter` | Studio / Editor | Run tests against your code |
| `Shift + Enter` | Studio / Editor | Refresh the live preview sandbox |
| `Ctrl + K` / `Cmd + K` | Global | Open quick lesson search |
| `Alt + H` | Studio / Editor | Toggle progressive lesson hints |
| `Alt + W` | Editor | Wrap selection (HTML tag or JS `console.log` / `try-catch`) |
| `Alt + /` | Editor | Toggle line comment |
| `Alt + Right` | Studio / Editor | Go to the next lesson in the track |
| `Alt + Left` | Studio / Editor | Go to the previous lesson in the track |
| `Ctrl + Shift + D` | Global | Toggle Curriculum Inspector (also in Settings) |
| `Ctrl + Shift + U` | Desktop | Check for app updates |
| `Esc` | Global | Close the active modal |
| `?` or `Shift + /` | Global | Open Settings and keyboard shortcuts (ignored inside editors and inputs) |

---

## Documentation

| Document | Contents |
| :--- | :--- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Feature-colocated layout, state flow, validation/SQL/curl pipelines, and Tauri desktop shell |
| [docs/CURRICULUM_STRUCTURE.md](docs/CURRICULUM_STRUCTURE.md) | 17-level track layout, JSON lesson schema, and test assertion formats |

---

## Project layout

```text
├── src/
│   ├── components/
│   │   └── common/            # SettingsModal, LessonSearchModal, WindowControls
│   ├── features/
│   │   ├── curl-sandbox/      # Offline HTTP/2 container, curl parser/executor, 21 playbooks, flow tracer
│   │   ├── curriculum/        # 17-level snake roadmap, Level Cards, Track Explorer, Dev Inspector
│   │   ├── flow-visualizer/   # Pan/zoom step-through Flow Visualizer and 29 diagram modules
│   │   ├── mindmap/           # Searchable Markmap modal and 8 reference mind map modules
│   │   ├── playground/        # Web, Svelte 5, and SQL Playground modes, templates, and ZIP export
│   │   └── studio/            # Studio workspace, CodeMirror 6 editor, BrowserPreview, DevTools drawer
│   ├── data/
│   │   ├── curriculum/        # 17 level folders containing 64 JSON tracks (1,284 lessons)
│   │   ├── level_lesson_map.json
│   │   └── master_curriculum.json
│   ├── lib/
│   │   ├── validator/         # sql/ engine, tsCompiler, svelteRuntime, tailwindRuntime, AST/test runners
│   │   ├── curriculum.ts      # Lazy track loader, cache, and project/level lookup helpers
│   │   ├── curriculumCore.ts  # Lesson normalization and SVG asset extraction
│   │   ├── formatter.ts       # Offline HTML/CSS/JS formatter
│   │   ├── loopProtector.ts   # Runaway-loop protection for student JS/TS execution
│   │   ├── sound.ts           # Tactile Web Audio feedback
│   │   ├── storage.ts         # Track-scoped progress, review queue, drafts, and v3 backups
│   │   ├── updater.ts         # Tauri stable Flatpak updater and loopback embed bridge client
│   │   └── validator.ts       # Client-side code evaluator orchestrator
│   ├── App.svelte             # Top-level view router, history-aware navigation, and global header
│   └── app.css                # Global styles, tactile theme, and GPU-composited transitions
├── src-tauri/                 # Tauri 2 Rust backend, loopback bridge, updater, and config
├── flatpak/                   # Linux Flatpak manifest, metainfo, and build/test scripts
├── tests/                     # 16 domain-organized Vitest suites (109 tests)
└── package.json
```

---

## License

This project is licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE) for the full text.

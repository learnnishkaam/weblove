<div align="center">
  <img src="public/logo.svg" alt="WebLove Logo" width="96" height="96" />

  <h1>WebLove</h1>

  <p>
    Offline-first learning platform for modern web and desktop engineering.<br />
    Runs in the browser and as a native Tauri 2 desktop app with an embedded CodeMirror 6 editor, sandboxed live preview, DevTools drawer, offline `curl` lab, pan/zoom Flow Visualizer, and a 17-level full-stack curriculum.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Svelte-5-FF3E00?style=flat-square&logo=svelte&logoColor=white" alt="Svelte 5" />
    <img src="https://img.shields.io/badge/Tauri-2-24C8D8?style=flat-square&logo=tauri&logoColor=white" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 5" />
    <img src="https://img.shields.io/badge/Lessons-1%2C260-10B981?style=flat-square" alt="1,260 Lessons" />
    <img src="https://img.shields.io/badge/Tests-6%2C719-0284C7?style=flat-square" alt="6,719 Tests" />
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

WebLove pairs short interactive lessons with an offline studio. You write HTML, CSS, JavaScript, TypeScript, and Svelte 5 in one workspace, compare your output against a target preview in a sandboxed iframe, and run automated assertions with zero backend server.

| Component | Purpose |
| :--- | :--- |
| Curriculum | 17 levels, 64 tracks, 1,260 interactive lessons, 6,719 automated tests, and 494+ formative Quick Check quizzes covering HTML5 & SEO, CSS Grid & Modern CSS, Tailwind CSS v4, JavaScript, WCAG 2.2 Accessibility & HTML5 Browser APIs, TypeScript, OOP, Testing/TDD, Frontend Security, JWT & HTTPS/TLS, IndexedDB & Service Workers, Performance, Svelte 5, Tauri 2, Complete Browser DevTools, `curl` HTTP CLI, Backend REST Architecture, Relational SQL & Injection Defense, and Full-Stack Auth, OAuth 2.0 PKCE, RBAC & Rate Limiting |
| Editor | CodeMirror 6 tabs for HTML, CSS, JS, and TS with IntelliSense completions, live TypeScript/JS diagnostics, auto-closing tags, selection wrapping, inline CSS color swatches, and code formatting |
| Live preview, DevTools & `curl` lab | Sandboxed `iframe` with **Yours / Target / Flow / curl** modes, a 4-tab Studio **DevTools Drawer** (`Console`, `Elements` Box Model, `Network` with Copy as `curl`, `Storage`), pan/zoom step-through **Flow Visualizer** with live `curl` request tracing, offline Tailwind CSS v4 runtime, and TypeScript transpilation |
| Test runner & compilers | Client-side evaluator in `src/lib/validator.ts` with DOM, computed CSS, XPath, console, and interaction checks, plus real in-browser TypeScript (`strictNullChecks`) and Svelte 5 (`svelte/compiler`) compilation and infinite-loop protection |
| Learning tools | Progressive hints on every lesson, interactive Quick Check quizzes, a spaced-repetition **Review Queue** for assisted lessons, interactive **Mind Maps** for all 13 levels, quick lesson search (`Ctrl+K`), and a multi-file **Playground** with starter templates and ZIP export |
| Storage | Track-scoped `localStorage` persistence for completed lessons, drafts, multi-lesson projects, and playground saves, with v3 JSON backup export/import |
| Desktop shell | Frameless Tauri 2 window with custom `WindowControls`, Linux Flatpak (`com.weblove.studio`), and in-app updates |

---

## Tech stack

| Layer | Technology |
| :--- | :--- |
| UI framework | [Svelte 5](https://svelte.dev/) (Runes reactivity + bundled `svelte/compiler`) |
| Build tool | [Vite 5](https://vitejs.dev/) |
| Code editor | [CodeMirror 6](https://codemirror.net/) |
| Styling | [Tailwind CSS](https://tailwindcss.com/) (plus offline Tailwind v4 runtime for lessons) and [Lucide Svelte](https://lucide.dev/) |
| Language & type checks | [TypeScript 5](https://www.typescriptlang.org/) (bundled virtual-lib compiler for TS lessons) and `svelte-check` |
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
<summary><b>Tests, type-checking, and builds</b></summary>

```bash
# Run all 13 Vitest domain suites (including all 1,199 reference solutions)
npm test

# Run Svelte and TypeScript diagnostics
npx svelte-check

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
| [ARCHITECTURE.md](ARCHITECTURE.md) | Application views, state flow, validation pipeline, and Tauri updater design |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Setup, code quality checks, and pull request workflow |
| [docs/CURRICULUM_STRUCTURE.md](docs/CURRICULUM_STRUCTURE.md) | Track layout, JSON lesson schema, and test assertion formats |

---

## Project layout

```text
├── src/
│   ├── components/
│   │   ├── common/          # Settings, Search, Mind Map modals, and WindowControls
│   │   ├── dev/             # CurriculumDevInspector (SVG, hints, and solution coverage)
│   │   ├── editor/          # CodeMirror 6 wrapper, diagnostics, and keymaps
│   │   ├── explorer/        # 13-level snake roadmap view
│   │   ├── levels/          # Level dashboards, track lists, and Review Queue
│   │   ├── playground/      # Multi-file scratchpad with templates and ZIP export
│   │   └── studio/          # Studio layout, Yours/Target preview, Quick Check, and test panel
│   ├── data/
│   │   ├── curriculum/      # 13 level folders containing 57 JSON tracks (1,199 lessons)
│   │   ├── advancedMindMaps.ts
│   │   ├── level_lesson_map.json
│   │   ├── master_curriculum.json
│   │   ├── mindMaps.ts
│   │   └── snake_levels.ts
│   ├── lib/
│   │   ├── validator/       # CSS, DOM, sandbox, TS compiler, Svelte 5 compiler, Tailwind v4 runtime
│   │   ├── curriculum.ts    # Lazy track loader and project/level lookup helpers
│   │   ├── curriculumInspector.ts # Curriculum profiler and SVG/solution health checks
│   │   ├── loopProtector.ts # Runaway-loop protection for student JS/TS execution
│   │   ├── projectExport.ts # Playground starter templates and ZIP archive builder
│   │   ├── storage.ts       # Track-scoped progress, review queue, drafts, and v3 backups
│   │   ├── studioHelpers.ts # Pure UI helpers for preview titles, console, search, and shortcuts
│   │   ├── updater.ts       # Tauri stable and beta update client
│   │   └── validator.ts     # Client-side code evaluator
│   ├── App.svelte           # Top-level view coordinator and navbar
│   └── app.css              # Global styles and themed scrollbars
├── src-tauri/               # Tauri 2 Rust backend, config, and desktop icons
├── flatpak/                 # Linux Flatpak manifest and desktop metadata
├── tests/                   # 13 domain-organized Vitest suites
└── package.json
```

---

## License

This project is licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE) for the full text.

# Curriculum structure (v0.2.1)

This guide documents how WebLove organizes its **17 levels, 64 tracks, 1,284 lessons, and 6,791 automated tests**, and how the client-side validator evaluates each test type.

---

## Directory layout

Tracks live under `src/data/curriculum/` grouped by level folder, and `src/data/master_curriculum.json` indexes all levels and track metadata.

```text
src/data/curriculum/
├── level_01_html/
├── level_02_css/
├── level_03_animations_clones/
├── level_04_tailwind/
├── level_05_javascript/
├── level_06_dom_interactive/
├── level_07_es6_async/
├── level_08_typescript_oop/
├── level_09_security_crypto/
├── level_10_offline_indexeddb/
├── level_11_performance_rendering/
├── level_12_svelte_reactive/
├── level_13_tauri_desktop/
├── level_14_devtools_http_curl/
├── level_15_backend_apis/
├── level_16_sql_databases/
└── level_17_fullstack_security/
```

<details>
<summary><b>Track JSON structure</b></summary>

Each track file exports metadata, chapter groupings, and a `lessons` collection (either an array or an ID-keyed map normalized by `normalizeTrackLessons` in `src/lib/curriculumCore.ts`):

- `id`: Unique track identifier (for example, `html_fundamentals`)
- `title`: Display name shown in the track list
- `description`: Short summary of the track
- `chapters`: Array of `{ index, title, lessonCount, lessonIds }`
- `lessons`: Lesson definitions keyed by lesson ID or ordered as an array

</details>

---

## Lesson schema

Every lesson in `src/lib/curriculum.ts` uses the `Lesson` interface:

```json
{
  "id": "basic_structure_of_an_html",
  "sectionId": "html_fundamentals",
  "chapterIndex": 1,
  "chapterTitle": "Chapter 1",
  "title": "Basic Structure of an HTML Document",
  "diagramId": "css_cascade_and_box_model",
  "body": "<p>HTML defines the structure and content of web pages.</p>",
  "task": "<p>Replace <code>REPLACE THIS TEXT</code> inside <code>&lt;body&gt;</code>.</p>",
  "hints": [
    "<p>Type plain text directly between <code>&lt;body&gt;</code> and <code>&lt;/body&gt;</code>.</p>"
  ],
  "starterCodes": {
    "html": "<!DOCTYPE html>\n<html>\n  <body>\n    REPLACE THIS TEXT\n  </body>\n</html>"
  },
  "solutionCodes": {
    "html": "<!DOCTYPE html>\n<html>\n  <body>\n    To Infinity And Beyond!\n  </body>\n</html>"
  },
  "tests": [
    {
      "description": "Body contains non-empty text",
      "expected": { "type": "string", "value": "", "inverse": true },
      "properties": { "byValue": "body", "by": "tag", "type": "text" }
    }
  ],
  "questions": []
}
```

Use `solutionCodes` (not `solution`) for reference solutions so `tests/curriculum-verification.test.ts` can verify every exercise automatically.

---

## Test assertion format

The evaluator in `src/lib/validator.ts` (and its co-located modules under `src/lib/validator/`) runs each entry in `tests` offline against the learner's submission:

| Target | Key `properties` fields | What it checks |
| :--- | :--- | :--- |
| HTML / DOM | `by`, `byValue`, `type`, `attribute`, `attr`, `selector` | Element existence, text content, attributes, or CSS/XPath matches |
| CSS | `selector`, `property`, `type`, `width`, `height` | Computed or declared CSS property values and media/pseudo checks (`cssPropTest.ts`) |
| JavaScript / TS | `type`, `code`, `regex`, `flags`, `operator`, `action`, `actionValue` | Return values, console logs, TypeScript type-checking (`strictNullChecks`), or simulated `inp` input |
| Svelte 5 | `type: "svelte_compile"`, `source`, `sourcePattern`, `compiledPattern` | Offline `svelte/compiler` runes compilation and output verification (`svelteCompileTest.ts`) |
| `curl` / HTTP | `type: "curl_exec"`, `commandCode`, `expectedStatus`, `expectedMethod`, `expectedPath`, `requestHeaderKey`, `stdoutIncludes` | Live execution against the offline HTTP/2 container (`curlExecTest.ts`) |
| SQL | `type: "sql_exec"`, `sqlSeed`, `sqlParams`, `expectedStatementType`, `expectedAffectedRows`, `expectedColumns`, `expectedRows`, `expectedPlanContains`, `forbidSelectStar`, `requireParam` | Real offline `SELECT`, `JOIN`, `GROUP BY`, `EXPLAIN`, `INSERT ... RETURNING`, `UPDATE`, and `DELETE` execution (`sqlExecTest.ts` + `validator/sql/`) |

<details>
<summary><b>Example test objects from LessonTest</b></summary>

```json
{
  "description": "Contains an h1 heading",
  "expected": { "type": "boolean", "value": true },
  "properties": { "by": "tag", "byValue": "h1", "type": "exists" }
}
```

```json
{
  "description": "Inserts a task with bound parameters and returns the created row",
  "expected": { "type": "boolean", "value": true },
  "properties": {
    "type": "sql_exec",
    "requireParam": true,
    "expectedStatementType": "INSERT",
    "expectedAffectedRows": 1,
    "sqlSeed": { "tables": { "tasks": [{ "id": 1, "title": "Init", "done": 0 }] } },
    "sqlParams": ["Ship API", 0],
    "expectedColumns": ["id", "title", "done"],
    "expectedRows": [{ "id": 2, "title": "Ship API", "done": 0 }]
  }
}
```

</details>

---

## Verification checklist

Run these commands after editing any track or lesson JSON:

```bash
npm run lint
npx svelte-check --threshold warning
npm test
npm run flatpak:build
```

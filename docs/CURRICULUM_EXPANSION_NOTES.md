# Curriculum expansion notes

Complete status of WebLove's full-stack curriculum expansion across HTML, CSS, JavaScript, Web Security, Browser DevTools, `curl`, Backend REST Architecture, Relational SQL, and Server Security.

---

## Complete coverage achieved (Phases 1, 2 & 3 shipped)

| Pillar | Coverage | Where it lives |
| :--- | :--- | :--- |
| **HTML** | **10 / 10 (100%)** | `level_01_html` (`01_fundamentals` through `05_seo_and_metadata`) + `level_06_dom_interactive/11_html5_browser_apis` (`Canvas`, `Drag & Drop`, `Geolocation`, plus `IndexedDB`, `Service Workers`, `Web Crypto`, `AbortController`, `URLSearchParams`) |
| **CSS** | **12 / 12 (100%)** | `level_02_css`, `level_03_animations_clones`, `level_04_tailwind` |
| **JavaScript & DOM** | **12 / 12 (100%)** | `level_05_javascript`, `level_06_dom_interactive`, `level_07_es6_async` |
| **Web Security (Full-Stack)** | **12 / 12 (100%)** | `level_09_security_crypto` (XSS, DOMPurify/Input Validation, CSP, SRI, CORS, CSRF, PBKDF2/AES-GCM, JWT, HTTPS/TLS 1.3/HSTS) + `level_16_sql_databases` (**SQL Injection Prevention**) + `level_17_fullstack_security` (**Password Hashing**, **Authentication**, **Authorization/RBAC/IDOR**, **JWT Refresh Rotation**, **OAuth 2.0 + PKCE**, **Rate Limiting**) |
| **Browser DevTools & `curl`** | **Complete** | `level_14_devtools_http_curl` (`01_browser_devtools_mastery`, `02_curl_http_cli_mastery`) + Studio 4-tab **DevTools Drawer** (`Console`, `Elements`, `Network` with Copy as `curl`, `Storage`) + interactive offline **`curl` Lab** with live **"Trace in Flow"** |
| **Backend REST & Relational SQL** | **Complete** | `level_15_backend_apis` (Routing, Middleware, Validation `422`, Error Boundaries, Pagination, `ETag`/`304`, `Idempotency-Key`) + `level_16_sql_databases` (Keys, `SELECT`, `JOIN`/`GROUP BY`, Composite Indexes, ACID Transactions, Parameterized Queries) |
| **Interactive Flow Visualizer** | **15 Diagrams + Live `curl` Traces** | `src/components/visualizer/` + `src/data/diagrams/` (pan/zoom canvas, step pills, Play/Pause, fullscreen, animated request packets) |

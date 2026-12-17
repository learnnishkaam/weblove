import type { MindMapConfig } from '../mindMap';

export const DEVTOOLS_CURL_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'devtools_curl',
  rootTitle: 'Browser DevTools, HTTP & curl Complete Reference',
  title: 'Browser DevTools & Complete curl Flags/Options Mind Map',
  buttonLabel: 'DevTools & curl Map',
  shortLabel: 'Tools Map',
  tooltip: 'Complete Browser DevTools panels, Console utilities, and exhaustive curl flags/options reference',
  detailSectionLabel: 'Flags, Options & Shortcuts',
  theme: {
    accent: '#059669',
    accentBorder: '#047857',
    codeBg: '#ECFDF5',
    codeText: '#064E3B',
    codeBorder: '#6EE7B7',
    palette: ['#0284C7', '#059669', '#0F766E', '#D97706', '#7C3AED', '#DC2626']
  },
  categories: [
    {
      id: 'devtools_dom_console',
      title: 'DevTools: Elements, Console & Sources',
      color: '#0284C7',
      description: 'DOM inspection, Box Model, Console power helpers, and live Sources debugger breakpoints.',
      items: [
        {
          key: 'Elements & Computed',
          label: 'DOM, Box Model & Force States',
          summary: 'Inspect live DOM attributes, box-sizing layers, winning specificity rules, and interactive pseudo-states.',
          details: [
            { name: 'Computed Tab', values: 'final resolved CSS', note: 'Reveals which selector/file won the cascade when a rule is crossed out' },
            { name: ':hov / .cls', values: 'force :hover, :focus-visible, :active', note: 'Locks interactive states so you can inspect hover menus and focus rings' },
            { name: 'DOM Breakpoints', values: 'Subtree / Attribute / Removal', note: 'Pauses JS on the exact line mutating an unexpected DOM node' }
          ],
          example: 'getComputedStyle($0).boxSizing // Inspect currently selected node'
        },
        {
          key: 'Console Power API',
          label: '$0, $_, $$, table, group, time, trace',
          summary: 'Structured logging and DevTools command-line utilities speed up state inspection.',
          details: [
            { name: '$0 / $_ / $(sel) / $$(sel)', values: 'DevTools shortcuts', note: '$0 = selected Elements node; $_ = last expression result; $$() = Array from querySelectorAll' },
            { name: 'console.table(arr) / console.dir(el)', values: 'structured views', note: 'Renders arrays of objects as sortable tables; dir shows DOM JS properties' },
            { name: 'console.time(id) / timeEnd(id) / trace()', values: 'timing & stack', note: 'Measures execution duration and prints full call stack without throwing' },
            { name: 'copy(obj) / monitorEvents(el, "click")', values: 'clipboard & events', note: 'Copies JSON to OS clipboard; logs live DOM events on a node' }
          ],
          example: 'console.table(users, ["id", "name", "role"]);\ncopy(JSON.stringify(state, null, 2));'
        },
        {
          key: 'Sources Debugger',
          label: 'Breakpoints, Conditional, Logpoints & Call Stack',
          summary: 'Pause runtime execution at the exact bug instead of guessing with scattered console.log calls.',
          details: [
            { name: 'Conditional Breakpoint', values: 'e.g. res.status >= 400', note: 'Pauses ONLY when the condition evaluates to true (essential inside loops)' },
            { name: 'Logpoint', values: 'non-pausing log', note: 'Logs expressions to Console without editing source code or pausing UI' },
            { name: 'Call Stack & Scope Pane', values: 'Step Over / Into / Out', note: 'Inspect Local, Closure, and Global variables at any frame on the stack' }
          ],
          example: '// Right-click line gutter -> Add conditional breakpoint:\n// item.id === 42 && !item.done'
        }
      ]
    },
    {
      id: 'devtools_network_perf',
      title: 'DevTools: Network, Application & Performance',
      color: '#0F766E',
      description: 'HTTP waterfalls, Copy as cURL, throttling, client storage, flame charts, and heap snapshots.',
      items: [
        {
          key: 'Network Waterfall & Copy as cURL',
          label: 'Timing Bars, Caching & Throttling',
          summary: 'Diagnose slow backends vs large payloads, inspect headers, and reproduce calls in curl.',
          details: [
            { name: 'Waterfall Phases', values: 'Queue -> DNS -> TCP/TLS -> Waiting (TTFB) -> Download', note: 'Long green TTFB = slow server/DB; long blue Download = oversized uncompressed body' },
            { name: 'Copy as cURL / fetch', values: 'right-click request row', note: 'Exports exact method, headers, cookies, and JSON payload to terminal' },
            { name: 'Preserve Log / Disable Cache / Slow 3G', values: 'toolbar toggles', note: 'Keep requests across redirects/reloads and expose missing loading/double-submit guards' }
          ],
          example: 'Right-click failing API row -> Copy -> Copy as cURL (bash)'
        },
        {
          key: 'Application, Security & Perf/Memory',
          label: 'Storage, Headers, Flame Chart & Heap',
          summary: 'Audit cookies, IndexedDB, Service Workers, TLS/CSP headers, Long Tasks, and detached DOM leaks.',
          details: [
            { name: 'Application -> Cookies / Storage', values: 'HttpOnly, Secure, SameSite, IDB, SW', note: 'Verify cookie flags and clear stale Service Worker caches' },
            { name: 'Performance Flame Chart', values: 'Long Tasks > 50ms, Layout Shift', note: 'Pinpoints main-thread JS bottlenecks and forced synchronous reflows' },
            { name: 'Memory Heap Snapshots', values: 'Comparison view', note: 'Take 2 snapshots before/after action to catch retained listeners or detached DOM' }
          ],
          example: 'Performance tab -> Record -> trigger interaction -> inspect red Long Task triangles'
        }
      ]
    },
    {
      id: 'curl_methods_bodies',
      title: 'curl Flags: Methods, Payloads & Forms',
      color: '#059669',
      description: 'Every essential curl flag for choosing HTTP verbs and sending JSON, forms, files, or query parameters.',
      items: [
        {
          key: '-X / --request',
          label: 'Explicit HTTP Verb',
          summary: 'Overrides the HTTP method (PUT, PATCH, DELETE, OPTIONS). Avoid redundant -X POST with -d.',
          details: [
            { name: '-X PUT / -X PATCH / -X DELETE', values: 'REST mutations', note: 'Sets the exact HTTP request method on the wire' },
            { name: '-X OPTIONS', values: 'CORS preflight', note: 'Tests server Access-Control-Allow-* headers directly' },
            { name: 'Redirect Pitfall', values: 'avoid -X POST with -L', note: '-d already sets POST; forcing -X POST prevents 301/302 redirect downgrade to GET' }
          ],
          example: 'curl -i -X DELETE https://api.haydermuhib.me/tasks/101'
        },
        {
          key: '-d / --data / --json',
          label: 'Request Bodies & JSON Shortcuts',
          summary: 'Send POST/PUT/PATCH payloads cleanly without broken shell quoting or wrong Content-Type.',
          details: [
            { name: '-d / --data \'{...}\'', values: 'defaults to POST', note: 'Sends Content-Type: application/x-www-form-urlencoded unless you add -H "Content-Type: application/json"!' },
            { name: '--data-raw <str>', values: 'literal body', note: 'Like -d, but treats leading @ as plain text instead of reading a file' },
            { name: '--json \'{...}\'', values: 'curl 7.82+ shortcut', note: 'Automatically sets POST + Content-Type: application/json + Accept: application/json' },
            { name: '-d @payload.json', values: 'read body from file', note: 'Loads request body directly from disk without shell escaping pain' }
          ],
          example: 'curl -i https://api.haydermuhib.me/tasks \\\n  -H "Content-Type: application/json" \\\n  -d \'{"title":"Ship lab","done":false}\''
        },
        {
          key: '-F / -G / --data-urlencode',
          label: 'File Uploads & URL-Encoded Queries',
          summary: 'Upload binary files via multipart forms or safely percent-encode GET query strings.',
          details: [
            { name: '-F / --form "file=@photo.png"', values: 'multipart/form-data', note: 'Uploads files (prefix path with @) plus text form fields (-F "name=Ada")' },
            { name: '-G / --get', values: 'forces GET + query', note: 'Appends -d / --data-urlencode values onto the URL query string (?q=...)' },
            { name: '--data-urlencode "q=hello world"', values: 'percent-encoding', note: 'Safely encodes spaces, &, =, and Unicode in parameters' }
          ],
          example: 'curl -i -F "avatar=@photo.png" https://api.haydermuhib.me/upload\ncurl -G --data-urlencode "q=http headers" https://api.haydermuhib.me/search'
        }
      ]
    },
    {
      id: 'curl_headers_auth',
      title: 'curl Flags: Headers, Auth & Cookies',
      color: '#D97706',
      description: 'Attach request headers, Bearer/Basic credentials, custom User-Agents, and stateful cookie jars.',
      items: [
        {
          key: '-H / -A / -e',
          label: 'Request Headers, User-Agent & Referer',
          summary: 'Pass one or multiple HTTP headers on the request.',
          details: [
            { name: '-H / --header "Key: Value"', values: 'repeatable flag', note: 'Pass -H multiple times; remove a default header with -H "Accept:"' },
            { name: '-A / --user-agent "MyBot/1.0"', values: 'User-Agent header', note: 'Overrides default curl/8.x User-Agent string' },
            { name: '-e / --referer "https://..."', values: 'Referer header', note: 'Sets Referer header when testing anti-hotlink or analytics rules' }
          ],
          example: 'curl -i -H "Accept: application/json" -H "Origin: https://haydermuhib.me" https://api.haydermuhib.me/cors'
        },
        {
          key: '-u / Authorization / -c / -b',
          label: 'Bearer, Basic Auth & Cookie Jars',
          summary: 'Authenticate APIs over HTTPS and persist HttpOnly session cookies across CLI commands.',
          details: [
            { name: '-H "Authorization: Bearer <tok>"', values: 'JWT / OAuth token', note: 'Standard bearer token header (HTTPS only!)' },
            { name: '-u / --user "admin:secret"', values: 'HTTP Basic Auth', note: 'Base64-encodes user:pass into Authorization: Basic ... automatically' },
            { name: '-c / --cookie-jar cookies.txt', values: 'save Set-Cookie', note: 'Writes incoming server session cookies to a local jar file on login' },
            { name: '-b / --cookie cookies.txt', values: 'send Cookie header', note: 'Reads saved cookies from file (or inline "k=v") on follow-up requests' }
          ],
          example: 'curl -i -X POST -c cookies.txt https://api.haydermuhib.me/auth/login\ncurl -i -b cookies.txt https://api.haydermuhib.me/auth/me'
        }
      ]
    },
    {
      id: 'curl_inspect_timing',
      title: 'curl Flags: Inspection, Verbose Wire & Timing (-w)',
      color: '#7C3AED',
      description: 'Inspect status lines, headers, TLS handshakes, and exact DNS/TLS/TTFB latency breakdowns.',
      items: [
        {
          key: '-i / -I / -v / --trace-ascii',
          label: 'Headers, HEAD & Wire X-Ray',
          summary: 'See exactly what leaves your machine and what comes back over HTTP/2.',
          details: [
            { name: '-i / --include', values: 'headers + body', note: 'Prints HTTP status line and response headers above the body on stdout' },
            { name: '-I / --head', values: 'HTTP HEAD method', note: 'Fetches status & headers only (0-byte body) to inspect ETag, Cache-Control, HSTS' },
            { name: '-v / --verbose', values: 'stderr wire trace', note: '* = DNS/TLS handshake, > = outgoing request headers, < = incoming response headers' },
            { name: '--trace-ascii -', values: 'full hex/ASCII dump', note: 'Logs every single sent and received byte when debugging subtle encoding bugs' }
          ],
          example: 'curl -I https://api.haydermuhib.me/website\ncurl -v https://api.haydermuhib.me/health'
        },
        {
          key: '-w / --write-out & -o /dev/null',
          label: 'Latency & Status Probes',
          summary: 'Measure cumulative DNS, TCP, TLS, TTFB, and total transfer time cleanly in scripts.',
          details: [
            { name: '%{http_code} / %{content_type} / %{url_effective}', values: 'response metadata', note: 'Prints final status code, MIME type, and final URL after redirects' },
            { name: '%{time_namelookup} / %{time_connect} / %{time_appconnect}', values: 'DNS / TCP / TLS (s)', note: 'Cumulative timestamps from 0s; subtract previous stage for phase duration' },
            { name: '%{time_starttransfer} / %{time_total}', values: 'TTFB / total (s)', note: 'Server wait = starttransfer - appconnect; Download = total - starttransfer' },
            { name: '%{size_download} / %{num_redirects}', values: 'bytes & hop count', note: 'Pair with -sS -o /dev/null so stdout prints ONLY your formatted metric line' }
          ],
          example: 'curl -sS -o /dev/null -w "code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s\\n" https://api.haydermuhib.me/website'
        }
      ]
    },
    {
      id: 'curl_scripting_resilience',
      title: 'curl Flags: Redirects, Fail-Fast, Files & Streams',
      color: '#DC2626',
      description: 'Production CI/script flags for redirects, non-zero exit codes, timeouts, retries, and SSE streams.',
      items: [
        {
          key: '-f / --fail-with-body / -sS / -L',
          label: 'Gold-Standard Automation Combo (-fsSL)',
          summary: 'Make curl fail scripts on HTTP errors, follow redirects, and keep output pipe-safe.',
          details: [
            { name: '-L / --location', values: 'follow 3xx', note: 'Follows 301/302/307/308 Location headers (without -L, curl stops at the 3xx!)' },
            { name: '-f / --fail', values: 'exit 22 on 4xx/5xx', note: 'Exits non-zero (22) on HTTP errors instead of silently exiting 0 (hides error body)' },
            { name: '--fail-with-body', values: 'exit 22 + JSON error', note: 'Fails with exit 22 while STILL printing the server error response body for debugging' },
            { name: '-s / -S (-sS)', values: 'silent + show errors', note: '-s hides progress meter; -S still prints real errors to stderr' }
          ],
          example: 'curl -fsSL https://api.haydermuhib.me/redirect'
        },
        {
          key: '-o / -O / -C - / -N',
          label: 'Downloads, Resume & Live SSE Streams',
          summary: 'Save responses to disk, resume interrupted transfers, and stream live tokens unbuffered.',
          details: [
            { name: '-o <file> / -O', values: 'save output', note: '-o writes to custom filename (or /dev/null); -O keeps remote filename' },
            { name: '-C - / --continue-at -', values: 'resume download', note: 'Sends Range header to resume partially downloaded files cleanly' },
            { name: '-N / --no-buffer', values: 'unbuffered stream', note: 'Disables output buffering so Server-Sent Events (SSE) print live token by token' }
          ],
          example: 'curl -fSL -C - -O https://api.haydermuhib.me/bundle.tar.gz\ncurl -N -H "Accept: text/event-stream" https://api.haydermuhib.me/events'
        },
        {
          key: '--max-time / --retry / --compressed / -k',
          label: 'Timeouts, Retries, Compression & TLS',
          summary: 'Bound hanging network calls, auto-retry transient failures, and request Brotli/gzip.',
          details: [
            { name: '-m / --max-time <sec> & --connect-timeout <sec>', values: 'hard deadlines', note: 'Prevents CI jobs from hanging forever on stalled sockets' },
            { name: '--retry <N> --retry-delay <sec>', values: 'transient resilience', note: 'Retries 5xx/429/network errors automatically with backoff' },
            { name: '--compressed & --http2', values: 'encoding & protocol', note: 'Requests gzip/br and transparently decompresses stdout' },
            { name: '-k / --insecure', values: 'skip TLS verify', note: 'Local self-signed dev ONLY: never use -k in production scripts!' }
          ],
          example: 'curl -fsS --connect-timeout 5 --max-time 15 --retry 3 --compressed https://api.haydermuhib.me/health'
        }
      ]
    }
  ]
};

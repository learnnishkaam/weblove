import type { MindMapConfig } from '../mindMap';

export const JS_DOM_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'js',
  rootTitle: 'JavaScript, Data Structures, DOM & Async',
  title: 'JavaScript, Functions, Data Structures & Browser APIs Mind Map',
  buttonLabel: 'JS Mind Map',
  shortLabel: 'JS Map',
  tooltip: 'Complete JavaScript language, functions, data-structure methods, DOM, and Async reference map',
  detailSectionLabel: 'Methods, Parameters & Rules',
  theme: {
    accent: '#CA8A04',
    accentBorder: '#A16207',
    codeBg: '#FEFCE8',
    codeText: '#713F12',
    codeBorder: '#FDE047',
    palette: ['#CA8A04', '#D97706', '#059669', '#0284C7', '#7C3AED', '#DC2626', '#0F766E']
  },
  categories: [
    {
      id: 'types_control',
      title: 'Data Types, Operators & Control Flow',
      color: '#CA8A04',
      description: 'Bindings, all 8 JavaScript types, coercion pitfalls, modern operators, and loops.',
      items: [
        {
          key: 'const / let',
          label: 'Block-Scoped Bindings',
          summary: 'Prefer const by default and let only when reassigning; avoid function-scoped var.',
          details: [
            { name: 'const', values: 'no reassignment', note: 'Binding cannot be reassigned, though object/array properties stay mutable' },
            { name: 'let', values: 'block-scoped', note: 'Lives inside { ... } blocks and sits in Temporal Dead Zone before declaration' },
            { name: 'Hoisting', values: 'function vs let/const', note: 'Function declarations hoist completely; let/const throw ReferenceError if read early' }
          ],
          example: 'const maxRetries = 3;\nlet attempt = 0;\nattempt += 1;'
        },
        {
          key: '8 Data Types',
          label: 'Primitives vs Reference Objects',
          summary: '7 immutable primitives copied by value, plus Objects (plain objects, arrays, functions, Map, Set) copied by reference.',
          details: [
            { name: 'Primitives', values: 'string, number, bigint, boolean, undefined, null, symbol', note: 'Compare by value with ===' },
            { name: 'typeof quirks', values: 'typeof null === "object"', note: 'Use value === null and Array.isArray(x) for accurate runtime checks' },
            { name: 'Falsy Values', values: 'false, 0, -0, 0n, "", null, undefined, NaN', note: 'Everything else (including [] and {}) is truthy!' }
          ],
          example: 'Array.isArray([1, 2]); // true\nvalue === null;        // safe null check'
        },
        {
          key: '=== / ?? / ?.',
          label: 'Equality & Safe Operators',
          summary: 'Modern operators prevent coercion bugs and null-dereference crashes.',
          details: [
            { name: '=== / !==', values: 'strict equality', note: 'Checks both type and value with zero implicit type coercion' },
            { name: '??', values: 'nullish coalescing', note: 'Falls back ONLY on null or undefined (preserves 0, "", false)' },
            { name: '?.', values: 'optional chaining', note: 'Safely returns undefined on missing properties, indexes (arr?.[0]), or calls (fn?.())' },
            { name: 'cond ? a : b', values: 'ternary expression', note: 'Inline expression for simple 2-way value selection' }
          ],
          example: 'const count = input.count ?? 0;\nconst city = user?.address?.city ?? "Unknown";'
        },
        {
          key: 'for / for...of / switch',
          label: 'Loops & Branching',
          summary: 'Choose the right loop for arrays, iterables, objects, and conditional control.',
          details: [
            { name: 'for (let i = 0; i < n; i++)', values: 'index loop', note: 'Best when you need explicit index math, stepping, or early break' },
            { name: 'for (const item of iterable)', values: 'values', note: 'Iterates Array, String, Map, Set cleanly; supports break/continue/await' },
            { name: 'for...in', values: 'object keys', note: 'Walks enumerable string keys (prefer Object.entries() for plain objects)' },
            { name: 'switch / break', values: 'multi-branch', note: 'Matches with ===; always include break or return to prevent fall-through' }
          ],
          example: 'for (const [key, val] of Object.entries(scores)) {\n  if (val >= 90) break;\n}'
        }
      ]
    },
    {
      id: 'functions_params',
      title: 'Functions, Parameters & Scope',
      color: '#D97706',
      description: 'Function forms, default/rest/spread/destructured parameters, closures, and this binding.',
      items: [
        {
          key: 'function / () => {}',
          label: 'Declarations, Expressions & Arrows',
          summary: 'Arrows inherit lexical this and support concise returns; declarations hoist to top of scope.',
          details: [
            { name: 'function name(a, b) {}', values: 'hoisted declaration', note: 'Has its own dynamic this and arguments object' },
            { name: 'const fn = (a, b) => a + b', values: 'arrow function', note: 'Lexical this from outer scope; wrap object literal return in ({ a: 1 })' },
            { name: 'Higher-Order Function', values: 'fn(callback) or returns fn', note: 'Accepts a function parameter or returns a configured function' }
          ],
          example: 'const makeMultiplier = (factor) => (n) => n * factor;\nconst double = makeMultiplier(2);'
        },
        {
          key: 'Default / Rest / Spread',
          label: 'Parameter & Argument Patterns',
          summary: 'Handle missing arguments, variable argument counts, and clean object/array unpacking.',
          details: [
            { name: 'Default Param', values: 'fn(limit = 20)', note: 'Applies only when argument is omitted or explicitly undefined' },
            { name: 'Rest Param', values: 'fn(first, ...rest)', note: 'Collects remaining arguments into a real Array (must be last parameter)' },
            { name: 'Destructured Param', values: 'fn({ host, port = 80 } = {})', note: 'Named self-documenting options object with safe default {}' },
            { name: 'Spread Syntax', values: 'Math.max(...nums), { ...a, ...b }', note: 'Expands iterables into calls/arrays or shallow-clones objects' }
          ],
          example: 'function createUser({ name, role = "member" } = {}, ...tags) {\n  return { name, role, tags };\n}'
        },
        {
          key: 'Closures & this',
          label: 'Lexical Scope, call / apply / bind',
          summary: 'Functions remember variables from the lexical scope where they were created.',
          details: [
            { name: 'Closure', values: 'private state', note: 'Inner function retains access to outer variables after outer function returns' },
            { name: 'fn.call(ctx, a, b)', values: 'immediate invoke', note: 'Calls fn with explicit this and comma-separated args' },
            { name: 'fn.apply(ctx, [a, b])', values: 'array args', note: 'Calls fn with explicit this and an array of arguments' },
            { name: 'fn.bind(ctx, a)', values: 'bound copy', note: 'Returns a new function with permanently bound this (and optional partial args)' }
          ],
          example: 'function createCounter() {\n  let n = 0;\n  return () => ++n;\n}'
        }
      ]
    },
    {
      id: 'strings_numbers_builtins',
      title: 'Strings, Numbers, Math, Date & RegExp',
      color: '#059669',
      description: 'Core methods and exact parameters for text processing, numbers, dates, and regex.',
      items: [
        {
          key: 'String Methods',
          label: 'slice, split, replace, trim & search',
          summary: 'Strings are immutable: every method returns a brand-new string or array.',
          details: [
            { name: 'slice(start, end?)', values: 'supports negative idx', note: 'Extracts substring from start up to (not including) end' },
            { name: 'split(sep, limit?)', values: 'string -> string[]', note: 'Splits into array by delimiter or RegExp' },
            { name: 'replace / replaceAll(search, repl)', values: 'string or /g regex', note: 'replace() changes first match only unless /g is used; replaceAll() replaces every match' },
            { name: 'includes / startsWith / endsWith(sub, pos?)', values: 'boolean', note: 'Case-sensitive substring checks' },
            { name: 'trim() / padStart(len, pad)', values: 'formatting', note: 'Strips outer whitespace; padStart(2, "0") formats clocks/IDs' },
            { name: 'toLowerCase() / toUpperCase() / indexOf(sub)', values: 'normalize & locate', note: 'indexOf returns -1 when not found' }
          ],
          example: 'const slug = "  Hello World! ".trim().toLowerCase().replaceAll(" ", "-");'
        },
        {
          key: 'Number & Math',
          label: 'Parsing, Rounding & Precision',
          summary: 'Safe numeric parsing, NaN guards, and Math helpers for layout and algorithms.',
          details: [
            { name: 'Number.parseInt(str, radix)', values: 'always pass radix 10', note: 'Parses integer prefix; Number("42") converts whole string strictly' },
            { name: 'Number.isNaN(x) / Number.isFinite(x)', values: 'safe checks', note: 'Avoid global isNaN() which coerces strings; isFinite rejects Infinity & NaN' },
            { name: 'num.toFixed(digits)', values: 'returns string', note: 'Formats fixed decimal places (e.g. (3.1415).toFixed(2) -> "3.14")' },
            { name: 'Math.floor / ceil / round / trunc', values: 'integer rounding', note: 'Math.min(...arr), Math.max(...arr), Math.abs(x), Math.random() in [0, 1)' }
          ],
          example: 'const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;'
        },
        {
          key: 'Date & Intl',
          label: 'Timestamps & Locale Formatting',
          summary: 'Work with epoch milliseconds, ISO-8601 strings, and built-in internationalization.',
          details: [
            { name: 'Date.now() / new Date(iso)', values: 'UTC ms epoch', note: 'Date.now() returns milliseconds since 1970-01-01T00:00:00Z' },
            { name: 'date.toISOString()', values: 'wire format', note: 'Always store and transmit timestamps in UTC ISO-8601 format' },
            { name: 'Intl.NumberFormat / DateTimeFormat', values: 'locale, options', note: 'Formats currency, units, and dates accurately per user locale' }
          ],
          example: 'new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(49.5);'
        },
        {
          key: 'RegExp',
          label: 'Pattern Matching & Flags',
          summary: 'Validate formats, extract capture groups, and run global matches.',
          details: [
            { name: 'Flags', values: 'g (global), i (ignoreCase), m (multiline), s (dotAll), u (unicode)', note: 'Combine flags after closing slash: /^[a-z]+$/i' },
            { name: 're.test(str) / str.match(re)', values: 'boolean / matches', note: 'test() checks match; matchAll(/.../g) yields every group cleanly' },
            { name: 'Tokens', values: '\\d \\w \\s ^ $ \\b + * ? {n,m} (group) (?:non-cap)', note: 'Escape literal dots and slashes with backslash' }
          ],
          example: 'const m = "v2.4.1".match(/^v(?<major>\\d+)\\.(?<minor>\\d+)/);\nm?.groups?.major; // "2"'
        }
      ]
    },
    {
      id: 'arrays_structures',
      title: 'Arrays, Objects, Map, Set & JSON',
      color: '#0284C7',
      description: 'Mutating vs immutable array methods with exact callback params, plus Object, Map, Set, JSON, and URL.',
      items: [
        {
          key: 'Array Transform & Search',
          label: 'map, filter, reduce, find, some, every',
          summary: 'Non-mutating higher-order methods form clean data pipelines.',
          details: [
            { name: 'map((el, idx, arr) => newEl)', values: 'same length', note: 'Transforms every item into a new array' },
            { name: 'filter((el, idx) => bool)', values: 'subset', note: 'Keeps only items where predicate returns truthy' },
            { name: 'reduce((acc, cur, idx) => nextAcc, initVal)', values: 'single value', note: 'Always pass initialValue so empty arrays never throw TypeError' },
            { name: 'find / findIndex / findLast(pred)', values: 'first match', note: 'Returns element (or undefined) / index (or -1) without scanning further' },
            { name: 'some(pred) / every(pred) / includes(val)', values: 'boolean', note: 'Short-circuits as soon as result is known' },
            { name: 'flat(depth = 1) / flatMap(fn) / join(sep)', values: 'flatten & stringify', note: 'flatMap maps and flattens 1 level in a single pass' }
          ],
          example: 'const total = items\n  .filter((x) => x.inStock)\n  .reduce((sum, x) => sum + x.price, 0);'
        },
        {
          key: 'Array Mutate vs ES2023 Copy',
          label: 'push, splice, slice, sort vs toSorted',
          summary: 'Know which methods mutate in place and prefer ES2023 non-mutating counterparts for state.',
          details: [
            { name: 'push(...x) / pop() / unshift(...x) / shift()', values: 'mutates ends', note: 'push/pop are O(1); shift/unshift are O(n)' },
            { name: 'splice(start, delCount, ...insert)', values: 'mutates middle', note: 'Removes/replaces in place; immutable version is toSpliced()' },
            { name: 'slice(start, end?)', values: 'shallow copy', note: 'Non-mutating subarray copy; slice() clones whole array' },
            { name: 'sort((a, b) => a - b) / toSorted()', values: 'comparator!', note: 'Default sort() converts numbers to strings ([10, 2] -> [10, 2])! Always pass comparator' },
            { name: 'toReversed() / with(idx, val) / Array.from(it, fn)', values: 'ES2023 immutable', note: 'Safe copies for reactive UI state without mutating originals' }
          ],
          example: 'const ranked = scores.toSorted((a, b) => b - a);\nconst updated = list.with(1, "Done");'
        },
        {
          key: 'Object Static Methods',
          label: 'keys, values, entries, fromEntries, groupBy',
          summary: 'Inspect, clone, freeze, and group plain key-value records safely.',
          details: [
            { name: 'Object.keys / values / entries(obj)', values: 'own enumerable', note: 'Converts object into arrays for map/filter/reduce pipelines' },
            { name: 'Object.fromEntries(pairs)', values: 'entries -> object', note: 'Rebuilds object from [key, value] pairs or URLSearchParams' },
            { name: 'Object.hasOwn(obj, key)', values: 'boolean', note: 'Modern safe replacement for obj.hasOwnProperty(key)' },
            { name: 'Object.groupBy(items, (x) => key)', values: 'ES2024 grouping', note: 'Groups array elements into a null-prototype bucket object' },
            { name: 'structuredClone(value)', values: 'deep copy', note: 'Deep-clones nested objects, arrays, Dates, Maps, and Sets' }
          ],
          example: 'const byRole = Object.groupBy(users, (u) => u.role);\nconst copy = structuredClone(state);'
        },
        {
          key: 'Map & Set',
          label: 'O(1) Hash Collections',
          summary: 'Purpose-built collections for fast key-value lookups (any key type) and unique sets.',
          details: [
            { name: 'new Map([[k, v]])', values: 'set(k,v), get(k), has(k), delete(k), size', note: 'Preserves insertion order; keys can be objects, numbers, or strings (no prototype collision)' },
            { name: 'new Set(iterable)', values: 'add(v), has(v), delete(v), clear(), size', note: 'Guarantees unique values with O(1) membership checks' },
            { name: 'Deduplicate Array', values: '[...new Set(arr)]', note: 'Removes duplicate primitives in one line' }
          ],
          example: 'const cache = new Map();\ncache.set(userId, profile);\nconst uniqueTags = [...new Set(rawTags)];'
        },
        {
          key: 'JSON & URL APIs',
          label: 'Serialization & Query Parsing',
          summary: 'Serialize structured data safely and build/parse URLs without brittle string concat.',
          details: [
            { name: 'JSON.stringify(val, replacer?, space?)', values: 'JS -> JSON string', note: 'Pass space = 2 for readable pretty-print; drops undefined & functions' },
            { name: 'JSON.parse(str, reviver?)', values: 'JSON -> JS value', note: 'Always wrap untrusted input in try/catch' },
            { name: 'new URL(str, base?)', values: 'pathname, origin, hash, searchParams', note: 'Safely parses protocol, host, path, and query string' },
            { name: 'URLSearchParams', values: 'get(k), set(k,v), append(k,v), delete(k), toString()', note: 'Automatically percent-encodes query keys and values' }
          ],
          example: 'const u = new URL("/search", "https://haydermuhib.me");\nu.searchParams.set("q", "async await");'
        }
      ]
    },
    {
      id: 'dom_browser',
      title: 'DOM, Events, Observers & Browser APIs',
      color: '#7C3AED',
      description: 'Querying, safe DOM updates, event delegation, observers, storage, Canvas, Drag & Drop, and Geolocation.',
      items: [
        {
          key: 'DOM Query & Mutation',
          label: 'querySelector, closest, textContent, classList',
          summary: 'Select nodes with CSS selectors and mutate the tree without XSS vulnerabilities.',
          details: [
            { name: 'querySelector / querySelectorAll(sel)', values: 'Element | NodeList', note: 'First match or static NodeList; closest(sel) walks UP ancestors' },
            { name: 'textContent vs innerHTML', values: 'safe sink vs HTML parse', note: 'Always use textContent for user input to block XSS injection' },
            { name: 'createElement + append / prepend / remove', values: 'DOM mutation', note: 'Build nodes safely and attach with DocumentFragment for batch inserts' },
            { name: 'classList & dataset', values: 'add/remove/toggle/contains, el.dataset.id', note: 'Clean class toggling and automatic data-* attribute mapping' }
          ],
          example: 'const li = document.createElement("li");\nli.textContent = task.title;\nli.classList.toggle("done", task.done);\nlist.append(li);'
        },
        {
          key: 'Events & Delegation',
          label: 'addEventListener(type, fn, options)',
          summary: 'Attach one container listener and handle dynamic child elements via bubbling and closest().',
          details: [
            { name: 'Options', values: '{ once, passive, capture, signal }', note: 'Pass AbortController signal to remove multiple listeners cleanly at once' },
            { name: 'e.target vs e.currentTarget', values: 'origin vs listener', note: 'target is clicked inner node; currentTarget is the element running the listener' },
            { name: 'e.preventDefault() / e.stopPropagation()', values: 'cancel / stop bubble', note: 'preventDefault stops form reload or link nav; stopPropagation halts bubbling' },
            { name: 'Keyboard & Form Events', values: 'input, submit, keydown (e.key)', note: 'Use input for live typing and submit on <form> (not click on button)' }
          ],
          example: 'list.addEventListener("click", (e) => {\n  const btn = e.target.closest("button[data-id]");\n  if (btn) deleteItem(btn.dataset.id);\n});'
        },
        {
          key: 'Observers & Storage',
          label: 'IntersectionObserver, ResizeObserver & Storage',
          summary: 'React to viewport visibility, element resizing, and persist simple client preferences.',
          details: [
            { name: 'IntersectionObserver(cb, { threshold, rootMargin })', values: 'lazy load / reveal', note: 'Fires off-main-thread when elements enter/leave viewport (far faster than scroll events)' },
            { name: 'ResizeObserver(cb)', values: 'element size changes', note: 'Tracks individual box dimensions without polling window resize' },
            { name: 'localStorage / sessionStorage', values: 'setItem(k,v), getItem(k), removeItem(k)', note: 'Synchronous string-only storage (~5MB); never store sensitive auth tokens here' }
          ],
          example: 'const io = new IntersectionObserver((entries) => {\n  entries.forEach((e) => e.target.classList.toggle("visible", e.isIntersecting));\n}, { threshold: 0.2 });'
        },
        {
          key: 'Canvas / Drag & Drop / Geo',
          label: 'HTML5 Browser APIs',
          summary: 'Immediate-mode 2D graphics, native DataTransfer drag-and-drop, native <dialog>, and Geolocation.',
          details: [
            { name: 'Canvas 2D', values: 'save(), translate(), beginPath(), arc(), fill(), restore()', note: 'Isolates transform matrix per draw call onto pixel bitmap' },
            { name: 'Drag & Drop', values: 'dragstart, dragover (preventDefault!), drop, dragend', note: 'Carry IDs in event.dataTransfer.setData / getData("text/plain")' },
            { name: 'navigator.geolocation', values: 'getCurrentPosition(ok, err, { timeout })', note: 'Secure Context (HTTPS/localhost) + user consent; handle error codes 1, 2, 3' },
            { name: '<dialog>.showModal()', values: 'top-layer modal', note: 'Built-in Escape close, ::backdrop, and focus handling' }
          ],
          example: 'zone.addEventListener("dragover", (e) => e.preventDefault());'
        }
      ]
    },
    {
      id: 'async_modules_errors',
      title: 'Async, Fetch, Event Loop, Modules & Errors',
      color: '#0F766E',
      description: 'Event Loop priority, Promises, Fetch + AbortController, ES Modules, and structured error handling.',
      items: [
        {
          key: 'Event Loop',
          label: 'Call Stack, Microtasks & Macrotasks',
          summary: 'JavaScript is single-threaded: sync stack runs first, then ALL microtasks drain before the next macrotask or paint.',
          details: [
            { name: 'Call Stack', values: 'synchronous code', note: 'Runs to completion before any queued callback can execute' },
            { name: 'Microtask Queue', values: 'Promise.then, await resume, queueMicrotask', note: 'Drains completely right after the current call stack empties' },
            { name: 'Macrotask Queue', values: 'setTimeout, setInterval, I/O, UI events', note: 'Runs one task per loop turn after microtasks finish' }
          ],
          example: 'console.log("1: sync");\nsetTimeout(() => console.log("3: macro"), 0);\nPromise.resolve().then(() => console.log("2: micro"));'
        },
        {
          key: 'Promises & async/await',
          label: 'Concurrency & Combinators',
          summary: 'Coordinate non-blocking work cleanly with async/await and Promise static helpers.',
          details: [
            { name: 'Promise.all([...])', values: 'parallel, fail-fast', note: 'Runs independent work concurrently; rejects if any promise rejects' },
            { name: 'Promise.allSettled([...])', values: 'all outcomes', note: 'Never rejects; returns { status: "fulfilled"|"rejected", value|reason }' },
            { name: 'Promise.race / Promise.any', values: 'first settled / first fulfilled', note: 'race is great for timeouts; any succeeds on first healthy mirror' }
          ],
          example: 'const [user, posts] = await Promise.all([fetchUser(id), fetchPosts(id)]);'
        },
        {
          key: 'fetch() & AbortController',
          label: 'HTTP Client & Cancellation',
          summary: 'Always check res.ok (fetch only rejects on network failure, NOT 404/500!) and cancel stale calls.',
          details: [
            { name: 'fetch(url, options)', values: '{ method, headers, body, signal, credentials }', note: 'Set headers: { "Content-Type": "application/json" } with JSON.stringify(body)' },
            { name: 'res.ok / res.status / res.json()', values: 'HTTP response check', note: 'Guard if (!res.ok) throw new Error(`HTTP ${res.status}`)' },
            { name: 'AbortController / AbortSignal.timeout(ms)', values: 'cancellation', note: 'Cancels in-flight requests on route change or timeout' }
          ],
          example: 'const res = await fetch(url, { signal: AbortSignal.timeout(5000) });\nif (!res.ok) throw new Error(`HTTP ${res.status}`);\nconst data = await res.json();'
        },
        {
          key: 'ES Modules & Error Handling',
          label: 'import/export & try/catch/finally',
          summary: 'Organize code into static tree-shakeable modules and handle failures predictably.',
          details: [
            { name: 'export / import', values: 'named vs default', note: 'Named exports ({ fn }) catch typos at build time; dynamic import() lazy-loads chunks' },
            { name: 'try / catch / finally', values: 'error boundaries', note: 'finally runs whether try succeeded or threw (ideal for clearing loading spinners)' },
            { name: 'new Error(msg, { cause })', values: 'structured errors', note: 'Always throw Error instances (preserving stack trace), never raw strings' }
          ],
          example: 'try {\n  return await loadData();\n} catch (err) {\n  throw new Error("Load failed", { cause: err });\n} finally {\n  isLoading = false;\n}'
        }
      ]
    }
  ]
};

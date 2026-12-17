import type { Completion } from '@codemirror/autocomplete';

export const JS_WEB_API_COMPLETIONS: Completion[] = [
  // Console & DevTools Debugging
  { label: 'console', type: 'variable', info: 'Browser console object' },
  { label: 'console.log', type: 'function', apply: 'console.log()', info: 'Log output to console' },
  { label: 'console.warn', type: 'function', apply: 'console.warn()', info: 'Log warning to console' },
  { label: 'console.error', type: 'function', apply: 'console.error()', info: 'Log error to console' },
  { label: 'console.table', type: 'function', apply: 'console.table()', info: 'Render tabular data in DevTools Console' },
  { label: 'console.group', type: 'function', apply: 'console.group("")', info: 'Start a console log group' },
  { label: 'console.groupCollapsed', type: 'function', apply: 'console.groupCollapsed("")', info: 'Start a collapsed console log group' },
  { label: 'console.groupEnd', type: 'function', apply: 'console.groupEnd()', info: 'End the current console log group' },
  { label: 'console.time', type: 'function', apply: 'console.time("")', info: 'Start a labeled performance timer' },
  { label: 'console.timeEnd', type: 'function', apply: 'console.timeEnd("")', info: 'Stop timer and log elapsed ms' },
  { label: 'console.assert', type: 'function', apply: 'console.assert(condition, "")', info: 'Log an error when condition is false' },

  // DOM, Events & Drag-and-Drop
  { label: 'document', type: 'variable', info: 'DOM Document' },
  { label: 'document.querySelector', type: 'function', apply: 'document.querySelector("")', info: 'Select first matching element' },
  { label: 'document.querySelectorAll', type: 'function', apply: 'document.querySelectorAll("")', info: 'Select all matching elements' },
  { label: 'document.getElementById', type: 'function', apply: 'document.getElementById("")', info: 'Get element by ID' },
  { label: 'document.createElement', type: 'function', apply: 'document.createElement("")', info: 'Create a new DOM element' },
  { label: 'addEventListener', type: 'method', apply: 'addEventListener("", () => {})', info: 'Attach an event listener' },
  { label: 'preventDefault', type: 'method', apply: 'preventDefault()', info: 'Cancel default browser event action' },
  { label: 'closest', type: 'method', apply: 'closest("")', info: 'Find nearest ancestor matching selector' },
  { label: 'classList.add', type: 'method', apply: 'classList.add("")', info: 'Add CSS class' },
  { label: 'classList.remove', type: 'method', apply: 'classList.remove("")', info: 'Remove CSS class' },
  { label: 'classList.toggle', type: 'method', apply: 'classList.toggle("")', info: 'Toggle CSS class' },
  { label: 'textContent', type: 'property', info: 'Element text content (XSS-safe)' },
  { label: 'innerHTML', type: 'property', info: 'Element inner HTML' },
  { label: 'dataset', type: 'property', info: 'Read/write data-* attributes' },
  { label: 'draggable', type: 'property', apply: 'draggable = true', info: 'Enable HTML5 Drag and Drop on an element' },
  { label: 'dataTransfer.setData', type: 'method', apply: 'dataTransfer.setData("text/plain", )', info: 'Attach drag payload MIME data' },
  { label: 'dataTransfer.getData', type: 'method', apply: 'dataTransfer.getData("text/plain")', info: 'Read drag payload on drop' },
  { label: 'dataTransfer.effectAllowed', type: 'property', apply: 'dataTransfer.effectAllowed = "move"', info: 'Allowed drag operation effect' },
  { label: 'dataTransfer.dropEffect', type: 'property', apply: 'dataTransfer.dropEffect = "move"', info: 'Drop zone cursor feedback effect' },

  // HTML5 Canvas 2D & Geolocation
  { label: 'getContext', type: 'method', apply: 'getContext("2d")', info: 'Acquire Canvas 2D rendering context' },
  { label: 'clearRect', type: 'method', apply: 'clearRect(0, 0, width, height)', info: 'Clear rectangular pixel region on canvas' },
  { label: 'fillRect', type: 'method', apply: 'fillRect(x, y, width, height)', info: 'Draw filled rectangle on canvas' },
  { label: 'beginPath', type: 'method', apply: 'beginPath()', info: 'Start a fresh Canvas 2D sub-path' },
  { label: 'arc', type: 'method', apply: 'arc(x, y, radius, 0, Math.PI * 2)', info: 'Draw circle or circular arc path' },
  { label: 'ctx.save', type: 'method', apply: 'ctx.save()', info: 'Push current Canvas transform and style state' },
  { label: 'ctx.restore', type: 'method', apply: 'ctx.restore()', info: 'Pop saved Canvas transform and style state' },
  { label: 'ctx.translate', type: 'method', apply: 'ctx.translate(x, y)', info: 'Move Canvas origin by (x, y)' },
  { label: 'ctx.scale', type: 'method', apply: 'ctx.scale(sx, sy)', info: 'Scale Canvas coordinate axes' },
  { label: 'navigator.geolocation.getCurrentPosition', type: 'function', apply: 'navigator.geolocation.getCurrentPosition(onSuccess, onError, { enableHighAccuracy: true, timeout: 5000 })', info: 'Request user coordinates in secure contexts' },

  // Browser, Storage, HTTP & Async / Fetch
  { label: 'window', type: 'variable', info: 'Global window object' },
  { label: 'localStorage.getItem', type: 'function', apply: 'localStorage.getItem("")', info: 'Read from localStorage' },
  { label: 'localStorage.setItem', type: 'function', apply: 'localStorage.setItem("", "")', info: 'Write to localStorage' },
  { label: 'fetch', type: 'function', apply: 'fetch("")', info: 'Fetch a network resource' },
  { label: 'new URL', type: 'class', apply: 'new URL("")', info: 'Parse and build standard URLs safely' },
  { label: 'URLSearchParams', type: 'class', apply: 'new URLSearchParams()', info: 'Build and parse URL query strings' },
  { label: 'new Response', type: 'class', apply: 'new Response(body, { status: 200 })', info: 'Construct a Fetch API HTTP Response' },
  { label: 'new Headers', type: 'class', apply: 'new Headers()', info: 'Construct case-insensitive HTTP Headers' },
  { label: 'FormData', type: 'class', apply: 'new FormData()', info: 'Build multipart form payloads' },
  { label: 'AbortController', type: 'class', apply: 'new AbortController()', info: 'Cancel pending fetch requests' },
  { label: 'decodeURIComponent', type: 'function', apply: 'decodeURIComponent()', info: 'Decode percent-encoded URL segment' },
  { label: 'encodeURIComponent', type: 'function', apply: 'encodeURIComponent()', info: 'Percent-encode a URL component' },
  { label: 'structuredClone', type: 'function', apply: 'structuredClone()', info: 'Deep-clone a JavaScript value safely' },
  { label: 'Object.fromEntries', type: 'function', apply: 'Object.fromEntries()', info: 'Convert key-value entries into an object' },
  { label: 'JSON.stringify', type: 'function', apply: 'JSON.stringify()', info: 'Serialize value to JSON' },
  { label: 'JSON.parse', type: 'function', apply: 'JSON.parse()', info: 'Parse JSON string' },
  { label: 'setTimeout', type: 'function', apply: 'setTimeout(() => {}, 1000)', info: 'Run callback after delay' },
  { label: 'setInterval', type: 'function', apply: 'setInterval(() => {}, 1000)', info: 'Run callback repeatedly' },
  { label: 'Promise.all', type: 'function', apply: 'Promise.all([])', info: 'Resolve when all promises fulfill' },
  { label: 'Promise.race', type: 'function', apply: 'Promise.race([])', info: 'Settle with first settled promise' },
  { label: 'Promise.allSettled', type: 'function', apply: 'Promise.allSettled([])', info: 'Wait for all promises and inspect outcomes' },

  // Math & Collections
  { label: 'Math.floor', type: 'function', apply: 'Math.floor()', info: 'Round down to integer' },
  { label: 'Math.ceil', type: 'function', apply: 'Math.ceil()', info: 'Round up to integer' },
  { label: 'Math.round', type: 'function', apply: 'Math.round()', info: 'Round to nearest integer' },
  { label: 'Math.random', type: 'function', apply: 'Math.random()', info: 'Random number in [0, 1)' },
  { label: 'Array.from', type: 'function', apply: 'Array.from()', info: 'Create array from iterable' },
  { label: 'new Map', type: 'class', apply: 'new Map()', info: 'Key-value collection with O(1) lookup' },
  { label: 'new Set', type: 'class', apply: 'new Set()', info: 'Unique value collection' },

  // Security, Encoding & Web Crypto
  { label: 'TextEncoder', type: 'class', apply: 'new TextEncoder().encode()', info: 'Encode UTF-8 string into Uint8Array bytes' },
  { label: 'TextDecoder', type: 'class', apply: 'new TextDecoder().decode()', info: 'Decode Uint8Array bytes into UTF-8 string' },
  { label: 'btoa', type: 'function', apply: 'btoa()', info: 'Base64-encode binary string' },
  { label: 'atob', type: 'function', apply: 'atob()', info: 'Decode Base64 string' },
  { label: 'crypto.randomUUID', type: 'function', apply: 'crypto.randomUUID()', info: 'Generate cryptographically secure UUID v4' },
  { label: 'crypto.getRandomValues', type: 'function', apply: 'crypto.getRandomValues(new Uint8Array(16))', info: 'Fill typed array with random bytes' },
  { label: 'crypto.subtle.digest', type: 'function', apply: 'crypto.subtle.digest("SHA-256", data)', info: 'Hash data with Web Crypto API' },
  { label: 'crypto.subtle.importKey', type: 'function', apply: 'crypto.subtle.importKey("raw", data, "PBKDF2", false, ["deriveKey"])', info: 'Import raw key material into SubtleCrypto' },
  { label: 'crypto.subtle.deriveKey', type: 'function', apply: 'crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" }, keyMaterial, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"])', info: 'Derive AES key via PBKDF2' },
  { label: 'crypto.subtle.encrypt', type: 'function', apply: 'crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data)', info: 'Encrypt data with AES-GCM' },
  { label: 'crypto.subtle.decrypt', type: 'function', apply: 'crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext)', info: 'Decrypt AES-GCM ciphertext' },
  { label: 'crypto.subtle.sign', type: 'function', apply: 'crypto.subtle.sign("HMAC", key, data)', info: 'Compute cryptographic signature / MAC' },

  // Offline & IndexedDB
  { label: 'indexedDB.open', type: 'function', apply: 'indexedDB.open("db", 1)', info: 'Open an IndexedDB database' },
  { label: 'navigator.onLine', type: 'property', info: 'Current browser online/offline state' },
  { label: 'navigator.serviceWorker.register', type: 'function', apply: 'navigator.serviceWorker.register("/sw.js")', info: 'Register a Service Worker' },
  { label: 'caches.open', type: 'function', apply: 'caches.open("v1")', info: 'Open a Cache Storage bucket' },

  // Performance & Rendering
  { label: 'requestAnimationFrame', type: 'function', apply: 'requestAnimationFrame(() => {})', info: 'Schedule callback before next repaint' },
  { label: 'IntersectionObserver', type: 'class', apply: 'new IntersectionObserver((entries) => {})', info: 'Observe element visibility' },
  { label: 'ResizeObserver', type: 'class', apply: 'new ResizeObserver((entries) => {})', info: 'Observe element size changes' },
  { label: 'performance.now', type: 'function', apply: 'performance.now()', info: 'High-resolution timestamp in ms' },

  // Svelte 5 Runes
  { label: '$state', type: 'function', apply: '$state()', info: 'Svelte 5 reactive state rune' },
  { label: '$derived', type: 'function', apply: '$derived()', info: 'Svelte 5 derived state rune' },
  { label: '$derived.by', type: 'function', apply: '$derived.by(() => {})', info: 'Svelte 5 multi-line derived rune' },
  { label: '$effect', type: 'function', apply: '$effect(() => {})', info: 'Svelte 5 side-effect rune' },
  { label: '$props', type: 'function', apply: '$props()', info: 'Svelte 5 component props rune' },
  { label: '$bindable', type: 'function', apply: '$bindable()', info: 'Svelte 5 two-way bindable prop rune' },
  { label: '$inspect', type: 'function', apply: '$inspect()', info: 'Svelte 5 reactive debug inspector rune' },

  // Tauri 2 IPC & Desktop Bridge
  { label: 'window.__TAURI_INTERNALS__.invoke', type: 'function', apply: 'window.__TAURI_INTERNALS__.invoke("")', info: 'Invoke Tauri 2 Rust command' }
];

export const CSS_MODERN_COMPLETIONS: Completion[] = [
  { label: 'display: flex', type: 'property', apply: 'display: flex;', info: 'Enable Flexbox layout' },
  { label: 'display: grid', type: 'property', apply: 'display: grid;', info: 'Enable CSS Grid layout' },
  { label: 'grid-template-columns', type: 'property', apply: 'grid-template-columns: repeat(3, 1fr);', info: 'Define Grid columns' },
  { label: 'grid-template-columns: subgrid', type: 'property', apply: 'grid-template-columns: subgrid;', info: 'Align nested grid tracks to parent grid' },
  { label: 'box-sizing: border-box', type: 'property', apply: 'box-sizing: border-box;', info: 'Include padding and border inside width/height' },
  { label: 'justify-content: space-between', type: 'property', apply: 'justify-content: space-between;', info: 'Distribute flex/grid items' },
  { label: 'align-items: center', type: 'property', apply: 'align-items: center;', info: 'Center items on cross axis' },
  { label: 'aspect-ratio', type: 'property', apply: 'aspect-ratio: 16 / 9;', info: 'Lock intrinsic width/height ratio' },
  { label: 'container-type: inline-size', type: 'property', apply: 'container-type: inline-size;', info: 'Establish CSS container query context' },
  { label: '@container', type: 'keyword', apply: '@container (min-width: 480px) {\n  \n}', info: 'Style elements based on parent container width' },
  { label: '@layer', type: 'keyword', apply: '@layer base, components, utilities;', info: 'Declare explicit CSS cascade layer order' },
  { label: ':has()', type: 'keyword', apply: ':has(> img)', info: 'Relational parent selector' },
  { label: 'oklch()', type: 'function', apply: 'oklch(0.65 0.18 250)', info: 'Perceptually uniform wide-gamut color' },
  { label: 'light-dark()', type: 'function', apply: 'light-dark(#0f172a, #f8fafc)', info: 'Automatic light/dark scheme color' },
  { label: 'cubic-bezier', type: 'function', apply: 'cubic-bezier(0.22, 1, 0.36, 1)', info: 'Custom easing curve' },
  { label: '@keyframes', type: 'keyword', apply: '@keyframes fadeIn {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}', info: 'Define CSS keyframe animation' },
  { label: '@media (prefers-reduced-motion: reduce)', type: 'keyword', apply: '@media (prefers-reduced-motion: reduce) {\n  \n}', info: 'Respect user reduced-motion preference' },
  { label: 'clamp', type: 'function', apply: 'clamp(1rem, 2vw, 2rem)', info: 'Fluid responsive value' },
  { label: 'var(--)', type: 'function', apply: 'var(--accent)', info: 'Reference a CSS custom property' }
];

export const HTML_TAILWIND_SVELTE_COMPLETIONS: Completion[] = [
  // Common Tailwind Layout & Spacing Utilities
  { label: 'flex items-center justify-between', type: 'keyword', info: 'Tailwind horizontal flex row' },
  { label: 'grid grid-cols-1 md:grid-cols-3 gap-4', type: 'keyword', info: 'Tailwind responsive 3-column grid' },
  { label: 'rounded-2xl border p-6 shadow-sm', type: 'keyword', info: 'Tailwind card container' },
  { label: 'dark:bg-slate-900 dark:text-white', type: 'keyword', info: 'Tailwind dark mode variant' },
  { label: 'transition-colors duration-200', type: 'keyword', info: 'Tailwind smooth color transition' },

  // Svelte 5 Template Blocks, Runes & Directives
  { label: '{#if }...{/if}', type: 'keyword', apply: '{#if condition}\n  \n{/if}', info: 'Svelte conditional block' },
  { label: '{#each }...{/each}', type: 'keyword', apply: '{#each items as item (item.id)}\n  \n{/each}', info: 'Svelte keyed each loop' },
  { label: '{#await }...{/await}', type: 'keyword', apply: '{#await promise}\n  <p>Loading...</p>\n{:then value}\n  \n{/await}', info: 'Svelte async await block' },
  { label: '{#snippet }...{/snippet}', type: 'keyword', apply: '{#snippet name(arg)}\n  \n{/snippet}', info: 'Svelte 5 reusable markup snippet' },
  { label: '{@render }', type: 'keyword', apply: '{@render name()}', info: 'Invoke a Svelte 5 snippet' },
  { label: 'bind:value={}', type: 'keyword', apply: 'bind:value={}', info: 'Two-way input value binding in Svelte' },
  { label: 'class:active={}', type: 'keyword', apply: 'class:active={}', info: 'Toggle a CSS class conditionally in Svelte' },
  { label: 'style:color={}', type: 'keyword', apply: 'style:color={}', info: 'Bind an inline CSS property in Svelte' },
  { label: 'transition:fade', type: 'keyword', apply: 'transition:fade={{ duration: 200 }}', info: 'Svelte enter/exit fade transition' },
  { label: 'onclick={() => {}}', type: 'keyword', apply: 'onclick={() => {}}', info: 'Svelte 5 click event handler' },
  { label: '$state()', type: 'function', apply: '$state()', info: 'Svelte 5 reactive state rune' },
  { label: '$derived()', type: 'function', apply: '$derived()', info: 'Svelte 5 derived state rune' },
  { label: '$derived.by()', type: 'function', apply: '$derived.by(() => {})', info: 'Svelte 5 multi-line derived rune' },
  { label: '$effect()', type: 'function', apply: '$effect(() => {})', info: 'Svelte 5 side-effect rune' },
  { label: '$props()', type: 'function', apply: '$props()', info: 'Svelte 5 component props rune' },
  { label: '$bindable()', type: 'function', apply: '$bindable()', info: 'Svelte 5 two-way bindable prop rune' }
];

export const TS_TYPE_COMPLETIONS: Completion[] = [
  { label: 'interface', type: 'keyword', apply: 'interface Name {\n  \n}', info: 'Declare a TypeScript interface' },
  { label: 'type', type: 'keyword', apply: 'type Name = ', info: 'Declare a TypeScript type alias' },
  { label: 'enum', type: 'keyword', apply: 'enum Name {\n  \n}', info: 'Declare a TypeScript enum' },
  { label: 'readonly', type: 'keyword', info: 'Mark property or tuple as read-only' },
  { label: 'keyof', type: 'keyword', info: 'Union of property keys of a type' },
  { label: 'Record<K, V>', type: 'type', apply: 'Record<string, unknown>', info: 'Object map with key and value types' },
  { label: 'Partial<T>', type: 'type', apply: 'Partial<>', info: 'Make all properties optional' },
  { label: 'Required<T>', type: 'type', apply: 'Required<>', info: 'Make all properties required' },
  { label: 'Pick<T, K>', type: 'type', apply: 'Pick<, >', info: 'Pick a subset of properties' },
  { label: 'Omit<T, K>', type: 'type', apply: 'Omit<, >', info: 'Omit a subset of properties' },
  { label: 'Readonly<T>', type: 'type', apply: 'Readonly<>', info: 'Make all properties read-only' },
  { label: 'Promise<T>', type: 'type', apply: 'Promise<>', info: 'Typed asynchronous Promise result' },
  { label: 'Array<T>', type: 'type', apply: 'Array<>', info: 'Generic array type' },
  { label: 'unknown', type: 'type', info: 'Type-safe top type' },
  { label: 'never', type: 'type', info: 'Bottom type for unreachable values' },
  { label: 'as const', type: 'keyword', info: 'Narrow literal values to readonly constants' },
  { label: 'satisfies', type: 'keyword', info: 'Validate type without widening inference' }
];

export const SQL_COMPLETIONS: Completion[] = [
  { label: 'SELECT', type: 'keyword', apply: 'SELECT ', info: 'Project specific columns from a table' },
  { label: 'FROM', type: 'keyword', apply: 'FROM ', info: 'Specify the source table' },
  { label: 'WHERE', type: 'keyword', apply: 'WHERE ', info: 'Filter rows before grouping and sorting' },
  { label: 'LEFT JOIN', type: 'keyword', apply: 'LEFT JOIN orders o ON o.user_id = u.id', info: 'Keep all rows from left table with matching right rows' },
  { label: 'INNER JOIN', type: 'keyword', apply: 'INNER JOIN ', info: 'Return only rows matching both tables' },
  { label: 'GROUP BY', type: 'keyword', apply: 'GROUP BY ', info: 'Group rows for aggregate functions' },
  { label: 'ORDER BY', type: 'keyword', apply: 'ORDER BY ', info: 'Sort result rows (ASC or DESC)' },
  { label: 'LIMIT', type: 'keyword', apply: 'LIMIT ', info: 'Restrict maximum number of returned rows' },
  { label: 'COUNT()', type: 'function', apply: 'COUNT()', info: 'Count non-null values or rows' },
  { label: 'SUM()', type: 'function', apply: 'SUM()', info: 'Sum numeric column values per group' },
  { label: 'COALESCE()', type: 'function', apply: 'COALESCE(, 0)', info: 'Return first non-null value' },
  { label: 'AS', type: 'keyword', apply: 'AS ', info: 'Alias a column or table' },
  { label: 'ASC', type: 'keyword', info: 'Sort ascending' },
  { label: 'DESC', type: 'keyword', info: 'Sort descending' },
  { label: 'IS NULL', type: 'keyword', info: 'Check for SQL NULL value' },
  { label: 'IS NOT NULL', type: 'keyword', info: 'Check for non-NULL SQL value' },
  { label: 'EXPLAIN', type: 'keyword', apply: 'EXPLAIN SELECT ', info: 'Inspect index scan vs full table scan query plan' },
  { label: 'UPDATE', type: 'keyword', apply: 'UPDATE  SET  WHERE ', info: 'Update matching rows' },
  { label: 'DELETE FROM', type: 'keyword', apply: 'DELETE FROM  WHERE ', info: 'Delete matching rows' }
];

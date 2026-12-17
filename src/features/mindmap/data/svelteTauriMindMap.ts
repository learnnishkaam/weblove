import type { MindMapConfig } from '../mindMap';

export const SVELTE_TAURI_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'svelte_tauri',
  rootTitle: 'Svelte 5, Tauri 2 & Production Release',
  title: 'Svelte 5 Runes, Templates, Tauri 2 IPC & Release Mind Map',
  buttonLabel: 'App Map',
  shortLabel: 'App Map',
  tooltip: 'Complete Svelte 5 runes, template blocks, directives, Tauri 2 IPC/capabilities, and CI/CD reference map',
  detailSectionLabel: 'Runes, Directives & Architecture',
  theme: {
    accent: '#FF3E00',
    accentBorder: '#CC3200',
    codeBg: '#FFF7ED',
    codeText: '#7C2D12',
    codeBorder: '#FDBA74',
    palette: ['#FF3E00', '#EA580C', '#D97706', '#0891B2', '#4F46E5']
  },
  categories: [
    {
      id: 'svelte5_runes',
      title: 'Svelte 5 Runes (Compile-Time Signals)',
      color: '#FF3E00',
      description: 'Fine-grained reactivity compiled directly to targeted DOM updates with zero Virtual DOM.',
      items: [
        {
          key: '$state / $state.raw / $state.snapshot',
          label: 'Reactive State Signals',
          summary: 'Declare reactive variables and deep-proxied objects/arrays that trigger fine-grained DOM updates.',
          details: [
            { name: 'let x = $state(init)', values: 'deep proxy', note: 'Direct mutations like items.push(...) or item.done = true notify dependents automatically' },
            { name: '$state.raw(bigList)', values: 'shallow signal', note: 'Avoids deep proxy overhead for huge immutable arrays (updates only on reassignment)' },
            { name: '$state.snapshot(obj)', values: 'plain clone', note: 'Extracts a plain non-proxied copy before structuredClone(), postMessage(), or invoke()' }
          ],
          example: 'let count = $state(0);\nlet items = $state([{ id: 1, done: false }]);\nitems[0].done = true;'
        },
        {
          key: '$derived / $derived.by',
          label: 'Pure Computed Values',
          summary: 'Lazily recomputed values that automatically track any $state signals read inside them.',
          details: [
            { name: 'let doubled = $derived(count * 2)', values: 'single expression', note: 'Prefer $derived over syncing state inside $effect()' },
            { name: '$derived.by(() => { ... })', values: 'multi-step block', note: 'Use when computation requires loops, accumulators, or early returns' }
          ],
          example: 'let total = $derived.by(() => items.reduce((sum, i) => sum + i.price, 0));'
        },
        {
          key: '$effect / $effect.pre / $inspect',
          label: 'Side Effects, Cleanup & Debugging',
          summary: 'Synchronize with external systems (timers, localStorage, canvas, subscriptions) and always return teardown.',
          details: [
            { name: '$effect(() => { ...; return cleanup; })', values: 'post-DOM sync', note: 'Runs after DOM updates; cleanup runs before re-run and on component destroy' },
            { name: '$effect.pre(() => ...)', values: 'before DOM update', note: 'Useful for measuring scroll positions right before DOM mutation' },
            { name: '$inspect(value)', values: 'dev-only logger', note: 'Logs reactive changes in development; stripped automatically in production builds' }
          ],
          example: '$effect(() => {\n  const id = setInterval(tick, delay);\n  return () => clearInterval(id);\n});'
        },
        {
          key: '$props / $bindable',
          label: 'Component Inputs & Opt-In Two-Way Binding',
          summary: 'Props flow strictly one way by default unless a child explicitly opts in with $bindable().',
          details: [
            { name: 'let { title, badge = "New", ...rest } = $props()', values: 'typed destructuring', note: 'Supports default values and rest props forwarding' },
            { name: 'let { value = $bindable("") } = $props()', values: 'two-way prop', note: 'Allows parent to write <CustomInput bind:value={query} /> safely' }
          ],
          example: 'interface Props { value?: string; label: string; }\nlet { value = $bindable(""), label }: Props = $props();'
        }
      ]
    },
    {
      id: 'svelte5_templates',
      title: 'Template Blocks & Snippets',
      color: '#EA580C',
      description: 'Declarative branching, keyed loops, async Promise blocks, and parameterized reusable markup.',
      items: [
        {
          key: '{#if} / {:else if} / {:else}',
          label: 'Conditional Mounting',
          summary: 'Mounts only the active branch into the DOM and cleanly tears down inactive branches.',
          details: [
            { name: '{#if cond} ... {/if}', values: 'DOM mount/unmount', note: 'Runs transitions and cleans up child effects automatically on branch switch' },
            { name: '{#key expr} ... {/key}', values: 'force remount', note: 'Destroys and recreates inner block whenever expr changes (retriggers transitions)' }
          ],
          example: '{#if isLoggedIn}\n  <p>Welcome back!</p>\n{:else}\n  <button onclick={login}>Sign in</button>\n{/if}'
        },
        {
          key: '{#each items as item (item.id)}',
          label: 'Keyed List Rendering',
          summary: 'Stable unique keys let Svelte preserve DOM identity, input focus, and animations across reorders.',
          details: [
            { name: '(item.id) key', values: 'unique primitive', note: 'Always key mutable/sortable lists by stable ID rather than array index' },
            { name: '{:else} fallback', values: 'empty state', note: 'Renders automatically when the array is empty' }
          ],
          example: '{#each tasks as task (task.id)}\n  <li>{task.title}</li>\n{:else}\n  <li>No tasks yet.</li>\n{/each}'
        },
        {
          key: '{#await} & {#snippet} / {@render}',
          label: 'Async Blocks & Reusable Markup',
          summary: 'Handle Promise states declaratively and share local parameterized markup without extra files.',
          details: [
            { name: '{#await p} ... {:then data} ... {:catch err} {/await}', values: '3 Promise states', note: 'Keeps loading, resolved data, and error fallback in one readable block' },
            { name: '{#snippet badge(text)} ... {/snippet}', values: 'reusable chunk', note: 'Invoke with {@render badge("New")} or pass snippets as props to child components' },
            { name: '{@const x = ...} / {@html str}', values: 'local var / raw HTML', note: 'Sanitize any untrusted string before {@html} to prevent XSS' }
          ],
          example: '{#snippet chip(label)}<span class="chip">{label}</span>{/snippet}\n{@render chip("Svelte 5")}'
        }
      ]
    },
    {
      id: 'svelte5_directives',
      title: 'Events, Bindings, Directives & Motion',
      color: '#D97706',
      description: 'Standard HTML event attributes, reactive bindings, class/style toggles, actions, and transitions.',
      items: [
        {
          key: 'onclick & bind:*',
          label: 'Events & Two-Way Element Bindings',
          summary: 'Events use standard HTML attributes (onclick, oninput, onsubmit); bind:* syncs DOM state to $state.',
          details: [
            { name: 'onclick / oninput / onkeydown', values: 'plain attributes', note: 'No legacy on: colon syntax needed in Svelte 5' },
            { name: 'bind:value / bind:checked / bind:group', values: 'form controls', note: 'Synchronizes text inputs, checkboxes, and radio/checkbox groups' },
            { name: 'bind:this={el}', values: 'DOM element ref', note: 'Captures direct DOM node reference for focus(), canvas, or observers' }
          ],
          example: '<input bind:value={query} placeholder="Search..." />\n<button type="button" onclick={() => (query = "")}>Clear</button>'
        },
        {
          key: 'class: / style: / use: / transition:',
          label: 'Styling Directives, Actions & Transitions',
          summary: 'Toggle classes, bind inline CSS properties, attach DOM actions, and animate enter/exit cleanly.',
          details: [
            { name: 'class:active={cond} / style:color={val}', values: 'surgical toggles', note: 'Updates one class or CSS property without clobbering static classes' },
            { name: 'transition:fade / fly / slide / scale', values: 'svelte/transition', note: 'Animates mount/unmount inside {#if}; set duration: 0 for prefers-reduced-motion' },
            { name: 'use:action={param} & <style>', values: 'DOM lifecycle & scoped CSS', note: '<style> scopes selectors automatically to the current component (:global() opts out)' }
          ],
          example: '<div class:active={open} transition:fade={{ duration: 200 }}>Notice</div>'
        }
      ]
    },
    {
      id: 'tauri2_native',
      title: 'Tauri 2 Native Desktop & IPC Security',
      color: '#0891B2',
      description: 'Lightweight native desktop apps combining Svelte WebView UI with Rust IPC commands and strict capabilities.',
      items: [
        {
          key: 'invoke() & #[tauri::command]',
          label: 'Frontend <-> Rust IPC Bridge',
          summary: 'Call strongly typed Rust backend commands asynchronously over JSON-serialized IPC.',
          details: [
            { name: 'invoke<T>("cmd", { arg })', values: '@tauri-apps/api/core', note: 'Returns a Promise resolving to Rust Ok(T) or rejecting with Err(E)' },
            { name: '#[tauri::command] + tauri::State', values: 'Rust backend', note: 'Register handlers in .invoke_handler(tauri::generate_handler![...])' },
            { name: 'listen() / emit()', values: 'event bus', note: 'Stream progress updates or native OS events (like zoom/updater) to the WebView' }
          ],
          example: 'const saved = await invoke<boolean>("save_note", { path, body });'
        },
        {
          key: 'Capabilities & Path Security',
          label: 'Least-Privilege Permissions',
          summary: 'Tauri 2 denies OS access by default; grant only narrow scoped permissions in capabilities JSON.',
          details: [
            { name: 'src-tauri/capabilities/*.json', values: 'allowlist scopes', note: 'Scope filesystem access to $APPDATA/** rather than global filesystem' },
            { name: 'Path Traversal Defense', values: 'canonicalize + prefix check', note: 'Reject ".." segments and enforce trailing directory separator boundaries' },
            { name: 'Native Plugins', values: 'dialog, fs, shell, updater, window', note: 'Keep shell/open URLs validated against https:// allowlists' }
          ],
          example: '{ "identifier": "main-capability", "windows": ["main"], "permissions": ["core:default"] }'
        }
      ]
    },
    {
      id: 'release_workflow',
      title: 'Production Engineering & Shipping',
      color: '#4F46E5',
      description: 'CI quality gates, semantic versioning, offline hygiene, and Web + Linux Flatpak co-shipping.',
      items: [
        {
          key: 'CI Gates & SemVer Releases',
          label: 'Lint, Typecheck, Test & Bundle',
          summary: 'Automate verification before every release so broken code never ships to users.',
          details: [
            { name: 'Quality Pipeline', values: 'oxlint -> svelte-check -> vitest -> vite build', note: 'Zero warnings/errors required before packaging' },
            { name: 'SemVer (MAJOR.MINOR.PATCH)', values: 'v0.2.1', note: 'Bump PATCH for fixes, MINOR for features, MAJOR for breaking changes' },
            { name: 'Web + Flatpak Co-Build', values: 'npm run flatpak:build', note: 'Verify dist/ Web bundle alongside Linux GNOME Flatpak .flatpak artifact' }
          ],
          example: 'npm run lint && npx svelte-check --threshold warning && npm test && npm run flatpak:build'
        }
      ]
    }
  ]
};

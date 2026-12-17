import { defineConfig, type Plugin } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import esbuild from 'esbuild';

const VIRTUAL_SVELTE_RUNTIME_ID = 'virtual:svelte-preview-runtime';
const RESOLVED_VIRTUAL_SVELTE_RUNTIME_ID = `\0${VIRTUAL_SVELTE_RUNTIME_ID}`;

function sveltePreviewRuntimePlugin(): Plugin {
  let cachedRuntimeCode: string | null = null;

  return {
    name: 'weblove-svelte-preview-runtime',
    resolveId(id) {
      if (id === VIRTUAL_SVELTE_RUNTIME_ID) {
        return RESOLVED_VIRTUAL_SVELTE_RUNTIME_ID;
      }

      return null;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_SVELTE_RUNTIME_ID) return null;

      if (cachedRuntimeCode === null) {
        const entry = [
          'import "svelte/internal/init-operations";',
          'import "svelte/internal/disclose-version";',
          'import * as svelte from "svelte";',
          'import * as client from "svelte/internal/client";',
          'import * as transition from "svelte/transition";',
          'import * as easing from "svelte/easing";',
          'import * as motion from "svelte/motion";',
          'import * as reactivity from "svelte/reactivity";',
          'window.__SVELTE_RT__ = { svelte, client, transition, easing, motion, reactivity };'
        ].join('\n');

        const result = esbuild.buildSync({
          stdin: { contents: entry, resolveDir: process.cwd(), loader: 'js' },
          bundle: true,
          format: 'iife',
          minify: true,
          write: false,
          conditions: ['browser', 'default', 'import']
        });

        cachedRuntimeCode = result.outputFiles[0]?.text ?? '';
      }

      return `export default ${JSON.stringify(cachedRuntimeCode)};`;
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [svelte(), sveltePreviewRuntimePlugin()],
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id === RESOLVED_VIRTUAL_SVELTE_RUNTIME_ID) {
            return 'svelte-preview-runtime';
          }

          if (id.includes('node_modules/@codemirror') || id.includes('node_modules/codemirror')) {
            return 'codemirror';
          }

          if (id.includes('node_modules/@lucide/svelte')) {
            return 'lucide-icons';
          }

          if (id.includes('node_modules/svelte')) {
            return 'svelte-vendor';
          }
        }
      }
    }
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
  server: {
    port: 5173,
    host: true,
  },
});

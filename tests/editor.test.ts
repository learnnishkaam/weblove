import { describe, it, expect } from 'vitest';
import { EditorSelection, EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { CompletionContext, completeFromList } from '@codemirror/autocomplete';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript, javascriptLanguage } from '@codemirror/lang-javascript';
import {
  extractOpenTagName,
  shouldAutoCloseTag,
  wrapSelectionWithTag,
  wrapJsSelection,
  colorSwatchPlugin
} from '../src/features/studio/editor/editorEnhancements';
import {
  JS_WEB_API_COMPLETIONS,
  CSS_MODERN_COMPLETIONS,
  HTML_TAILWIND_SVELTE_COMPLETIONS
} from '../src/features/studio/editor/editorCompletions';
import { formatCode } from '../src/lib/formatter';

describe('CodeMirror Editor Enhancements, IntelliSense & Formatter', () => {
  describe('Smart HTML Auto-Close, Tag Wrapping & Color Swatches', () => {
    it('extracts opening tag names while ignoring closing, self-closing, and void tags', () => {
      expect(extractOpenTagName('<strong')).toBe('strong');
      expect(extractOpenTagName('  <div class="card"')).toBe('div');
      expect(extractOpenTagName('</strong')).toBeNull();
      expect(extractOpenTagName('<img src="a.png" /')).toBeNull();
      expect(extractOpenTagName('<br')).toBeNull();
    });

    it('skips auto-closing when cursor is directly before existing text', () => {
      expect(shouldAutoCloseTag('hello world')).toBe(false);
      expect(shouldAutoCloseTag('text')).toBe(false);
      expect(shouldAutoCloseTag('')).toBe(true);
      expect(shouldAutoCloseTag('   ')).toBe(true);
      expect(shouldAutoCloseTag('</div>')).toBe(true);
    });

    it('wraps selected text in <span>...</span> with synchronized multi-cursor tag editing', () => {
      const state = EditorState.create({
        doc: 'hello world',
        selection: EditorSelection.range(0, 5),
        extensions: [EditorState.allowMultipleSelections.of(true)]
      });

      const view = new EditorView({ state });
      expect(wrapSelectionWithTag(view)).toBe(true);
      expect(view.state.doc.toString()).toBe('<span>hello</span> world');
      expect(view.state.selection.ranges).toHaveLength(2);

      view.dispatch(view.state.replaceSelection('strong'));
      expect(view.state.doc.toString()).toBe('<strong>hello</strong> world');
      view.destroy();
    });

    it('wraps single-line JS selection in console.log() and multi-line in try/catch', () => {
      const single = new EditorView({
        state: EditorState.create({ doc: 'user.name', selection: EditorSelection.range(0, 9) })
      });

      expect(wrapJsSelection(single)).toBe(true);
      expect(single.state.doc.toString()).toBe('console.log(user.name)');
      single.destroy();

      const multi = new EditorView({
        state: EditorState.create({ doc: 'const a = 1;\nfetchData();', selection: EditorSelection.range(0, 25) })
      });

      expect(wrapJsSelection(multi)).toBe(true);
      expect(multi.state.doc.toString()).toContain('try {');
      expect(multi.state.doc.toString()).toContain('catch (err)');
      multi.destroy();
    });

    it('decorates CSS color literals with inline swatch widgets', () => {
      const view = new EditorView({
        state: EditorState.create({
          doc: '.btn { color: #E34F26; background: rgb(15, 23, 42); }',
          extensions: [colorSwatchPlugin]
        })
      });

      expect(view.plugin(colorSwatchPlugin)?.decorations.size).toBe(2);
      view.destroy();
    });
  });

  describe('IntelliSense Completions', () => {
    it('provides JS Web API completions for common prefixes and modern APIs', async () => {
      const state = EditorState.create({
        doc: 'docu',
        extensions: [
          javascript(),
          javascriptLanguage.data.of({ autocomplete: completeFromList(JS_WEB_API_COMPLETIONS) })
        ]
      });

      const ctx = new CompletionContext(state, 4, true);
      const result = await completeFromList(JS_WEB_API_COMPLETIONS)(ctx);
      expect(result).not.toBeNull();
      const matched = result?.options.map((o) => o.label) ?? [];
      expect(matched).toContain('document');
      expect(matched).toContain('document.querySelector');

      const labels = JS_WEB_API_COMPLETIONS.map((c) => c.label);
      expect(labels).toContain('console.log');
      expect(labels).toContain('fetch');
      expect(labels).toContain('localStorage.getItem');
      expect(labels).toContain('addEventListener');
      expect(labels).toContain('Promise.all');
      expect(labels).toContain('crypto.subtle.digest');
      expect(labels).toContain('indexedDB.open');
      expect(labels).toContain('requestAnimationFrame');
      expect(labels).toContain('$state');
      expect(labels).toContain('$derived');
      expect(labels).toContain('window.__TAURI_INTERNALS__.invoke');
      expect(labels).toContain('console.table');
      expect(labels).toContain('getContext');
      expect(labels).toContain('dataTransfer.setData');
      expect(labels).toContain('TextEncoder');
      expect(labels).toContain('crypto.subtle.deriveKey');
      expect(labels).toContain('new Response');
      expect(labels).toContain('structuredClone');
    });

    it('includes CSS, Tailwind, Svelte template completions, and mounts HTML/CSS extensions cleanly', () => {
      const cssLabels = CSS_MODERN_COMPLETIONS.map((c) => c.label);
      const htmlLabels = HTML_TAILWIND_SVELTE_COMPLETIONS.map((c) => c.label);

      expect(cssLabels).toContain('display: grid');
      expect(cssLabels).toContain('grid-template-columns: subgrid');
      expect(cssLabels).toContain('@container');
      expect(cssLabels).toContain(':has()');
      expect(cssLabels).toContain('oklch()');
      expect(cssLabels).toContain('@keyframes');
      expect(cssLabels).toContain('@media (prefers-reduced-motion: reduce)');
      expect(htmlLabels).toContain('dark:bg-slate-900 dark:text-white');
      expect(htmlLabels).toContain('{#each }...{/each}');
      expect(htmlLabels).toContain('{#snippet }...{/snippet}');
      expect(htmlLabels).toContain('bind:value={}');
      expect(htmlLabels).toContain('$state()');

      const htmlState = EditorState.create({
        doc: '<div',
        extensions: [html({ autoCloseTags: true, matchClosingTags: true })]
      });

      const cssState = EditorState.create({ doc: 'body { dis', extensions: [css()] });

      expect(htmlState.doc.toString()).toBe('<div');
      expect(cssState.doc.toString()).toBe('body { dis');
    });
  });

  describe('Code Formatter (formatCode)', () => {
    it('formats HTML, CSS, and JS cleanly and preserves empty or whitespace-only inputs', () => {
      expect(formatCode('<div><h1>Hello</h1><p>World</p></div>', 'html')).toBe(
        '<div>\n  <h1>Hello</h1>\n  <p>World</p>\n</div>\n'
      );
      expect(formatCode('.card{color:red;padding:8px;}', 'css')).toBe(
        '.card {\n  color:red;\n  padding:8px;\n}\n'
      );
      expect(formatCode('function greet() {\nconst x = 1;\nreturn x;\n}', 'js')).toBe(
        'function greet() {\n  const x = 1;\n  return x;\n}\n'
      );
      expect(formatCode('', 'html')).toBe('');
      expect(formatCode('   ', 'css')).toBe('   ');
    });
  });
});

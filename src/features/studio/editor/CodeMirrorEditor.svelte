<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, basicSetup } from 'codemirror';
  import { keymap } from '@codemirror/view';
  import { EditorState, Prec } from '@codemirror/state';
  import { indentWithTab, moveLineUp, moveLineDown, copyLineDown, toggleComment } from '@codemirror/commands';
  import { highlightSelectionMatches } from '@codemirror/search';
  import { html, htmlLanguage } from '@codemirror/lang-html';
  import { css, cssLanguage } from '@codemirror/lang-css';
  import { javascript, javascriptLanguage } from '@codemirror/lang-javascript';
  import { autocompletion, completeFromList } from '@codemirror/autocomplete';
  import { linter, lintGutter, type Diagnostic } from '@codemirror/lint';
  import {
    JS_WEB_API_COMPLETIONS,
    TS_TYPE_COMPLETIONS,
    CSS_MODERN_COMPLETIONS,
    HTML_TAILWIND_SVELTE_COMPLETIONS,
    SQL_COMPLETIONS
  } from './editorCompletions';
  import { validateHtmlSyntax, validateCssSyntax } from '../../../lib/validator/htmlSyntax';
  import { getJsDiagnostics } from '../../../lib/validator/jsSyntax';
  import { getTypeScriptDiagnostics } from '../../../lib/validator/tsCompiler';
  import { getSvelteDiagnostics, isSvelteComponentSource } from '../../../lib/validator/svelteRuntime';
  import { getSqlDiagnostics } from '../../../lib/validator/sqlEngine';
  import {
    smartAutoCloseTags,
    wrapSelectionWithTag,
    wrapJsSelection,
    colorSwatchPlugin
  } from './editorEnhancements';

  interface CodeMirrorEditorProps {
    code: string;
    language: 'html' | 'css' | 'js' | 'ts' | 'svelte' | 'sql';
    onChange?: (val: string) => void;
    onRun?: () => void;
    onPreview?: () => void;
    onHint?: () => void;
    onNext?: () => void;
    onPrev?: () => void;
    onShortcuts?: () => void;
  }

  let {
    code = '',
    language = 'html',
    onChange = (_val: string) => {},
    onRun = () => {},
    onPreview = () => {},
    onHint = () => {},
    onNext = () => {},
    onPrev = () => {},
    onShortcuts = () => {}
  }: CodeMirrorEditorProps = $props();

  let editorElement: HTMLDivElement | null = $state(null);
  let view: EditorView | null = null;

  function messageToLineDiagnostic(view: EditorView, message: string | null): Diagnostic[] {
    if (!message) return [];

    const doc = view.state.doc;
    const match = message.match(/Line (\d+), Col (\d+)/);

    if (match) {
      const lineNum = Math.max(1, Math.min(Number(match[1]), doc.lines));
      const line = doc.line(lineNum);
      const colOffset = Math.max(0, Number(match[2]) - 1);
      const from = Math.min(line.from + colOffset, doc.length);
      const to = Math.min(Math.max(from + 1, line.to), doc.length);

      return [{ from, to, severity: 'error', message }];
    }

    return doc.length > 0 ? [{ from: 0, to: Math.min(1, doc.length), severity: 'error', message }] : [];
  }

  function createLanguageLinter(lang: string) {
    return linter(
      (view) => {
        const source = view.state.doc.toString();

        if (!source.trim()) return [];

        if (lang === 'svelte' || (lang === 'html' && isSvelteComponentSource(source))) {
          return getSvelteDiagnostics(source).map((d) => ({
            from: d.from,
            to: d.to,
            severity: 'error',
            message: d.message
          }));
        }

        if (lang === 'html') return messageToLineDiagnostic(view, validateHtmlSyntax(source));

        if (lang === 'css') return messageToLineDiagnostic(view, validateCssSyntax(source));

        if (lang === 'js') {
          return getJsDiagnostics(source).map((d) => ({
            from: d.from,
            to: d.to,
            severity: 'error',
            message: d.message
          }));
        }

        if (lang === 'ts') {
          return getTypeScriptDiagnostics(source).map((d) => ({
            from: d.from,
            to: d.to,
            severity: 'error',
            message: d.message
          }));
        }

        if (lang === 'sql') {
          return getSqlDiagnostics(source).map((d) => ({
            from: d.from,
            to: d.to,
            severity: 'error',
            message: d.message
          }));
        }

        return [];
      },
      { delay: 350 }
    );
  }

  function getLangExtension(lang: string) {
    const lintExtensions = [lintGutter(), createLanguageLinter(lang)];

    if (lang === 'css') {
      return [
        css(),
        cssLanguage.data.of({
          autocomplete: completeFromList(CSS_MODERN_COMPLETIONS)
        }),
        colorSwatchPlugin,
        ...lintExtensions
      ];
    }

    if (lang === 'js' || lang === 'ts') {
      const completions =
        lang === 'ts' ? [...JS_WEB_API_COMPLETIONS, ...TS_TYPE_COMPLETIONS] : JS_WEB_API_COMPLETIONS;

      return [
        javascript({ typescript: lang === 'ts' }),
        javascriptLanguage.data.of({
          autocomplete: completeFromList(completions)
        }),
        ...lintExtensions
      ];
    }

    if (lang === 'sql') {
      return [
        EditorState.languageData.of(() => [{ autocomplete: completeFromList(SQL_COMPLETIONS) }]),
        ...lintExtensions
      ];
    }

    if (lang === 'svelte') {
      return [
        html({ autoCloseTags: false, matchClosingTags: true }),
        htmlLanguage.data.of({
          autocomplete: completeFromList(HTML_TAILWIND_SVELTE_COMPLETIONS)
        }),
        javascriptLanguage.data.of({
          autocomplete: completeFromList(JS_WEB_API_COMPLETIONS)
        }),
        smartAutoCloseTags,
        colorSwatchPlugin,
        ...lintExtensions
      ];
    }

    return [
      html({ autoCloseTags: false, matchClosingTags: true }),
      htmlLanguage.data.of({
        autocomplete: completeFromList(HTML_TAILWIND_SVELTE_COMPLETIONS)
      }),
      smartAutoCloseTags,
      colorSwatchPlugin,
      ...lintExtensions
    ];
  }

  function createEditor() {
    if (!editorElement) return;

    if (view) {
      view.destroy();
      view = null;
    }

    const customTheme = EditorView.theme({
      '&': {
        height: '100%',
        fontSize: 'inherit',
        fontFamily: "'JetBrains Mono', monospace",
      },
      '.cm-scroller': {
        overflow: 'auto',
      },
      '.cm-content': {
        padding: '12px 0',
      },
      '&.cm-focused': {
        outline: 'none',
      },
    });

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        const val = update.state.doc.toString();
        onChange(val);
      }
    });

    // Custom studio keymap that works inside the editor
    const studioKeymap = Prec.highest(keymap.of([
      {
        key: 'Mod-Enter',
        run: () => {
          onRun();

          return true;
        }
      },
      {
        key: 'Shift-Enter',
        run: () => {
          onPreview();

          return true;
        }
      },
      {
        key: 'Alt-h',
        run: () => {
          onHint();

          return true;
        }
      },
      {
        key: 'Alt-H',
        run: () => {
          onHint();

          return true;
        }
      },
      {
        key: 'Alt-ArrowRight',
        run: () => {
          onNext();

          return true;
        }
      },
      {
        key: 'Alt-ArrowLeft',
        run: () => {
          onPrev();

          return true;
        }
      },
      {
        key: 'F1',
        run: () => {
          onShortcuts();

          return true;
        }
      },
      {
        key: 'Mod-/',
        run: () => {
          onShortcuts();

          return true;
        }
      },
      {
        key: 'Alt-w',
        run: (cmView) =>
          language === 'html' || language === 'svelte'
            ? wrapSelectionWithTag(cmView)
            : language === 'js' || language === 'ts'
              ? wrapJsSelection(cmView)
              : false
      },
      {
        key: 'Alt-W',
        run: (cmView) =>
          language === 'html' || language === 'svelte'
            ? wrapSelectionWithTag(cmView)
            : language === 'js' || language === 'ts'
              ? wrapJsSelection(cmView)
              : false
      },
      {
        key: 'Alt-/',
        run: toggleComment
      },
      {
        key: 'Alt-ArrowUp',
        run: moveLineUp
      },
      {
        key: 'Alt-ArrowDown',
        run: moveLineDown
      },
      {
        key: 'Shift-Alt-ArrowDown',
        run: copyLineDown
      },
      {
        key: 'Escape',
        run: (cmView) => {
          cmView.contentDOM.blur();

          return true;
        }
      }
    ]));

    const extensions = [
      studioKeymap,
      keymap.of([indentWithTab]),
      basicSetup,
      highlightSelectionMatches(),
      autocompletion({ activateOnTyping: true, maxRenderedOptions: 20 }),
      getLangExtension(language),
      customTheme,
      updateListener,
      EditorView.lineWrapping,
    ];

    const state = EditorState.create({
      doc: code,
      extensions,
    });

    view = new EditorView({
      state,
      parent: editorElement,
    });
  }

  let lastLanguage = '';

  $effect(() => {
    const targetCode = code ?? '';
    const targetLang = language;

    if (!editorElement) return;

    if (!view || lastLanguage !== targetLang) {
      lastLanguage = targetLang;
      createEditor();

      return;
    }

    const currentDoc = view.state.doc.toString();

    if (currentDoc !== targetCode) {
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: targetCode }
      });
    }
  });

  onMount(() => {
    if (!view) {
      lastLanguage = language;
      createEditor();
    }
  });

  onDestroy(() => {
    if (view) {
      view.destroy();
      view = null;
    }
  });
</script>

<div bind:this={editorElement} class="w-full h-full min-h-[280px] bg-white border-2 border-ink shadow-brutal-sm overflow-hidden"></div>

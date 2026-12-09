<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { openPreviewInBrowser } from '../../lib/updater';
  import { protectLoops } from '../../lib/loopProtector';
  import { transpileTypeScript } from '../../lib/validator/tsCompiler';
  import { compileTailwindCss } from '../../lib/validator/tailwindRuntime';
  import { extractDocumentTitle, normalizeConsoleLevel } from '../../lib/studioHelpers';
  import {
    Globe,
    RotateCcw,
    Lock,
    ExternalLink,
    Check,
    Monitor,
    Tablet,
    Smartphone,
    Terminal,
    Trash2,
    ChevronUp,
    ChevronDown
  } from '@lucide/svelte';

  interface BrowserPreviewProps {
    html?: string;
    css?: string;
    js?: string;
    targetHtml?: string;
    targetCss?: string;
    targetJs?: string;
    language?: 'js' | 'ts';
    defaultTitle?: string;
    refreshKey?: number;
    autoOpenConsole?: boolean;
  }

  let {
    html = '',
    css = '',
    js = '',
    targetHtml = '',
    targetCss = '',
    targetJs = '',
    language = 'js',
    defaultTitle = 'index.html',
    refreshKey = 0,
    autoOpenConsole = false
  }: BrowserPreviewProps = $props();

  type PreviewMode = 'user' | 'target';
  let previewMode = $state<PreviewMode>('user');
  let hasTargetPreview = $derived(
    Boolean((targetHtml && targetHtml.trim()) || (targetCss && targetCss.trim()))
  );

  type ViewportMode = 'responsive' | 'tablet' | 'mobile';

  const VIEWPORT_WIDTHS: Record<Exclude<ViewportMode, 'responsive'>, number> = {
    tablet: 768,
    mobile: 375
  };

  let viewport = $state<ViewportMode>('responsive');
  let isReloading = $state(false);
  let srcdocContent = $state('');
  let currentBlobUrl = $state<string | null>(null);
  let currentPreviewHtml = $state<string>('');
  let stageEl = $state<HTMLDivElement | null>(null);
  let stageWidth = $state(0);

  interface ConsoleEntry {
    id: number;
    level: 'log' | 'warn' | 'error' | 'info';
    text: string;
    timestamp: string;
  }

  let consoleEntries = $state<ConsoleEntry[]>([]);
  let isConsoleOpen = $state(false);
  let nextConsoleId = 1;
  let errorCount = $derived(consoleEntries.filter((e) => e.level === 'error').length);

  let targetWidth = $derived(viewport === 'responsive' ? 0 : VIEWPORT_WIDTHS[viewport]);

  let previewScale = $derived.by(() => {
    if (viewport === 'responsive' || !stageWidth || !targetWidth) return 1;
    const available = Math.max(200, stageWidth - 24);

    return Math.min(1, available / targetWidth);
  });

  // Extract <title> dynamically from user's HTML code
  let documentTitle: string = $derived(extractDocumentTitle(html));

  // Debounce timer for smooth updates while typing
  let debounceTimer: any = null;

  function buildFullDocument(h: string, c: string, j: string): string {
    const defaultStyles = `
      body {
        margin: 8px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        color: #1e293b;
        background-color: #ffffff;
      }
    `;

    const compiledCss = c ? compileTailwindCss(h || '', c) : '';
    const userStyles = compiledCss ? '<st' + 'yle id="user-styles">' + compiledCss + '</st' + 'yle>' : '';
    const baseStyles = '<st' + 'yle id="base-styles">' + defaultStyles + '</st' + 'yle>';
    const originHref = typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
      ? `<base href="${window.location.origin}/">`
      : '';
    const executableJs = j && language === 'ts' ? transpileTypeScript(j) : (j || '');
    const safeJs = protectLoops(executableJs);

    const modalShim = '<scr' + 'ipt>'
      + '(function(){'
      + 'function makeMemStore(){var d={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null;},setItem:function(k,v){d[String(k)]=String(v);},removeItem:function(k){delete d[String(k)];},clear:function(){d={};},key:function(i){return Object.keys(d)[i]||null;},get length(){return Object.keys(d).length;}};}'
      + 'try{void window.localStorage;}catch(_){try{Object.defineProperty(window,"localStorage",{value:makeMemStore()});}catch(__){}}'
      + 'try{void window.sessionStorage;}catch(_){try{Object.defineProperty(window,"sessionStorage",{value:makeMemStore()});}catch(__){}}'
      + '})();'
      + 'window.alert = function(m){console.log("[Preview alert]:", m);};'
      + 'window.confirm = function(){return false;};'
      + 'window.prompt = function(){return null;};'
      + '(function(){'
      + 'function fmt(a){try{if(a instanceof Error)return a.stack||a.message;if(typeof a==="object"&&a!==null)return JSON.stringify(a);return String(a);}catch(_){return String(a);}}'
      + '["log","warn","error","info"].forEach(function(lvl){'
      + 'var orig=console[lvl];'
      + 'console[lvl]=function(){'
      + 'var args=Array.prototype.slice.call(arguments).map(fmt).join(" ");'
      + 'try{window.parent.postMessage({source:"weblove-preview-console",level:lvl,text:args},"*");}catch(_){}'
      + 'if(orig)orig.apply(console,arguments);'
      + '};'
      + '});'
      + 'window.addEventListener("error",function(ev){'
      + 'if(ev.message==="Script error."&&!ev.lineno&&!ev.error)return;'
      + 'try{window.parent.postMessage({source:"weblove-preview-console",level:"error",text:(ev.message||"Runtime Error")+(ev.lineno?" (line "+ev.lineno+")":"")},"*");}catch(_){}'
      + '});'
      + 'window.addEventListener("unhandledrejection",function(ev){'
      + 'try{window.parent.postMessage({source:"weblove-preview-console",level:"error",text:"Unhandled Promise Rejection: "+fmt(ev.reason)},"*");}catch(_){}'
      + '});'
      + '})();'
      + '</scr' + 'ipt>';

    const scriptBlock = j ? '<scr' + 'ipt>try {\n' + safeJs + '\n} catch(e) { console.error("[Preview Error]:", e); }</scr' + 'ipt>' : '';

    // If user provided a complete document with <html> or <!DOCTYPE html>
    if (h && (h.includes('<html') || h.includes('<!DOCTYPE') || h.includes('<head'))) {
      let doc = h;
      const combinedHead = `${originHref}${baseStyles}${userStyles}${modalShim}`;

      if (doc.includes('</head>')) {
        doc = doc.replace('</head>', `${combinedHead}</head>`);
      } else if (doc.includes('<body')) {
        doc = doc.replace(/<body[^>]*>/i, `$&${combinedHead}`);
      } else {
        doc = `${combinedHead}${doc}`;
      }

      if (doc.includes('</body>')) {
        doc = doc.replace('</body>', `${scriptBlock}</body>`);
      } else {
        doc = `${doc}${scriptBlock}`;
      }

      return doc;
    }

    // Standard HTML5 document synthesis for partial markup snippets
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${originHref}
  ${documentTitle ? `<title>${documentTitle}</title>` : ''}
  ${baseStyles}
  ${userStyles}
  ${modalShim}
</head>
<body>
  ${h || ''}
  ${scriptBlock}
</body>
</html>`;
  }

  let lastRefreshKey = -1;
  let lastCompiledSignature = '';

  function runCompile(force = false) {
    const activeMode: PreviewMode = previewMode === 'target' && hasTargetPreview ? 'target' : 'user';
    const activeHtml = activeMode === 'target' ? targetHtml : html;
    const activeCss = activeMode === 'target' ? targetCss : css;
    const activeJs = activeMode === 'target' ? targetJs : js;
    const signature = `${activeMode}\0${activeHtml}\0${activeCss}\0${activeJs}\0${language}\0${refreshKey}`;

    if (!force && signature === lastCompiledSignature) {
      return;
    }

    lastCompiledSignature = signature;
    consoleEntries = [];
    const doc = buildFullDocument(activeHtml, activeCss, activeJs);
    currentPreviewHtml = doc;
    srcdocContent = `${doc}\n<!-- run:${refreshKey}:${activeMode} -->`;

    // Update Blob URL for high-capacity / cross-context playgrounds
    if (currentBlobUrl) {
      URL.revokeObjectURL(currentBlobUrl);
    }

    try {
      const blob = new Blob([doc], { type: 'text/html' });
      currentBlobUrl = URL.createObjectURL(blob);
    } catch (err) {
      console.error('Blob URL creation error:', err);
    }
  }

  function compilePreview(immediate = false) {
    clearTimeout(debounceTimer);

    if (immediate) {
      runCompile(true);

      return;
    }

    debounceTimer = setTimeout(() => runCompile(false), 80);
  }

  // React to prop changes
  $effect(() => {
    if (!hasTargetPreview && previewMode === 'target') {
      previewMode = 'user';
    }

    // Access reactive values to trigger compiler
    const activeMode: PreviewMode = previewMode === 'target' && hasTargetPreview ? 'target' : 'user';
    const _h = activeMode === 'target' ? targetHtml : html;
    const _c = activeMode === 'target' ? targetCss : css;
    const _j = activeMode === 'target' ? targetJs : js;
    const _lang = language;
    const currentRefresh = refreshKey;
    const signature = `${activeMode}\0${_h}\0${_c}\0${_j}\0${_lang}\0${currentRefresh}`;

    if (signature === lastCompiledSignature) {
      return;
    }

    const isExplicitRun = lastRefreshKey !== currentRefresh || activeMode === 'target';
    lastRefreshKey = currentRefresh;
    compilePreview(isExplicitRun);
  });

  onMount(() => {
    if (!stageEl || typeof ResizeObserver === 'undefined') return;

    stageWidth = stageEl.clientWidth;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        stageWidth = entry.contentRect.width;
      }
    });

    ro.observe(stageEl);

    const handleConsoleMessage = (event: MessageEvent) => {
      const data = event.data;

      if (!data || data.source !== 'weblove-preview-console') return;

      const level: ConsoleEntry['level'] = normalizeConsoleLevel(data.level);

      const now = new Date();
      const timestamp = now.toTimeString().slice(0, 8);
      consoleEntries = [
        ...consoleEntries.slice(-99),
        { id: nextConsoleId++, level, text: String(data.text ?? ''), timestamp }
      ];

      if (autoOpenConsole && !isConsoleOpen) {
        isConsoleOpen = true;
      }
    };

    window.addEventListener('message', handleConsoleMessage);

    return () => {
      ro.disconnect();
      window.removeEventListener('message', handleConsoleMessage);
    };
  });

  function reloadPreview() {
    isReloading = true;
    compilePreview();
    setTimeout(() => {
      isReloading = false;
    }, 400);
  }

  let openedExternally = $state(false);
  let openedTimer: ReturnType<typeof setTimeout>;

  function markOpenedExternally() {
    openedExternally = true;
    clearTimeout(openedTimer);
    openedTimer = setTimeout(() => {
      openedExternally = false;
    }, 1800);
  }

  async function openInNewTab() {
    if (currentPreviewHtml && (await openPreviewInBrowser(currentPreviewHtml))) {
      markOpenedExternally();
      return;
    }

    if (currentBlobUrl) {
      window.open(currentBlobUrl, '_blank', 'noopener,noreferrer');
      markOpenedExternally();
    }
  }

  onDestroy(() => {
    clearTimeout(debounceTimer);
    clearTimeout(openedTimer);

    if (currentBlobUrl) {
      URL.revokeObjectURL(currentBlobUrl);
    }
  });
</script>

<div class="h-full flex flex-col bg-slate-100 dark:bg-slate-900 overflow-hidden select-none transition-colors duration-200">
  <!-- Browser Chrome Top Bar (Tabs & Window Controls) -->
  <div class="h-9 bg-slate-100 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 px-3 flex items-center justify-between shrink-0">
    <div class="flex items-center gap-2.5 min-w-0">
      <!-- Window Controls (macOS Traffic Lights) -->
      <div class="flex items-center gap-1.5 shrink-0 mr-1">
        <span class="w-3 h-3 rounded-full bg-[#ff5f56] border border-[#e0443e]"></span>
        <span class="w-3 h-3 rounded-full bg-[#ffbd2e] border border-[#dea123]"></span>
        <span class="w-3 h-3 rounded-full bg-[#27c93f] border border-[#1aab29]"></span>
      </div>

      <!-- Active Tab with Globe Icon and Document Title -->
      {#if documentTitle}
        <div
          class="flex items-center gap-2 px-3 py-1 bg-white dark:bg-slate-700 rounded-t-lg border-t border-x border-slate-200 dark:border-slate-600 -mb-[1px] text-xs font-bold text-ink dark:text-white shadow-xs max-w-[240px] truncate"
          title={documentTitle}
        >
          <Globe size={13} class="text-blue-500 shrink-0" />
          <span class="truncate">{documentTitle}</span>
        </div>
      {/if}
    </div>

    <!-- Responsive Viewport Switcher & Actions -->
    <div class="flex items-center gap-1 shrink-0">
      {#if hasTargetPreview}
        <div
          class="flex items-center bg-slate-200/80 dark:bg-slate-700/80 p-0.5 rounded-lg border border-slate-300 dark:border-slate-600 mr-1"
          role="group"
          aria-label="Preview source"
        >
          <button
            type="button"
            onclick={() => (previewMode = 'user')}
            class={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${
              previewMode === 'user'
                ? 'bg-white dark:bg-slate-800 text-ink dark:text-white shadow-2xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
            title="Show your live code output"
          >
            Yours
          </button>
          <button
            type="button"
            onclick={() => (previewMode = 'target')}
            class={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${
              previewMode === 'target'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
            title="Preview target visual output without revealing source code"
          >
            Target
          </button>
        </div>
      {/if}

      <!-- Viewport Mode Buttons -->
      <div class="hidden sm:flex items-center bg-slate-200/80 dark:bg-slate-700/80 p-0.5 rounded-lg border border-slate-300 dark:border-slate-600 mr-1.5">
        <button
          type="button"
          onclick={() => (viewport = 'responsive')}
          class={`p-1 rounded transition-colors ${
            viewport === 'responsive' ? 'bg-white dark:bg-slate-800 text-ink dark:text-white shadow-2xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
          }`}
          title="Full / Responsive Viewport"
        >
          <Monitor size={13} />
        </button>
        <button
          type="button"
          onclick={() => (viewport = 'tablet')}
          class={`p-1 rounded transition-colors ${
            viewport === 'tablet' ? 'bg-white dark:bg-slate-800 text-ink dark:text-white shadow-2xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
          }`}
          title="Tablet Viewport (768px)"
        >
          <Tablet size={13} />
        </button>
        <button
          type="button"
          onclick={() => (viewport = 'mobile')}
          class={`p-1 rounded transition-colors ${
            viewport === 'mobile' ? 'bg-white dark:bg-slate-800 text-ink dark:text-white shadow-2xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
          }`}
          title="Mobile Viewport (375px)"
        >
          <Smartphone size={13} />
        </button>
      </div>

      <!-- Open in New Tab -->
      <button
        type="button"
        onclick={openInNewTab}
        class={`h-6 rounded flex items-center justify-center transition-colors cursor-pointer ${
          openedExternally
            ? 'px-1.5 gap-1 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold'
            : 'w-6 text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
        }`}
        title={openedExternally ? 'Opened in browser' : 'Open in browser'}
        aria-label={openedExternally ? 'Opened in browser' : 'Open in browser'}
      >
        {#if openedExternally}
          <Check size={11} strokeWidth={2.5} />
          <span>Opened</span>
        {:else}
          <ExternalLink size={12} />
        {/if}
      </button>

      <!-- Reload Button -->
      <button
        type="button"
        onclick={reloadPreview}
        class="w-6 h-6 rounded flex items-center justify-center text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        title="Reload sandbox preview"
      >
        <RotateCcw size={12} class={isReloading ? 'animate-spin text-blue-600 dark:text-blue-400' : ''} />
      </button>
    </div>
  </div>

  <!-- Browser Navigation / URL Bar -->
  <div class="h-8 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-3 flex items-center gap-2 shrink-0">
    <div class="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-0.5 flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 shadow-2xs overflow-hidden">
      <Lock size={11} class="text-emerald-600 dark:text-emerald-400 shrink-0" />
      <span class="text-slate-400 dark:text-slate-500 shrink-0">http://localhost:3000/</span>
      {#if previewMode === 'target' && hasTargetPreview}
        <span class="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200 font-bold text-[10px] shrink-0">
          Target Preview
        </span>
      {:else if documentTitle}
        <span class="text-slate-700 dark:text-slate-200 font-semibold truncate">{documentTitle}</span>
      {/if}
    </div>
    {#if viewport !== 'responsive'}
      <span class="text-[10px] font-mono text-slate-400 dark:text-slate-400 font-bold px-1.5 py-0.5 bg-slate-200/60 dark:bg-slate-700 rounded">
        {targetWidth}px{previewScale < 1 ? ` (${Math.round(previewScale * 100)}%)` : ''}
      </span>
    {/if}
  </div>

  <!-- Viewport Container with Sandboxed IFrame -->
  <div
    bind:this={stageEl}
    class={`flex-1 bg-slate-200/50 dark:bg-slate-950/60 overflow-auto flex justify-center min-h-0 ${
      viewport === 'responsive' ? 'items-stretch p-0' : 'items-start p-3'
    }`}
  >
    {#if viewport === 'responsive'}
      <div class="w-full h-full bg-white shadow-xs overflow-hidden flex flex-col">
        <iframe
          title={documentTitle || 'Preview'}
          srcdoc={srcdocContent}
          sandbox="allow-scripts allow-forms allow-popups allow-presentation"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          class="w-full h-full border-0 bg-white"
        ></iframe>
      </div>
    {:else}
      <div
        class="shrink-0 overflow-hidden flex justify-center"
        style={`width: ${Math.round(targetWidth * previewScale)}px; height: 100%;`}
      >
        <div
          class="shrink-0 bg-white shadow-md overflow-hidden flex flex-col rounded-xl border-2 border-slate-300 dark:border-slate-700 transition-transform duration-200"
          style={`width: ${targetWidth}px; height: ${100 / previewScale}%; transform: scale(${previewScale}); transform-origin: top center;`}
        >
          <iframe
            title={documentTitle || 'Preview'}
            srcdoc={srcdocContent}
            sandbox="allow-scripts allow-forms allow-popups allow-presentation"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            class="w-full h-full border-0 bg-white"
          ></iframe>
        </div>
      </div>
    {/if}
  </div>

  <!-- Collapsible Preview Console -->
  <div class="border-t border-slate-200 dark:border-slate-700 bg-slate-900 text-slate-200 shrink-0 select-text">
    <div class="h-8 px-3 flex items-center justify-between bg-slate-800/90">
      <button
        type="button"
        onclick={() => (isConsoleOpen = !isConsoleOpen)}
        class="flex items-center gap-2 text-xs font-mono font-bold text-slate-300 hover:text-white cursor-pointer transition-colors"
      >
        <Terminal size={13} class="text-slate-400" />
        <span>Console</span>
        {#if consoleEntries.length > 0}
          <span class="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-700 text-slate-200">
            {consoleEntries.length}
          </span>
        {/if}
        {#if errorCount > 0}
          <span class="px-1.5 py-0.2 rounded-full text-[10px] bg-red-600 text-white">
            {errorCount} {errorCount === 1 ? 'error' : 'errors'}
          </span>
        {/if}
        {#if isConsoleOpen}
          <ChevronDown size={13} class="text-slate-400" />
        {:else}
          <ChevronUp size={13} class="text-slate-400" />
        {/if}
      </button>

      {#if isConsoleOpen && consoleEntries.length > 0}
        <button
          type="button"
          onclick={() => (consoleEntries = [])}
          class="flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-white cursor-pointer transition-colors"
          title="Clear console"
        >
          <Trash2 size={12} />
          <span>Clear</span>
        </button>
      {/if}
    </div>

    {#if isConsoleOpen}
      <div class="max-h-40 overflow-y-auto px-3 py-2 font-mono text-xs space-y-1 bg-slate-950">
        {#if consoleEntries.length === 0}
          <div class="text-slate-500 italic py-1">No console output yet. Use console.log() in your JS to inspect values.</div>
        {:else}
          {#each consoleEntries as entry (entry.id)}
            <div
              class={`flex items-start gap-2 px-2 py-1 rounded ${
                entry.level === 'error'
                  ? 'bg-red-950/60 text-red-300 border-l-2 border-red-500'
                  : entry.level === 'warn'
                    ? 'bg-amber-950/50 text-amber-300 border-l-2 border-amber-500'
                    : 'text-slate-200'
              }`}
            >
              <span class="text-[10px] text-slate-500 shrink-0 mt-0.5">{entry.timestamp}</span>
              <span class="whitespace-pre-wrap break-all">{entry.text}</span>
            </div>
          {/each}
        {/if}
      </div>
    {/if}
  </div>
</div>

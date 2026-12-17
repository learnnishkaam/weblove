<script lang="ts">
  import { onDestroy, onMount, type Snippet } from 'svelte';
  import { openPreviewInBrowser } from '../../../lib/updater';
  import { extractDocumentTitle, normalizeConsoleLevel } from '../studioHelpers';
  import { buildPreviewDocument } from './previewDocument';
  import type { SqlCell, SqlDatabaseSeed } from '../../../lib/validator/sqlEngine';
  import DevToolsDrawer, {
    type ConsoleEntry,
    type InspectedDomNode,
    type NetworkEntry,
    type StorageSnapshot
  } from './DevToolsDrawer.svelte';
  import {
    Globe,
    RotateCcw,
    Lock,
    ExternalLink,
    Check,
    Monitor,
    Tablet,
    Smartphone,
    Terminal
  } from '@lucide/svelte';

  export type PreviewMode = 'user' | 'target' | 'curl';

  type ViewportMode = 'responsive' | 'tablet' | 'mobile';

  interface BrowserPreviewProps {
    html?: string;
    css?: string;
    js?: string;
    targetHtml?: string;
    targetCss?: string;
    targetJs?: string;
    language?: 'js' | 'ts';
    isSvelte?: boolean;
    sqlSeed?: SqlDatabaseSeed;
    sqlParams?: SqlCell[];
    refreshKey?: number;
    defaultTitle?: string;
    autoOpenConsole?: boolean;
    lessonKey?: string;
    previewMode?: PreviewMode;
    showCurlLab?: boolean;
    curlLab?: Snippet;
    flowHost?: Snippet;
    isFlowDocked?: boolean;
    onSelectCurlTab?: () => void;
    onOpenInCurlLab?: (cmd: string) => void;
  }

  let {
    html = '',
    css = '',
    js = '',
    targetHtml = '',
    targetCss = '',
    targetJs = '',
    language = 'js',
    isSvelte = false,
    sqlSeed,
    sqlParams,
    refreshKey = 0,
    defaultTitle = '',
    autoOpenConsole = false,
    lessonKey = '',
    previewMode = $bindable<PreviewMode>('user'),
    showCurlLab = false,
    curlLab,
    flowHost,
    isFlowDocked = false,
    onSelectCurlTab,
    onOpenInCurlLab
  }: BrowserPreviewProps = $props();

  const VIEWPORT_WIDTHS: Record<Exclude<ViewportMode, 'responsive'>, number> = {
    tablet: 768,
    mobile: 375
  };

  let viewport = $state<ViewportMode>('responsive');
  let isReloading = $state(false);
  let srcdocContent = $state('');
  let currentBlobUrl = $state<string | null>(null);
  let currentPreviewHtml = $state('');
  let stageEl = $state<HTMLDivElement | null>(null);
  let stageWidth = $state(0);

  let consoleEntries = $state<ConsoleEntry[]>([]);
  let domNodes = $state<InspectedDomNode[]>([]);
  let networkEntries = $state<NetworkEntry[]>([]);
  let storageSnapshot = $state<StorageSnapshot>({ localStorage: [], sessionStorage: [], cookies: [] });
  let isConsoleOpen = $state(false);
  let openedExternally = $state(false);

  let nextConsoleId = 1;
  let nextNetworkId = 1;
  let lastLessonKey = '';
  let lastRefreshKey = -1;
  let lastCompiledSignature = '';
  let reloadCounter = 0;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let openedTimer: ReturnType<typeof setTimeout> | null = null;

  let hasTargetPreview = $derived(
    Boolean((targetHtml && targetHtml.trim()) || (targetCss && targetCss.trim()))
  );

  let targetWidth = $derived(viewport === 'responsive' ? 0 : VIEWPORT_WIDTHS[viewport]);

  let previewScale = $derived.by(() => {
    if (viewport === 'responsive' || !stageWidth || !targetWidth) return 1;

    const available = Math.max(200, stageWidth - 24);

    return Math.min(1, available / targetWidth);
  });

  let documentTitle = $derived(extractDocumentTitle(html) || defaultTitle);

  $effect(() => {
    const key = lessonKey;

    if (!showCurlLab && previewMode === 'curl') {
      previewMode = 'user';
    }

    if (key && key !== lastLessonKey) {
      lastLessonKey = key;
      previewMode = 'user';
    }
  });

  function handleOpenInCurlLab(cmd: string) {
    previewMode = 'curl';
    onOpenInCurlLab?.(cmd);
  }

  function handleSelectCurlTab() {
    previewMode = 'curl';
    onSelectCurlTab?.();
  }

  function resolveCompileTarget() {
    const activeMode: 'user' | 'target' = previewMode === 'target' && hasTargetPreview ? 'target' : 'user';
    const activeHtml = activeMode === 'target' ? targetHtml : html;
    const activeCss = activeMode === 'target' ? targetCss : css;
    const activeJs = activeMode === 'target' ? targetJs : js;

    const sqlSignature = sqlSeed
      ? `${lessonKey}:${JSON.stringify(sqlSeed)}:${JSON.stringify(sqlParams ?? [])}`
      : '';

    const signature = `${activeMode}\0${activeHtml}\0${activeCss}\0${activeJs}\0${language}\0${isSvelte}\0${sqlSignature}\0${refreshKey}`;

    return { activeMode, activeHtml, activeCss, activeJs, signature };
  }

  function runCompile(force = false) {
    const { activeMode, activeHtml, activeCss, activeJs, signature } = resolveCompileTarget();

    if (!force && signature === lastCompiledSignature) {
      return;
    }

    lastCompiledSignature = signature;
    consoleEntries = [];
    domNodes = [];
    networkEntries = [];
    storageSnapshot = { localStorage: [], sessionStorage: [], cookies: [] };

    const doc = buildPreviewDocument({
      html: activeHtml,
      css: activeCss,
      js: activeJs,
      language,
      documentTitle,
      isSvelte,
      sqlSeed,
      sqlParams
    });

    currentPreviewHtml = doc;
    srcdocContent = `${doc}\n<!-- run:${refreshKey}:${reloadCounter}:${activeMode} -->`;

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
    if (debounceTimer) clearTimeout(debounceTimer);

    if (immediate) {
      runCompile(true);

      return;
    }

    debounceTimer = setTimeout(() => runCompile(false), 80);
  }

  $effect(() => {
    if (!hasTargetPreview && previewMode === 'target') {
      previewMode = 'user';
    }

    const { activeMode, signature } = resolveCompileTarget();

    if (signature === lastCompiledSignature) {
      return;
    }

    const isExplicitRun = lastRefreshKey !== refreshKey || activeMode === 'target';
    lastRefreshKey = refreshKey;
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

    const handlePreviewMessage = (event: MessageEvent) => {
      const data = event.data;

      if (!data) return;

      if (data.source === 'weblove-preview-console') {
        const level: ConsoleEntry['level'] = normalizeConsoleLevel(data.level);
        const timestamp = new Date().toTimeString().slice(0, 8);

        consoleEntries = [
          ...consoleEntries.slice(-99),
          { id: nextConsoleId++, level, text: String(data.text ?? ''), timestamp }
        ];

        if (autoOpenConsole && !isConsoleOpen) {
          isConsoleOpen = true;
        }

        return;
      }

      if (data.source === 'weblove-preview-devtools') {
        if (data.kind === 'snapshot') {
          if (Array.isArray(data.nodes)) domNodes = data.nodes;

          if (data.storage) storageSnapshot = data.storage;
        } else if (data.kind === 'network' && data.entry) {
          networkEntries = [
            ...networkEntries.slice(-49),
            { id: nextNetworkId++, ...data.entry }
          ];
        }
      }
    };

    window.addEventListener('message', handlePreviewMessage);

    return () => {
      ro.disconnect();
      window.removeEventListener('message', handlePreviewMessage);
    };
  });

  function reloadPreview() {
    isReloading = true;
    reloadCounter += 1;
    compilePreview(true);
    setTimeout(() => {
      isReloading = false;
    }, 400);
  }

  function markOpenedExternally() {
    openedExternally = true;

    if (openedTimer) clearTimeout(openedTimer);

    openedTimer = setTimeout(() => {
      openedExternally = false;
    }, 1800);
  }

  async function openInNewTab() {
    if (!currentPreviewHtml) {
      runCompile(true);
    }

    if (!currentPreviewHtml) return;

    const openedDesktop = await openPreviewInBrowser(currentPreviewHtml);

    if (openedDesktop) {
      markOpenedExternally();

      return;
    }

    if (currentBlobUrl) {
      window.open(currentBlobUrl, '_blank', 'noopener,noreferrer');
      markOpenedExternally();
    }
  }

  onDestroy(() => {
    if (debounceTimer) clearTimeout(debounceTimer);

    if (openedTimer) clearTimeout(openedTimer);

    if (currentBlobUrl) {
      URL.revokeObjectURL(currentBlobUrl);
    }
  });
</script>

<div class="h-full flex flex-col bg-slate-100 dark:bg-slate-900 overflow-hidden select-none transition-colors duration-200">
  <!-- Browser Chrome Top Bar -->
  <div class="h-9 bg-slate-100 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 px-3 flex items-center justify-between shrink-0">
    <div class="flex items-center gap-2.5 min-w-0">
      <div class="flex items-center gap-1.5 shrink-0 mr-1">
        <span class="w-3 h-3 rounded-full bg-[#ff5f56] border border-[#e0443e]"></span>
        <span class="w-3 h-3 rounded-full bg-[#ffbd2e] border border-[#dea123]"></span>
        <span class="w-3 h-3 rounded-full bg-[#27c93f] border border-[#1aab29]"></span>
      </div>

      {#if documentTitle && !isFlowDocked}
        <div
          class="flex items-center gap-2 px-3 py-1 bg-white dark:bg-slate-700 rounded-t-lg border-t border-x border-slate-200 dark:border-slate-600 -mb-[1px] text-xs font-bold text-ink dark:text-white shadow-xs max-w-[240px] truncate"
          title={documentTitle}
        >
          <Globe size={13} class="text-blue-500 shrink-0" />
          <span class="truncate">{documentTitle}</span>
        </div>
      {/if}
    </div>

    {#if !isFlowDocked}
      <div class="flex items-center gap-1 shrink-0">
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
          {#if hasTargetPreview}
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
          {/if}
          {#if showCurlLab && curlLab}
            <button
              type="button"
              onclick={handleSelectCurlTab}
              class={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                previewMode === 'curl'
                  ? 'bg-[#0A0C10] text-emerald-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Isolated Offline Container (weblove-local-01)"
            >
              <Terminal size={11} />
              <span>curl</span>
            </button>
          {/if}
        </div>

        {#if previewMode !== 'curl'}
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

          <button
            type="button"
            onclick={reloadPreview}
            class="w-6 h-6 rounded flex items-center justify-center text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title="Reload sandbox preview"
          >
            <RotateCcw size={12} class={isReloading ? 'animate-spin text-blue-600 dark:text-blue-400' : ''} />
          </button>
        {/if}
      </div>
    {/if}
  </div>

  <!-- Persistent Flow Host: keeps a single FlowVisualizer instance mounted across inline/expanded/fullscreen/minimized -->
  {#if flowHost}
    <div class={isFlowDocked ? 'flex-1 min-h-0 flex flex-col overflow-hidden' : 'contents'}>
      {@render flowHost()}
    </div>
  {/if}

  {#if !isFlowDocked}
    {#if previewMode === 'curl' && showCurlLab && curlLab}
      <div class="flex-1 min-h-0 flex flex-col overflow-hidden">
        {@render curlLab()}
      </div>
    {:else}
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

      <!-- Sandboxed IFrame Stage -->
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

      <!-- Collapsible Mini-DevTools Drawer -->
      <DevToolsDrawer
        isOpen={isConsoleOpen}
        onToggleOpen={() => (isConsoleOpen = !isConsoleOpen)}
        {consoleEntries}
        onClearConsole={() => (consoleEntries = [])}
        {domNodes}
        {networkEntries}
        onClearNetwork={() => (networkEntries = [])}
        storage={storageSnapshot}
        onOpenInCurlLab={showCurlLab && curlLab ? handleOpenInCurlLab : undefined}
      />
    {/if}
  {/if}
</div>

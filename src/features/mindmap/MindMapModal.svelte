<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { parse } from '@markmap/parse';
  import { Markmap, resolveViewOptions } from '@markmap/view';
  import { findPath, toPlainText, type MarkmapNode } from '@markmap/core';
  import { X, ZoomIn, ZoomOut, Maximize2, ChevronsDown, ChevronsUp, GitBranch, Copy, Check, Search } from '@lucide/svelte';
  import {
    buildMindMapMarkdown,
    findMindMapItemByText,
    searchMindMapItems,
    handleMindMapKeyZoom,
    handleMindMapWheelZoom,
    listenToNativeZoom,
    type MindMapConfig,
    type MindMapEntry
  } from './mindMap';

  interface MindMapModalProps {
    config: MindMapConfig;
    isOpen: boolean;
    onClose: () => void;
  }

  let { config, isOpen = false, onClose }: MindMapModalProps = $props();

  let svgEl: SVGSVGElement | null = $state(null);
  let mm: Markmap | null = null;
  let rootNode: MarkmapNode | null = null;
  let selectedItem = $state<MindMapEntry | null>(null);
  let copiedExample = $state(false);
  let searchQuery = $state('');

  let searchResults = $derived(searchMindMapItems(config, searchQuery, 10));

  function selectSearchItem(item: MindMapEntry) {
    selectedItem = item;
    copiedExample = false;
    searchQuery = '';
  }

  function destroyMarkmap() {
    if (mm) {
      mm.destroy();
      mm = null;
    }

    rootNode = null;
  }

  async function initMarkmap() {
    await tick();

    if (!svgEl) return;

    destroyMarkmap();
    selectedItem = null;
    copiedExample = false;
    searchQuery = '';

    const markdown = buildMindMapMarkdown(config);
    const { root } = parse(markdown);
    rootNode = root;

    const { accent, palette, codeBg, codeText } = config.theme;

    const { options: resolved } = resolveViewOptions(
      {
        foldLevel: 2,
        duration: 320,
        wrapWidth: 270,
        levelGap: 76,
        siblingGap: 8,
        zoom: true,
        pan: true,
        colorScheme: 'light'
      },
      {
        theme: 'classic',
        color: [accent, ...palette],
        colorDepth: 2
      }
    );

    const customTheme = resolved.theme
      ? {
          ...resolved.theme,
          tokens: {
            ...resolved.theme.tokens,
            'mm-text': '#111827',
            'mm-bg': 'transparent',
            'mm-code-bg': codeBg,
            'mm-code-text': codeText
          },
          font: {
            ...resolved.theme.font,
            family: "'Space Grotesk', 'Nunito', sans-serif",
            size: 13
          },
          codeFontFamily: "'JetBrains Mono', monospace"
        }
      : undefined;

    mm = Markmap.create(svgEl, root, {
      ...resolved,
      theme: customTheme
    });
  }

  function applyImmediateZoom(factor: number) {
    if (!mm || !Number.isFinite(factor) || factor <= 0) return;

    mm.zoomBy(factor);
  }

  function handleWindowWheel(e: WheelEvent) {
    if (!isOpen) return;

    handleMindMapWheelZoom(e, (factor) => applyImmediateZoom(factor));
  }

  function handleWindowGesture(e: Event) {
    if (!isOpen) return;

    e.preventDefault();
    e.stopPropagation();
  }

  $effect(() => {
    const _configId = config.id;
    let unlistenNativeZoom: (() => void) | null = null;
    let disposed = false;

    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('mindmap-modal-open', isOpen);
    }

    if (typeof window !== 'undefined' && isOpen) {
      window.addEventListener('wheel', handleWindowWheel, { passive: false, capture: true });
      window.addEventListener('gesturestart', handleWindowGesture, { passive: false, capture: true });
      window.addEventListener('gesturechange', handleWindowGesture, { passive: false, capture: true });
      window.addEventListener('gestureend', handleWindowGesture, { passive: false, capture: true });

      void listenToNativeZoom((factor) => {
        if (!disposed && isOpen) {
          applyImmediateZoom(factor);
        }
      }).then((unlisten) => {
        if (disposed) {
          unlisten();
        } else {
          unlistenNativeZoom = unlisten;
        }
      });
    }

    if (isOpen && svgEl && _configId) {
      void initMarkmap();
    } else if (!isOpen) {
      destroyMarkmap();
    }

    return () => {
      disposed = true;

      if (unlistenNativeZoom) {
        unlistenNativeZoom();
        unlistenNativeZoom = null;
      }

      if (typeof window !== 'undefined') {
        window.removeEventListener('wheel', handleWindowWheel, { capture: true });
        window.removeEventListener('gesturestart', handleWindowGesture, { capture: true });
        window.removeEventListener('gesturechange', handleWindowGesture, { capture: true });
        window.removeEventListener('gestureend', handleWindowGesture, { capture: true });
      }
    };
  });

  onDestroy(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('mindmap-modal-open');
    }

    destroyMarkmap();
  });

  function portalToBody(node: HTMLElement) {
    if (typeof document !== 'undefined' && document.body) {
      document.body.appendChild(node);
    }

    return {
      destroy() {
        node.remove();
      }
    };
  }

  function guardWheelZoom(node: HTMLElement) {
    const onWheel = (e: WheelEvent) => {
      handleMindMapWheelZoom(e, (factor) => applyImmediateZoom(factor));
    };

    node.addEventListener('wheel', onWheel, { passive: false, capture: true });

    return {
      destroy() {
        node.removeEventListener('wheel', onWheel, { capture: true });
      }
    };
  }

  function handleSvgClick(e: MouseEvent) {
    if (!mm || !rootNode) return;

    const hit = mm.hitAt(...mm.layoutPoint(e.clientX, e.clientY));

    if (hit?.kind === 'toggle' || hit?.kind === 'action' || hit?.kind === 'link') return;

    const targetEl = e.target instanceof Element ? e.target : null;
    const nodeId = hit?.nodeId ?? targetEl?.closest('[data-node-id]')?.getAttribute('data-node-id');

    if (!nodeId) return;

    const path = findPath(rootNode, nodeId);

    if (!path) return;

    for (let i = path.length - 1; i >= 0; i--) {
      const text = toPlainText(path[i].content);
      const matched = findMindMapItemByText(config, text);

      if (matched) {
        selectedItem = matched;
        copiedExample = false;

        return;
      }
    }
  }

  function expandAll() {
    if (!mm) return;

    mm.expandAll();
    mm.fit();
  }

  function collapseToCategories() {
    if (!mm) return;

    mm.foldToLevel(2);
    mm.fit();
  }

  async function copySelectedExample() {
    if (!selectedItem?.example) return;

    try {
      await navigator.clipboard.writeText(selectedItem.example);
      copiedExample = true;
      setTimeout(() => (copiedExample = false), 1500);
    } catch {
      copiedExample = false;
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!isOpen) return;

    const target = e.target instanceof HTMLElement ? e.target : null;
    const isTyping = Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'));

    if (e.key === 'Escape') {
      e.preventDefault();

      if (searchQuery.trim()) {
        searchQuery = '';
      } else {
        onClose();
      }

      return;
    }

    if (isTyping) return;

    if (handleMindMapKeyZoom(e, { rescale: (factor) => mm?.zoomBy(factor), fit: () => mm?.fit() })) {
      return;
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if isOpen}
  <div
    use:portalToBody
    use:guardWheelZoom
    class="fixed inset-0 z-[9999] bg-slate-900/75 flex items-center justify-center p-2 sm:p-5"
    role="dialog"
    aria-modal="true"
    aria-label={config.title}
  >
    <div
      class="w-full max-w-7xl h-[90vh] bg-surface border-2 border-ink rounded-3xl shadow-brutal flex flex-col overflow-hidden"
    >
      <!-- Header -->
      <div class="px-5 py-3 bg-canvas border-b-2 border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div class="flex items-center gap-3">
          <div
            class="w-9 h-9 rounded-xl border-2 text-white flex items-center justify-center shadow-xs"
            style:background-color={config.theme.accent}
            style:border-color={config.theme.accentBorder}
          >
            <GitBranch size={18} />
          </div>
          <div>
            <h2 class="text-base sm:text-lg font-black font-display text-ink leading-tight">
              {config.title}
            </h2>
            <p class="text-[11px] font-mono text-slate-500">
              Click any node circle to expand branches &amp; sub-branches · Click a topic for code · Drag to pan · Scroll to zoom
            </p>
          </div>
        </div>

        <!-- Mind Map Controls -->
        <div class="flex flex-wrap items-center gap-1.5">
          <div class="relative mr-1">
            <Search size={13} class="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="search"
              bind:value={searchQuery}
              placeholder="Search tags, methods, flags..."
              aria-label="Search mind map entries"
              class="w-44 sm:w-56 pl-8 pr-3 py-1.5 text-xs font-mono bg-surface border-2 border-slate-300 focus:border-ink rounded-xl outline-none transition-colors"
            />
            {#if searchQuery.trim()}
              <div class="absolute right-0 top-full mt-1.5 w-80 max-h-72 overflow-y-auto bg-surface border-2 border-ink rounded-2xl shadow-brutal z-30 p-1.5">
                {#if searchResults.length === 0}
                  <p class="px-3 py-2 text-xs text-slate-500 font-mono">No matching entries.</p>
                {:else}
                  {#each searchResults as match (match.categoryTitle + match.item.key)}
                    <button
                      type="button"
                      onclick={() => selectSearchItem(match.item)}
                      class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer flex flex-col gap-0.5"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <code class="text-xs font-mono font-black truncate" style:color={match.categoryColor}>
                          {match.item.key}
                        </code>
                        <span class="text-[10px] font-bold text-slate-400 shrink-0 truncate max-w-[120px]">
                          {match.categoryTitle}
                        </span>
                      </div>
                      <span class="text-[11px] font-semibold text-slate-600 truncate">{match.item.label}</span>
                    </button>
                  {/each}
                {/if}
              </div>
            {/if}
          </div>
          <button
            type="button"
            onclick={() => mm?.zoomBy(1.25)}
            class="btn-lingo-neutral text-xs py-1.5 px-2.5 flex items-center gap-1 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            onclick={() => mm?.zoomBy(0.8)}
            class="btn-lingo-neutral text-xs py-1.5 px-2.5 flex items-center gap-1 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut size={14} />
          </button>
          <button
            type="button"
            onclick={() => mm?.fit()}
            class="btn-lingo-neutral text-xs py-1.5 px-2.5 flex items-center gap-1 cursor-pointer"
            title="Fit to Screen"
          >
            <Maximize2 size={14} />
            <span class="hidden md:inline font-bold">Fit</span>
          </button>
          <button
            type="button"
            onclick={expandAll}
            class="btn-lingo-neutral text-xs py-1.5 px-2.5 flex items-center gap-1 cursor-pointer"
            title="Expand All Branches"
          >
            <ChevronsDown size={14} />
            <span class="hidden md:inline font-bold">Expand All</span>
          </button>
          <button
            type="button"
            onclick={collapseToCategories}
            class="btn-lingo-neutral text-xs py-1.5 px-2.5 flex items-center gap-1 cursor-pointer"
            title="Collapse to Categories"
          >
            <ChevronsUp size={14} />
            <span class="hidden md:inline font-bold">Collapse</span>
          </button>

          <button
            type="button"
            onclick={onClose}
            class="btn-lingo-neutral text-xs py-1.5 px-3 flex items-center gap-1.5 cursor-pointer ml-1"
            title="Close (Esc)"
          >
            <X size={14} />
            <span class="hidden sm:inline font-bold">Close</span>
            <kbd class="kbd-lingo text-[10px]">Esc</kbd>
          </button>
        </div>
      </div>

      <!-- Interactive Markmap SVG Canvas -->
      <div class="relative flex-1 min-h-0 bg-canvas overflow-hidden">
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <svg
          bind:this={svgEl}
          onclick={handleSvgClick}
          class="block w-full h-full select-none markmap-canvas"
        ></svg>

        <!-- Floating Quick Snippet Bar when a node is clicked -->
        {#if selectedItem}
          <div class="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-[460px] max-h-[65%] overflow-y-auto bg-surface border-2 border-ink rounded-2xl shadow-brutal p-3.5 z-10 scrollbar-themed">
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <div class="flex items-center gap-2 min-w-0">
                <code
                  class="text-xs font-mono font-black truncate"
                  style:color={config.theme.accent}
                >
                  {selectedItem.key}
                </code>
                <span class="text-xs font-bold text-slate-500 truncate">
                  {selectedItem.label}
                </span>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onclick={copySelectedExample}
                  class="text-[11px] font-mono font-bold px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-ink flex items-center gap-1 cursor-pointer"
                >
                  {#if copiedExample}
                    <Check size={12} class="text-emerald-600" />
                    <span>Copied</span>
                  {:else}
                    <Copy size={12} />
                    <span>Copy</span>
                  {/if}
                </button>
                <button
                  type="button"
                  onclick={() => (selectedItem = null)}
                  class="p-1 rounded-lg text-slate-400 hover:text-ink cursor-pointer"
                  aria-label="Dismiss snippet"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
            <p class="text-xs text-slate-600 leading-relaxed mb-2">{selectedItem.summary}</p>
            {#if selectedItem.details.length > 0}
              <ul class="space-y-1 mb-2.5 text-[11px] text-slate-700">
                {#each selectedItem.details.slice(0, 6) as d (d.name)}
                  <li class="leading-snug">
                    <code class="font-mono font-bold text-ink">{d.name}</code>
                    <span class="text-slate-400 font-mono"> ({d.values})</span>: {d.note}
                  </li>
                {/each}
              </ul>
            {/if}
            <pre class="p-2.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto scrollbar-themed mindmap-modal-scroll"><code>{selectedItem.example}</code></pre>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .markmap-canvas {
    display: block;
  }
  :global(.markmap-canvas [data-node-id]) {
    cursor: pointer;
  }
</style>

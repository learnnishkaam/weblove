<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { Transformer } from 'markmap-lib';
  import { Markmap } from 'markmap-view';
  import type { IPureNode } from 'markmap-common';
  import { X, ZoomIn, ZoomOut, Maximize2, ChevronsDown, ChevronsUp, GitBranch, Copy, Check } from '@lucide/svelte';
  import {
    buildMindMapMarkdown,
    handleMindMapKeyZoom,
    handleMindMapWheelZoom,
    listenToNativeZoom,
    type MindMapConfig,
    type MindMapEntry
  } from '../../lib/mindMap';

  interface MindMapModalProps {
    config: MindMapConfig;
    isOpen: boolean;
    onClose: () => void;
  }

  let { config, isOpen = false, onClose }: MindMapModalProps = $props();

  let svgEl: SVGSVGElement | null = $state(null);
  let mm: Markmap | null = null;
  let rootNode: IPureNode | null = null;
  let selectedItem = $state<MindMapEntry | null>(null);
  let copiedExample = $state(false);

  const transformer = new Transformer();

  function findItemByText(text: string): MindMapEntry | null {
    for (const cat of config.categories) {
      for (const item of cat.items) {
        if (text.includes(item.key) || text.includes(item.label)) return item;
      }
    }

    return null;
  }

  function applyFoldLevel(node: IPureNode, depth: number, maxOpenDepth: number) {
    if (!node.payload) node.payload = {};
    node.payload.fold = depth >= maxOpenDepth && (node.children?.length ?? 0) > 0 ? 1 : 0;

    if (node.children) {
      for (const child of node.children) {
        applyFoldLevel(child, depth + 1, maxOpenDepth);
      }
    }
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

    const markdown = buildMindMapMarkdown(config);
    const { root } = transformer.transform(markdown);
    rootNode = root;

    const { accent, palette } = config.theme;

    mm = Markmap.create(
      svgEl,
      {
        initialExpandLevel: 2,
        duration: 320,
        maxWidth: 270,
        paddingX: 16,
        spacingHorizontal: 76,
        spacingVertical: 8,
        zoom: true,
        pan: true,
        autoFit: true,
        color: (node) => {
          const d = node.state?.depth ?? 0;

          if (d === 0) return accent;

          return palette[(node.state?.id ?? 0) % palette.length];
        }
      },
      root
    );
  }

  function applyImmediateZoom(factor: number) {
    if (!mm || !Number.isFinite(factor) || factor <= 0) return;

    if (mm.svg && mm.zoom) {
      mm.svg.call(mm.zoom.scaleBy, factor);
    } else {
      void mm.rescale(factor);
    }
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
      initMarkmap();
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
    const target = e.target as HTMLElement | null;
    const fo = target?.closest('foreignObject');
    const text = fo?.textContent || '';
    const matched = findItemByText(text);

    if (matched) {
      selectedItem = matched;
      copiedExample = false;
    }
  }

  async function expandAll() {
    if (!mm || !rootNode) return;
    applyFoldLevel(rootNode, 0, 99);
    await mm.setData(rootNode, { initialExpandLevel: -1 });
    await mm.fit();
  }

  async function collapseToCategories() {
    if (!mm || !rootNode) return;
    applyFoldLevel(rootNode, 0, 2);
    await mm.setData(rootNode, { initialExpandLevel: 2 });
    await mm.fit();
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

    if (handleMindMapKeyZoom(e, { rescale: (factor) => mm?.rescale(factor), fit: () => mm?.fit() })) {
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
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
              Click any node circle to expand branches &amp; sub-branches · Drag to pan · Scroll to zoom
            </p>
          </div>
        </div>

        <!-- Mind Map Controls -->
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onclick={() => mm?.rescale(1.25)}
            class="btn-lingo-neutral text-xs py-1.5 px-2.5 flex items-center gap-1 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            onclick={() => mm?.rescale(0.8)}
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
      <div
        class="relative flex-1 min-h-0 bg-canvas overflow-hidden"
        style:--mm-code-bg={config.theme.codeBg}
        style:--mm-code-text={config.theme.codeText}
        style:--mm-code-border={config.theme.codeBorder}
      >
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <svg
          bind:this={svgEl}
          onclick={handleSvgClick}
          class="w-full h-full select-none markmap-canvas"
        ></svg>

        <!-- Floating Quick Snippet Bar when a node is clicked -->
        {#if selectedItem}
          <div class="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-[440px] bg-surface border-2 border-ink rounded-2xl shadow-brutal p-3.5 z-10">
            <div class="flex items-center justify-between gap-2 mb-2">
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
            <pre class="p-2.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto scrollbar-themed mindmap-modal-scroll"><code>{selectedItem.example}</code></pre>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  :global(.markmap-canvas .markmap-node) {
    cursor: pointer;
  }
  :global(.markmap-canvas .markmap-foreign) {
    font-family: 'Space Grotesk', 'Nunito', sans-serif;
    font-size: 13px;
    color: #111827;
  }
  :global(.markmap-canvas .markmap-foreign code) {
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    font-weight: 700;
    background: var(--mm-code-bg, #fff7ed);
    color: var(--mm-code-text, #c2410c);
    padding: 1px 5px;
    border-radius: 5px;
    border: 1px solid var(--mm-code-border, #fed7aa);
  }
</style>

<script lang="ts">
  import { ZoomIn, ZoomOut, Maximize2, Minimize2 } from '@lucide/svelte';

  interface Props {
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFit: () => void;
    onToggleFullscreen?: () => void;
    isFullscreen?: boolean;
    fitLabel?: string;
    scalePercent?: number | null;
    class?: string;
  }

  let {
    onZoomIn,
    onZoomOut,
    onFit,
    onToggleFullscreen,
    isFullscreen = false,
    fitLabel = 'Fit',
    scalePercent = null,
    class: className = ''
  }: Props = $props();
</script>

<div
  class="absolute bottom-3.5 right-3.5 z-20 inline-flex items-stretch rounded-2xl border-2 border-b-4 border-slate-300 bg-surface shadow-sm overflow-hidden {className}"
  data-no-pan="true"
  role="toolbar"
  aria-label="Canvas zoom controls"
>
  <button
    type="button"
    onclick={onZoomOut}
    title="Zoom out (-)"
    aria-label="Zoom out"
    class="inline-flex h-8 w-8 items-center justify-center border-r border-slate-200 bg-transparent text-ink transition-colors hover:bg-slate-100 cursor-pointer"
  >
    <ZoomOut size={14} />
  </button>
  <button
    type="button"
    onclick={onFit}
    title="Fit diagram to viewport (0)"
    class="inline-flex h-8 min-w-[52px] items-center justify-center border-r border-slate-200 bg-transparent px-2.5 font-mono text-[11px] font-extrabold text-ink transition-colors hover:bg-slate-100 cursor-pointer"
  >
    {scalePercent !== null ? `${scalePercent}%` : fitLabel}
  </button>
  <button
    type="button"
    onclick={onZoomIn}
    title="Zoom in (+)"
    aria-label="Zoom in"
    class="inline-flex h-8 w-8 items-center justify-center bg-transparent text-ink transition-colors hover:bg-slate-100 cursor-pointer {onToggleFullscreen ? 'border-r border-slate-200' : ''}"
  >
    <ZoomIn size={14} />
  </button>
  {#if onToggleFullscreen}
    <button
      type="button"
      onclick={onToggleFullscreen}
      title={isFullscreen ? 'Restore modal size' : 'Maximize to full screen'}
      aria-label={isFullscreen ? 'Restore modal size' : 'Maximize to full screen'}
      class="inline-flex h-8 w-8 items-center justify-center bg-transparent text-ink transition-colors hover:bg-slate-100 cursor-pointer"
    >
      {#if isFullscreen}
        <Minimize2 size={14} />
      {:else}
        <Maximize2 size={14} />
      {/if}
    </button>
  {/if}
</div>

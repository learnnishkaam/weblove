<script lang="ts">
  import { onDestroy } from 'svelte';
  import {
    GitBranch,
    Maximize2,
    Minimize2,
    Minus,
    PanelRight,
    X,
    Play,
    Pause,
    ChevronLeft,
    ChevronRight
  } from '@lucide/svelte';
  import FullscreenFrame, { type FrameMode } from './canvas/FullscreenFrame.svelte';
  import FlowPipelineBar from './FlowPipelineBar.svelte';
  import FlowCanvas from './FlowCanvas.svelte';
  import { getFlowCategoryTheme } from './flowTheme';
  import type { FlowDiagram } from './types';

  export type FlowWindowMode = FrameMode;

  interface Props {
    diagram: FlowDiagram;
    mode?: FlowWindowMode;
    onModeChange?: (next: FlowWindowMode) => void;
    onClose?: () => void;
  }

  let {
    diagram,
    mode = 'expanded',
    onModeChange,
    onClose
  }: Props = $props();

  let activeStepIndex = $state(0);
  let isPlaying = $state(false);
  let containerEl = $state<HTMLDivElement | null>(null);
  let canvasRef = $state<ReturnType<typeof FlowCanvas> | null>(null);
  let playTimer: ReturnType<typeof setInterval> | null = null;
  let lastDiagramId = '';
  let lastExpandedMode = $state<'expanded' | 'fullscreen'>('expanded');

  let theme = $derived(getFlowCategoryTheme(diagram.category));
  let isFullscreen = $derived(mode === 'fullscreen');
  let isOverlay = $derived(mode === 'expanded' || mode === 'fullscreen');

  function setMode(next: FlowWindowMode) {
    if (next === 'expanded' || next === 'fullscreen') {
      lastExpandedMode = next;
    }

    onModeChange?.(next);
  }

  function toggleFullscreen() {
    if (mode === 'fullscreen') {
      setMode('expanded');
    } else {
      setMode('fullscreen');
    }
  }

  function handleEscape() {
    if (mode === 'fullscreen') {
      setMode('expanded');
    } else if (onClose) {
      onClose();
    } else {
      setMode('inline');
    }
  }

  function stopAutoplay() {
    isPlaying = false;

    if (playTimer !== null) {
      clearInterval(playTimer);
      playTimer = null;
    }
  }

  $effect(() => {
    const id = diagram.id;

    if (id !== lastDiagramId) {
      lastDiagramId = id;
      stopAutoplay();
      activeStepIndex = 0;
    }
  });

  function selectStep(idx: number) {
    stopAutoplay();
    activeStepIndex = Math.max(0, Math.min(idx, diagram.steps.length - 1));
  }

  function togglePlay() {
    if (isPlaying) {
      stopAutoplay();

      return;
    }

    if (diagram.steps.length <= 1) return;

    stopAutoplay();

    if (activeStepIndex >= diagram.steps.length - 1) {
      activeStepIndex = 0;
    }

    isPlaying = true;
    playTimer = setInterval(() => {
      if (activeStepIndex >= diagram.steps.length - 1) {
        stopAutoplay();

        return;
      }

      activeStepIndex += 1;
    }, 1850);
  }

  function handleWindowKeyDown(e: KeyboardEvent) {
    const target = e.target instanceof HTMLElement ? e.target : null;

    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }

    if (!isOverlay && (!containerEl || !containerEl.contains(document.activeElement))) {
      return;
    }

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectStep(activeStepIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectStep(activeStepIndex - 1);
    } else if (e.key === ' ') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      canvasRef?.zoomIn();
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      canvasRef?.zoomOut();
    } else if (e.key === '0') {
      e.preventDefault();
      canvasRef?.resetFit();
    }
  }

  onDestroy(() => stopAutoplay());

  let activeStep = $derived(
    diagram.steps[Math.min(activeStepIndex, Math.max(0, diagram.steps.length - 1))]
  );
</script>

<svelte:window onkeydown={handleWindowKeyDown} />

<FullscreenFrame
  {mode}
  ariaLabel={`Interactive Flow Visualizer: ${diagram.title}`}
  onEscape={handleEscape}
  onBackdropClick={onClose}
>
  {#snippet minimizedBar()}
    <div
      class="flex items-center gap-2.5 rounded-2xl border-2 border-ink bg-surface px-3.5 py-2 shadow-brutal"
    >
      <span
        class="w-7 h-7 rounded-xl border-2 text-white flex items-center justify-center shrink-0"
        style={`background-color: ${theme.accent}; border-color: ${theme.border};`}
      >
        <GitBranch size={14} />
      </span>

      <div class="min-w-0 max-w-[200px] sm:max-w-[260px]">
        <div class="text-xs font-black font-display text-ink truncate leading-tight">
          {diagram.title}
        </div>
        <div class="text-[10px] font-mono font-bold text-slate-500 truncate">
          Step {activeStepIndex + 1}/{diagram.steps.length} · {activeStep?.label}
        </div>
      </div>

      <div class="flex items-center gap-1 shrink-0 ml-1">
        <button
          type="button"
          disabled={activeStepIndex <= 0}
          onclick={() => selectStep(activeStepIndex - 1)}
          class="w-7 h-7 rounded-lg border-2 border-slate-200 bg-canvas text-ink hover:bg-slate-100 disabled:opacity-35 flex items-center justify-center cursor-pointer"
          title="Previous step"
          aria-label="Previous step"
        >
          <ChevronLeft size={14} />
        </button>
        <button
          type="button"
          onclick={togglePlay}
          class="w-7 h-7 rounded-lg border-2 border-slate-200 bg-canvas text-ink hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          title={isPlaying ? 'Pause' : 'Play'}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {#if isPlaying}
            <Pause size={12} />
          {:else}
            <Play size={12} />
          {/if}
        </button>
        <button
          type="button"
          disabled={activeStepIndex >= diagram.steps.length - 1}
          onclick={() => selectStep(activeStepIndex + 1)}
          class="w-7 h-7 rounded-lg border-2 border-slate-200 bg-canvas text-ink hover:bg-slate-100 disabled:opacity-35 flex items-center justify-center cursor-pointer"
          title="Next step"
          aria-label="Next step"
        >
          <ChevronRight size={14} />
        </button>

        <button
          type="button"
          onclick={() => setMode(lastExpandedMode)}
          style={`background-color: ${theme.accent}; border-color: ${theme.accent}; border-bottom-color: ${theme.border};`}
          class="ml-1 inline-flex items-center gap-1 rounded-xl border-2 border-b-4 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-white active:translate-y-[2px] active:border-b-2 cursor-pointer"
          title="Expand flow visualizer"
        >
          <Maximize2 size={12} />
          <span>Expand</span>
        </button>

        {#if onClose}
          <button
            type="button"
            onclick={onClose}
            class="w-7 h-7 rounded-lg border-2 border-slate-200 bg-white text-slate-500 hover:text-ink hover:bg-slate-100 flex items-center justify-center cursor-pointer"
            title="Close flow visualizer"
            aria-label="Close flow visualizer"
          >
            <X size={14} />
          </button>
        {/if}
      </div>
    </div>
  {/snippet}

  <div
    bind:this={containerEl}
    class="flex flex-col h-full w-full min-h-0 bg-canvas"
    role="region"
    aria-label={`Interactive Flow Visualizer: ${diagram.title}`}
  >
    <!-- WebLove Studio Header Banner (Matches MindMapModal) -->
    <div class="px-4 py-2.5 bg-canvas border-b-2 border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
      <div class="flex items-center gap-3 min-w-0">
        <div
          class="w-9 h-9 rounded-xl border-2 border-b-4 text-white flex items-center justify-center shadow-xs shrink-0"
          style={`background-color: ${theme.accent}; border-color: ${theme.accent}; border-bottom-color: ${theme.border};`}
        >
          <GitBranch size={17} />
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2 min-w-0">
            <h2 class="text-sm sm:text-base font-black font-display text-ink leading-tight truncate">
              {diagram.title}
            </h2>
            <span
              class="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-mono font-extrabold uppercase tracking-wider shrink-0"
              style={`background-color: ${theme.tintBg}; border-color: ${theme.tintBorder}; color: ${theme.inkText};`}
            >
              {theme.label}
            </span>
          </div>
          <p class="text-[11px] font-medium text-slate-500 truncate">
            {diagram.subtitle}
          </p>
        </div>
      </div>

      <!-- Window Controls: Minimize, Dock Side, Expand/Maximize, Close -->
      <div class="flex items-center gap-1.5 shrink-0">
        {#if mode === 'inline'}
          <button
            type="button"
            onclick={() => setMode('expanded')}
            style={`background-color: ${theme.accent}; border-color: ${theme.accent}; border-bottom-color: ${theme.border};`}
            class="inline-flex items-center gap-1.5 rounded-xl border-2 border-b-4 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-white transition-all active:translate-y-[2px] active:border-b-2 cursor-pointer"
            title="Expand flow diagram to large window"
          >
            <Maximize2 size={13} />
            <span>Expand</span>
          </button>
        {:else}
          <button
            type="button"
            onclick={() => setMode('minimized')}
            class="btn-lingo-neutral text-[11px] py-1.5 px-2.5 flex items-center gap-1.5"
            title="Minimize to compact floating bar"
          >
            <Minus size={13} />
            <span class="hidden md:inline font-bold">Minimize</span>
          </button>

          <button
            type="button"
            onclick={() => setMode('inline')}
            class="btn-lingo-neutral text-[11px] py-1.5 px-2.5 flex items-center gap-1.5"
            title="Dock inside side preview pane"
          >
            <PanelRight size={13} />
            <span class="hidden lg:inline font-bold">Dock</span>
          </button>

          <button
            type="button"
            onclick={toggleFullscreen}
            class="btn-lingo-neutral text-[11px] py-1.5 px-2.5 flex items-center gap-1.5"
            title={isFullscreen ? 'Restore modal window' : 'Maximize to full screen'}
          >
            {#if isFullscreen}
              <Minimize2 size={13} />
              <span class="hidden md:inline font-bold">Restore</span>
            {:else}
              <Maximize2 size={13} />
              <span class="hidden md:inline font-bold">Full Screen</span>
            {/if}
          </button>
        {/if}

        {#if onClose}
          <button
            type="button"
            onclick={onClose}
            class="btn-lingo-neutral text-[11px] py-1.5 px-2.5 flex items-center gap-1.5 ml-0.5"
            title="Close (Esc)"
          >
            <X size={14} />
            <span class="hidden sm:inline font-bold">Close</span>
            {#if isOverlay}
              <kbd class="kbd-lingo text-[10px]">Esc</kbd>
            {/if}
          </button>
        {/if}
      </div>
    </div>

    <!-- Step Pipeline Bar -->
    <FlowPipelineBar
      steps={diagram.steps}
      {activeStepIndex}
      onSelectStep={selectStep}
      {isPlaying}
      onTogglePlay={togglePlay}
      {theme}
    />

    {#if activeStep}
      <FlowCanvas
        bind:this={canvasRef}
        {diagram}
        step={activeStep}
        {theme}
        layoutKey={mode}
        {isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        onSelectStep={selectStep}
      />

      <!-- Step Explanation & Inspectable Payload Strip -->
      <div class="border-t-2 border-slate-200 bg-surface px-4 py-3 shrink-0 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <span
              class="shrink-0 rounded-xl border-2 px-2 py-0.5 font-mono text-[10.5px] font-black text-white shadow-2xs"
              style={`background-color: ${theme.accent}; border-color: ${theme.border};`}
            >
              STEP {activeStepIndex + 1}/{diagram.steps.length}
            </span>
            <h4 class="text-xs sm:text-sm font-black font-display text-ink truncate">
              {activeStep.title}
            </h4>
          </div>
          {#if activeStep.stage}
            <span
              class="shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] font-mono font-bold"
              style={`background-color: ${theme.tintBg}; border-color: ${theme.tintBorder}; color: ${theme.inkText};`}
            >
              {activeStep.stage}
            </span>
          {/if}
        </div>

        <p class="text-xs sm:text-[13px] leading-relaxed text-slate-600 font-medium">
          {activeStep.explanation}
        </p>

        {#if activeStep.snippet}
          <div class="rounded-xl border-2 border-slate-800 bg-slate-900 px-3 py-2 font-mono text-[11.5px] text-emerald-300 overflow-x-auto scrollbar-themed mindmap-modal-scroll">
            {#if activeStep.snippetLabel}
              <span
                class="mr-2.5 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white select-none"
                style={`background-color: ${theme.accent};`}
              >
                {activeStep.snippetLabel}
              </span>
            {/if}
            <code class="whitespace-pre">{activeStep.snippet}</code>
          </div>
        {/if}
      </div>
    {/if}
  </div>
</FullscreenFrame>

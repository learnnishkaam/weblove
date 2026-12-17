<script lang="ts">
  import { ArrowLeft, BookOpen, Box, GitBranch, Keyboard, Loader2 } from '@lucide/svelte';
  import WindowControls from '../../components/common/WindowControls.svelte';
  import { getFlowCategoryTheme } from '../flow-visualizer/flowTheme';
  import type { FlowDiagram } from '../flow-visualizer/types';
  import type { MindMapConfig } from '../mindmap/mindMap';
  import type { ProjectInfo } from '../../lib/curriculum';

  interface StudioHeaderProps {
    trackTitle?: string;
    lessonTitle?: string;
    currentLessonIndex: number;
    totalLessonsInTrack: number;
    projectInfo: ProjectInfo | null;
    isConceptualReading: boolean;
    showCurlLab: boolean;
    containerStatus: 'idle' | 'starting' | 'active';
    containerRequestCount: number;
    activeDiagram?: FlowDiagram;
    mindMap?: MindMapConfig | null;
    backTitle?: string;
    onBack: () => void;
    onOpenTrackOverview?: () => void;
    onActivateContainer: () => void;
    onOpenFlow: () => void;
    onOpenMindMap: () => void;
    onOpenSettings: () => void;
  }

  let {
    trackTitle = '',
    lessonTitle = '',
    currentLessonIndex,
    totalLessonsInTrack,
    projectInfo,
    isConceptualReading,
    showCurlLab,
    containerStatus,
    containerRequestCount,
    activeDiagram,
    mindMap,
    backTitle = 'Back to Track Overview',
    onBack,
    onOpenTrackOverview,
    onActivateContainer,
    onOpenFlow,
    onOpenMindMap,
    onOpenSettings
  }: StudioHeaderProps = $props();
</script>

<header
  data-tauri-drag-region
  class="h-14 bg-surface border-b-2 border-slate-200 px-4 flex items-center justify-between shrink-0"
>
  <div class="flex items-center gap-3.5 min-w-0">
    <button
      type="button"
      data-sound="tick"
      onclick={onBack}
      class="w-8 h-8 rounded-xl bg-white border-2 border-b-4 border-slate-200 hover:border-slate-300 flex items-center justify-center cursor-pointer transition-colors active:translate-y-[2px] active:border-b-2 shrink-0 text-ink"
      title={backTitle}
      aria-label={backTitle}
    >
      <ArrowLeft size={16} />
    </button>

    <div class="flex items-center gap-2.5 text-xs truncate">
      {#if currentLessonIndex > 0}
        <span class="px-2.5 py-0.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 font-mono font-black text-xs shrink-0 shadow-xs">
          Lesson {currentLessonIndex} of {totalLessonsInTrack}
        </span>
      {/if}

      {#if projectInfo}
        <span class="px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-400 text-emerald-950 font-mono font-black text-xs shrink-0 shadow-xs flex items-center gap-1">
          <span>
            {projectInfo.type === 'multi-lesson'
              ? projectInfo.step
                ? `Project (${projectInfo.step}/${projectInfo.totalSteps})`
                : 'Multi-Step Project'
              : 'Project Capstone'}
          </span>
        </span>
      {:else if isConceptualReading}
        <span class="px-2.5 py-0.5 rounded-lg bg-blue-50 border border-blue-300 text-blue-950 font-mono font-black text-xs shrink-0 shadow-xs flex items-center gap-1">
          <BookOpen size={13} class="text-blue-700" />
          <span>Conceptual Reading</span>
        </span>
      {/if}

      {#if onOpenTrackOverview}
        <button
          type="button"
          data-sound="tick"
          onclick={onOpenTrackOverview}
          class="font-bold text-slate-500 hover:text-ink hover:underline underline-offset-2 uppercase truncate hidden sm:inline cursor-pointer transition-colors"
          title="View Track Overview"
        >
          {trackTitle}
        </button>
      {:else}
        <span class="font-bold text-slate-500 uppercase truncate hidden sm:inline">{trackTitle}</span>
      {/if}
      <span class="text-slate-300 hidden sm:inline">/</span>
      <span class="font-extrabold text-ink truncate text-sm">{lessonTitle}</span>
    </div>
  </div>

  <div class="flex items-center gap-2 shrink-0">
    {#if showCurlLab}
      <button
        type="button"
        onclick={onActivateContainer}
        class="btn-lingo-neutral relative overflow-hidden text-xs py-1 px-2.5 flex items-center gap-1.5"
        style={containerStatus === 'active'
          ? 'background-color: #059669; border-color: #059669; border-bottom-color: #047857; color: #ffffff;'
          : containerStatus === 'starting'
            ? 'background-color: #ecfdf5; border-color: #6ee7b7; border-bottom-color: #34d399; color: #064e3b;'
            : undefined}
        title={containerStatus === 'active'
          ? 'Level 14 Isolated Offline Container (weblove-local-01) is running — click to focus'
          : containerStatus === 'starting'
            ? 'Starting isolated offline container (weblove-local-01)...'
            : 'Start Level 14 isolated offline container (weblove-local-01)'}
      >
        {#if containerStatus === 'starting'}
          <Loader2 size={14} strokeWidth={2.4} class="animate-spin text-[#059669] shrink-0" />
          <span class="hidden sm:inline font-bold">Starting…</span>
          <span class="container-boot-bar absolute bottom-0 left-0 h-[2px] bg-[#059669]"></span>
        {:else if containerStatus === 'active'}
          <Box size={14} strokeWidth={2.4} class="text-white shrink-0" />
          <span class="hidden sm:inline font-bold">
            Active{#if containerRequestCount > 0} · <span class="tabular-nums">{containerRequestCount}</span>{/if}
          </span>
        {:else}
          <Box size={14} strokeWidth={2.2} class="text-[#059669] shrink-0" />
          <span class="hidden sm:inline font-bold">Container</span>
        {/if}
      </button>
    {/if}

    {#if activeDiagram}
      {@const flowTheme = getFlowCategoryTheme(activeDiagram.category)}
      <button
        type="button"
        onclick={onOpenFlow}
        class="btn-lingo-neutral text-xs py-1 px-2.5 flex items-center gap-1.5"
        title={`Open interactive flow diagram: ${activeDiagram.title}`}
      >
        <GitBranch size={14} strokeWidth={2.4} style={`color: ${flowTheme.accent};`} />
        <span class="hidden sm:inline font-bold">Flow</span>
      </button>
    {/if}

    {#if mindMap}
      <button
        type="button"
        onclick={onOpenMindMap}
        class="btn-lingo-neutral text-xs py-1 px-2.5 flex items-center gap-1.5"
        title={mindMap.tooltip}
      >
        <GitBranch size={14} strokeWidth={2.4} style={`color: ${mindMap.theme.accent};`} />
        <span class="hidden sm:inline font-bold">{mindMap.shortLabel}</span>
      </button>
    {/if}

    <button
      type="button"
      onclick={onOpenSettings}
      class="btn-lingo-neutral text-xs py-1 px-2.5"
      title="Shortcuts (?)"
    >
      <Keyboard size={14} class="mr-1" />
      <span class="hidden sm:inline mr-1 font-bold">Shortcuts</span>
      <kbd class="kbd-lingo text-[10px]">?</kbd>
    </button>

    <WindowControls />
  </div>
</header>

<style>
  .container-boot-bar {
    width: 100%;
    transform-origin: left center;
    animation: containerBootProgress 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  @keyframes containerBootProgress {
    from {
      transform: scaleX(0);
    }
    to {
      transform: scaleX(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .container-boot-bar {
      animation: none;
    }
  }
</style>

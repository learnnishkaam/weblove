<script lang="ts">
  import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight } from '@lucide/svelte';
  import type { FlowCategoryTheme } from './flowTheme';
  import type { FlowStep } from './types';

  interface Props {
    steps: FlowStep[];
    activeStepIndex: number;
    onSelectStep: (index: number) => void;
    isPlaying: boolean;
    onTogglePlay: () => void;
    theme: FlowCategoryTheme;
  }

  let {
    steps,
    activeStepIndex,
    onSelectStep,
    isPlaying,
    onTogglePlay,
    theme
  }: Props = $props();

  let isAtEnd = $derived(steps.length > 0 && activeStepIndex >= steps.length - 1);
  let canPrev = $derived(activeStepIndex > 0);
  let canNext = $derived(activeStepIndex < steps.length - 1);
</script>

<div class="flex flex-wrap items-center justify-between gap-2.5 border-b-2 border-slate-200 bg-surface px-4 py-2.5 shrink-0">
  <div class="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
    <span class="mr-1 text-[10px] font-mono font-black uppercase tracking-wider text-slate-400 select-none">
      Steps
    </span>
    {#each steps as step, idx (step.id)}
      {@const isCurrent = idx === activeStepIndex}
      {@const isPast = idx < activeStepIndex}
      {#if idx > 0}
        <span class="text-xs font-bold text-slate-300 select-none" aria-hidden="true">→</span>
      {/if}
      <button
        type="button"
        onclick={() => onSelectStep(idx)}
        style={isCurrent
          ? `background-color: ${theme.accent}; border-color: ${theme.accent}; border-bottom-color: ${theme.border};`
          : undefined}
        class={`inline-flex items-center gap-1.5 rounded-xl border-2 border-b-4 px-2.5 py-1 font-mono text-[11px] font-extrabold transition-all active:translate-y-[2px] active:border-b-2 cursor-pointer ${
          isCurrent
            ? 'text-white shadow-xs'
            : isPast
              ? 'border-emerald-300 border-b-emerald-400 bg-[#DCFCE7] text-[#15803D] hover:brightness-98'
              : 'border-slate-200 border-b-slate-300 bg-canvas text-slate-600 hover:bg-white hover:text-ink'
        }`}
        aria-current={isCurrent ? 'step' : undefined}
        title={`${idx + 1}. ${step.title}`}
      >
        <span class={isCurrent ? 'opacity-85' : 'opacity-65'}>{idx + 1}.</span>
        <span>{step.label}</span>
      </button>
    {/each}
  </div>

  <div class="flex items-center gap-2 shrink-0">
    <div class="inline-flex items-center rounded-xl border-2 border-b-4 border-slate-200 border-b-slate-300 bg-white overflow-hidden">
      <button
        type="button"
        disabled={!canPrev}
        onclick={() => canPrev && onSelectStep(activeStepIndex - 1)}
        class="inline-flex h-8 w-8 items-center justify-center border-r border-slate-200 text-ink hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed transition-colors"
        title="Previous step (Left Arrow)"
        aria-label="Previous step"
      >
        <ChevronLeft size={15} />
      </button>
      <button
        type="button"
        disabled={!canNext}
        onclick={() => canNext && onSelectStep(activeStepIndex + 1)}
        class="inline-flex h-8 w-8 items-center justify-center text-ink hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed transition-colors"
        title="Next step (Right Arrow)"
        aria-label="Next step"
      >
        <ChevronRight size={15} />
      </button>
    </div>

    <button
      type="button"
      onclick={onTogglePlay}
      style={!isPlaying
        ? `background-color: ${theme.accent}; border-color: ${theme.accent}; border-bottom-color: ${theme.border};`
        : undefined}
      class={`inline-flex h-8 items-center gap-1.5 rounded-xl border-2 border-b-4 px-3 text-[11px] font-black uppercase tracking-wider transition-all active:translate-y-[2px] active:border-b-2 cursor-pointer ${
        isPlaying
          ? 'border-slate-800 border-b-slate-950 bg-slate-900 text-white'
          : 'text-white hover:brightness-105'
      }`}
      title={isPlaying ? 'Pause animation (Space)' : isAtEnd ? 'Replay from step 1 (Space)' : 'Auto-play flow (Space)'}
    >
      {#if isPlaying}
        <Pause size={12} />
        <span>Pause</span>
      {:else if isAtEnd}
        <RotateCcw size={12} />
        <span>Replay</span>
      {:else}
        <Play size={12} />
        <span>Play</span>
      {/if}
    </button>
  </div>
</div>

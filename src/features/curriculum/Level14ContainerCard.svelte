<script lang="ts">
  import { Box } from '@lucide/svelte';

  interface Level14ContainerCardProps {
    onOpenLab: () => void;
  }

  let { onOpenLab }: Level14ContainerCardProps = $props();
</script>

<div class="track-sidebar-card card-lingo overflow-hidden rounded-3xl border-2 border-slate-200 bg-surface">
  <div class="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
    <div class="flex items-center gap-2 min-w-0">
      <span class="relative flex h-2 w-2 shrink-0">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
        <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
      </span>
      <h3 class="text-xs font-black font-display text-ink tracking-tight truncate">
        Isolated Lab Container
      </h3>
    </div>
    <span class="font-mono text-[10px] font-bold text-emerald-700 shrink-0">
      100% Offline
    </span>
  </div>

  <!-- Obsidian Telemetry Inset (Matches CurlLabPanel data-terminal aesthetic) -->
  <div class="bg-[#0A0C10] text-zinc-200 font-mono text-[11px] divide-y divide-[#1E232C]">
    <div class="px-4 py-2.5 flex items-center justify-between">
      <span class="text-zinc-500">Container</span>
      <span class="text-zinc-100 font-bold flex items-center gap-1.5">
        <Box size={11} class="text-emerald-400" />
        weblove-local-01
      </span>
    </div>
    <div class="px-4 py-2 flex items-center justify-between">
      <span class="text-zinc-500">Host</span>
      <span class="text-emerald-400">api.haydermuhib.me</span>
    </div>
    <div class="px-4 py-2 flex items-center justify-between">
      <span class="text-zinc-500">Services</span>
      <span class="text-zinc-300">HTTP/2 · Auth · DB</span>
    </div>
    <div class="px-4 py-2 flex items-center justify-between">
      <span class="text-zinc-500">Network</span>
      <span class="text-zinc-400">0 egress · L14, L15 &amp; L17</span>
    </div>
  </div>

  <div class="px-4 py-3 bg-canvas flex items-center justify-between gap-2">
    <span class="text-[11px] font-medium text-slate-600 leading-snug">
      Starts automatically on Level 14, 15, and 17 lessons.
    </span>
    <button
      type="button"
      onclick={onOpenLab}
      class="shrink-0 px-2.5 py-1.5 rounded-xl border-2 border-b-4 border-emerald-700 bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-black uppercase tracking-wider active:translate-y-[2px] active:border-b-2 cursor-pointer"
    >
      Open Lab
    </button>
  </div>
</div>

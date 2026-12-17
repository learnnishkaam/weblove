<script lang="ts">
  import {
    Globe,
    Search,
    Server,
    Lock,
    KeyRound,
    Database,
    Palette,
    Code2,
    Cpu,
    ShieldCheck
  } from '@lucide/svelte';
  import type { FlowCategoryTheme } from './flowTheme';
  import type { FlowNodeKind, FlowTone, ResolvedFlowNode } from './types';

  interface Props {
    node: ResolvedFlowNode;
    theme: FlowCategoryTheme;
    isHovered?: boolean;
    onHover?: (nodeId: string | null) => void;
    onSelect?: (nodeId: string) => void;
  }

  let { node, theme, isHovered = false, onHover, onSelect }: Props = $props();

  function kindLabel(kind: FlowNodeKind): string {
    switch (kind) {
      case 'browser':
        return 'Browser';
      case 'crawler':
        return 'Crawler';
      case 'server':
        return 'Server';
      case 'tls':
        return 'TLS';
      case 'token':
        return 'Token';
      case 'storage':
        return 'Storage';
      case 'canvas':
        return 'Canvas 2D';
      case 'dom':
        return 'DOM';
      case 'gate':
        return 'Security Gate';
      default:
        return 'Web API';
    }
  }

  interface CardVisualStyle {
    cardClass: string;
    cardInline: string;
    headerClass: string;
    headerInline: string;
    dotClass: string;
    dotInline: string;
  }

  function resolveCardVisual(status: FlowTone, catTheme: FlowCategoryTheme): CardVisualStyle {
    switch (status) {
      case 'active':
        return {
          cardClass: 'border-2 border-b-4',
          cardInline: `border-color: ${catTheme.accent}; border-bottom-color: ${catTheme.border}; box-shadow: 0 3px 0 ${catTheme.border}, 0 8px 18px -10px rgba(15, 23, 42, 0.25);`,
          headerClass: 'text-white',
          headerInline: `background-color: ${catTheme.accent}; border-bottom: 1px solid ${catTheme.border};`,
          dotClass: 'bg-white',
          dotInline: ''
        };
      case 'ok':
        return {
          cardClass: 'border-2 border-b-4 border-emerald-400 border-b-emerald-600 shadow-sm',
          cardInline: '',
          headerClass: 'bg-emerald-50 text-emerald-900 border-b border-emerald-200',
          headerInline: '',
          dotClass: 'bg-emerald-500',
          dotInline: ''
        };
      case 'warn':
        return {
          cardClass: 'border-2 border-b-4 border-amber-400 border-b-amber-600 shadow-sm',
          cardInline: '',
          headerClass: 'bg-amber-50 text-amber-950 border-b border-amber-200',
          headerInline: '',
          dotClass: 'bg-amber-500',
          dotInline: ''
        };
      case 'danger':
        return {
          cardClass: 'border-2 border-b-4 border-red-400 border-b-red-600 shadow-sm',
          cardInline: '',
          headerClass: 'bg-red-50 text-red-900 border-b border-red-200',
          headerInline: '',
          dotClass: 'bg-red-500',
          dotInline: ''
        };
      case 'info':
        return {
          cardClass: 'border-2 border-b-4 border-sky-400 border-b-sky-600 shadow-sm',
          cardInline: '',
          headerClass: 'bg-sky-50 text-sky-900 border-b border-sky-200',
          headerInline: '',
          dotClass: 'bg-sky-500',
          dotInline: ''
        };
      default:
        return {
          cardClass: 'border-2 border-b-4 border-slate-200 border-b-slate-300 shadow-xs',
          cardInline: '',
          headerClass: 'bg-slate-50 text-slate-600 border-b border-slate-200',
          headerInline: '',
          dotClass: 'bg-slate-400',
          dotInline: ''
        };
    }
  }

  function fieldToneClass(tone?: 'neutral' | 'ok' | 'warn' | 'danger' | 'info', highlight?: boolean): string {
    if (!highlight && (!tone || tone === 'neutral')) {
      return 'bg-slate-50 text-slate-700 border-slate-200';
    }

    switch (tone) {
      case 'ok':
        return 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]';
      case 'warn':
        return 'bg-amber-50 text-amber-900 border-amber-300';
      case 'danger':
        return 'bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]';
      case 'info':
        return 'bg-sky-50 text-sky-900 border-sky-300';
      default:
        return 'bg-slate-100 text-ink border-slate-300';
    }
  }

  let visual = $derived(resolveCardVisual(node.status, theme));
</script>

<button
  type="button"
  data-no-pan="true"
  onclick={() => onSelect?.(node.id)}
  onmouseenter={() => onHover?.(node.id)}
  onmouseleave={() => onHover?.(null)}
  style={`left: ${node.x}px; top: ${node.y}px; width: ${node.w}px; min-height: ${node.h}px; ${visual.cardInline}`}
  class={`flow-node-card absolute text-left rounded-2xl bg-surface transition-[opacity,border-color,box-shadow] duration-200 overflow-hidden cursor-pointer ${visual.cardClass} ${
    node.dimmed && !isHovered ? 'opacity-65' : 'opacity-100'
  } ${isHovered ? 'z-20' : node.isActive ? 'z-10' : 'z-[2]'}`}
>
  <!-- Card Header -->
  <div
    class={`flex items-center justify-between gap-2 px-3.5 py-2 ${visual.headerClass}`}
    style={visual.headerInline}
  >
    <div class="flex items-center gap-1.5 min-w-0">
      <span class="shrink-0 opacity-95">
        {#if node.kind === 'browser'}
          <Globe size={14} />
        {:else if node.kind === 'crawler'}
          <Search size={14} />
        {:else if node.kind === 'server'}
          <Server size={14} />
        {:else if node.kind === 'tls'}
          <Lock size={14} />
        {:else if node.kind === 'token'}
          <KeyRound size={14} />
        {:else if node.kind === 'storage'}
          <Database size={14} />
        {:else if node.kind === 'canvas'}
          <Palette size={14} />
        {:else if node.kind === 'dom'}
          <Code2 size={14} />
        {:else if node.kind === 'gate'}
          <ShieldCheck size={14} />
        {:else}
          <Cpu size={14} />
        {/if}
      </span>
      <span class="text-[10.5px] font-black uppercase tracking-wider truncate">
        {node.badge || kindLabel(node.kind)}
      </span>
    </div>
    <span class="relative flex h-2 w-2 shrink-0">
      {#if node.isActive}
        <span
          class={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${visual.dotClass}`}
          style={visual.dotInline}
        ></span>
      {/if}
      <span
        class={`relative inline-flex rounded-full h-2 w-2 ${visual.dotClass}`}
        style={visual.dotInline}
      ></span>
    </span>
  </div>

  <!-- Card Body -->
  <div class="px-3.5 py-2.5 space-y-2">
    <div>
      <div class="text-[13.5px] font-black font-display text-ink leading-tight">{node.title}</div>
      {#if node.subtitle}
        <div class="text-[11px] font-semibold text-slate-500 leading-snug mt-0.5">{node.subtitle}</div>
      {/if}
    </div>

    {#if node.fields && node.fields.length > 0}
      <div class="space-y-1.5 pt-0.5">
        {#each node.fields as field (`${field.key}:${field.value}`)}
          <div
            class={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1 font-mono text-[11px] leading-tight transition-colors ${fieldToneClass(
              field.tone,
              field.highlight
            )}`}
          >
            <span class="font-bold opacity-80 shrink-0">{field.key}</span>
            <span class="truncate font-semibold" title={field.value}>{field.value}</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</button>

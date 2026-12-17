<script lang="ts">
  import { computeBezierEdge, type ComputedBezierEdge } from './geometry';
  import type { FlowCategoryTheme } from './flowTheme';
  import type { FlowCallout, FlowEdgeDef, FlowTone, ResolvedFlowNode } from './types';

  interface Props {
    nodes: ResolvedFlowNode[];
    edges: FlowEdgeDef[];
    callouts: FlowCallout[];
    theme: FlowCategoryTheme;
    hoveredNodeId?: string | null;
    worldWidth: number;
    worldHeight: number;
    offsetX: number;
    offsetY: number;
  }

  let {
    nodes,
    edges,
    callouts,
    theme,
    hoveredNodeId = null,
    worldWidth,
    worldHeight,
    offsetX,
    offsetY
  }: Props = $props();

  let nodeMap = $derived(new Map(nodes.map((n) => [n.id, n])));

  let computedEdges = $derived.by<ComputedBezierEdge[]>(() => {
    const out: ComputedBezierEdge[] = [];

    for (const edge of edges) {
      const fromNode = nodeMap.get(edge.from);
      const toNode = nodeMap.get(edge.to);

      if (!fromNode || !toNode) continue;
      out.push(computeBezierEdge(edge, fromNode, toNode));
    }

    return out;
  });

  function edgeStroke(tone?: FlowTone, active?: boolean): string {
    if (!active && (!tone || tone === 'idle')) return '#94a3b8';

    switch (tone) {
      case 'ok':
        return '#059669';
      case 'warn':
        return '#d97706';
      case 'danger':
        return '#dc2626';
      case 'info':
        return '#0284c7';
      default:
        return theme.accent;
    }
  }

  interface PillStyle {
    className: string;
    inlineStyle: string;
  }

  function pillStyle(tone?: FlowTone, active?: boolean): PillStyle {
    if (!active && (!tone || tone === 'idle')) {
      return {
        className: 'bg-surface text-slate-600 border-slate-300',
        inlineStyle: ''
      };
    }

    switch (tone) {
      case 'ok':
        return {
          className: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]',
          inlineStyle: ''
        };
      case 'warn':
        return {
          className: 'bg-amber-50 text-amber-900 border-amber-400',
          inlineStyle: ''
        };
      case 'danger':
        return {
          className: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]',
          inlineStyle: ''
        };
      case 'info':
        return {
          className: 'bg-sky-50 text-sky-900 border-sky-400',
          inlineStyle: ''
        };
      default:
        return {
          className: 'text-white',
          inlineStyle: `background-color: ${theme.accent}; border-color: ${theme.border};`
        };
    }
  }

  function calloutPosition(co: FlowCallout): { left: number; top: number; ax: number; ay: number } | null {
    const n = nodeMap.get(co.anchorNodeId);

    if (!n) return null;

    switch (co.side) {
      case 't':
        return { left: n.x + n.w / 2, top: n.y - 36, ax: n.x + n.w / 2, ay: n.y };
      case 'b':
        return { left: n.x + n.w / 2, top: n.y + n.h + 36, ax: n.x + n.w / 2, ay: n.y + n.h };
      case 'l':
        return { left: n.x - 18, top: n.y + n.h / 2, ax: n.x, ay: n.y + n.h / 2 };
      case 'r':
        return { left: n.x + n.w + 18, top: n.y + n.h / 2, ax: n.x + n.w, ay: n.y + n.h / 2 };
    }
  }

  function calloutClasses(tone: FlowCallout['tone']): string {
    switch (tone) {
      case 'ok':
        return 'border-emerald-400 border-b-emerald-600 bg-[#DCFCE7] text-[#15803D]';
      case 'warn':
        return 'border-amber-400 border-b-amber-600 bg-amber-50 text-amber-950';
      case 'danger':
        return 'border-red-400 border-b-red-600 bg-[#FEE2E2] text-[#B91C1C]';
      default:
        return 'border-sky-400 border-b-sky-600 bg-sky-50 text-sky-950';
    }
  }
</script>

<!-- SVG Edge Layer in world space -->
<svg
  class="pointer-events-none absolute overflow-visible"
  style="left: {offsetX}px; top: {offsetY}px;"
  width={worldWidth}
  height={worldHeight}
  viewBox="{offsetX} {offsetY} {worldWidth} {worldHeight}"
  shape-rendering="geometricPrecision"
  aria-hidden="true"
>
  {#each computedEdges as item (item.edge.id)}
    {@const isRelatedHover =
      hoveredNodeId !== null &&
      (item.edge.from === hoveredNodeId || item.edge.to === hoveredNodeId)}
    {@const isActive = item.edge.active !== false}
    {@const color = edgeStroke(item.edge.tone, isActive)}
    <g class="transition-opacity duration-300" opacity={isActive || isRelatedHover ? 1 : 0.35}>
      {#if isActive || isRelatedHover}
        <path
          d={item.d}
          fill="none"
          stroke={color}
          stroke-width="7"
          stroke-opacity="0.14"
          stroke-linecap="round"
        />
      {/if}
      <path
        d={item.d}
        fill="none"
        stroke={color}
        stroke-width={isActive || isRelatedHover ? 2.5 : 1.8}
        stroke-dasharray={item.edge.dashed ? '6 5' : undefined}
        stroke-linecap="round"
        class={isActive ? 'flow-edge-active' : ''}
      />
      <circle cx={item.x1} cy={item.y1} r={isActive ? 4 : 2.8} fill={color} />
      <polygon points={item.arrowPoints} fill={color} />

      {#if isActive}
        <circle r="4.8" fill={color} stroke="#ffffff" stroke-width="1.6">
          <animateMotion dur="1.7s" repeatCount="indefinite" path={item.d} />
        </circle>
      {/if}
    </g>
  {/each}

  {#each callouts as co (co.id)}
    {@const pos = calloutPosition(co)}
    {#if pos}
      <line
        x1={pos.ax}
        y1={pos.ay}
        x2={pos.left}
        y2={pos.top}
        stroke="#94a3b8"
        stroke-width="1.6"
        stroke-dasharray="4 3"
      />
    {/if}
  {/each}
</svg>

<!-- Edge Labels in world space (above cards so labels never clip behind nodes) -->
{#each computedEdges as item (item.edge.id)}
  {#if item.edge.label || item.edge.packet}
    {@const isActive = item.edge.active !== false}
    {@const pill = pillStyle(item.edge.tone, isActive)}
    <div
      class={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 px-2.5 py-0.5 font-mono text-[11px] font-extrabold whitespace-nowrap shadow-xs ring-2 ring-[#FBF9F1] transition-colors duration-200 z-30 ${pill.className}`}
      style={`left: ${Math.round(item.midX)}px; top: ${Math.round(item.midY)}px; ${pill.inlineStyle}`}
    >
      {item.edge.packet || item.edge.label}
    </div>
  {/if}
{/each}

<!-- Callout Badges in world space -->
{#each callouts as co (co.id)}
  {@const pos = calloutPosition(co)}
  {#if pos}
    <div
      class={`pointer-events-none absolute rounded-xl border-2 border-b-4 px-2.5 py-1 text-[11px] font-extrabold shadow-xs whitespace-nowrap z-40 ${calloutClasses(
        co.tone
      )} ${
        co.side === 'l'
          ? '-translate-x-full -translate-y-1/2'
          : co.side === 'r'
            ? '-translate-y-1/2'
            : '-translate-x-1/2 -translate-y-1/2'
      }`}
      style="left: {Math.round(pos.left)}px; top: {Math.round(pos.top)}px;"
    >
      {co.text}
    </div>
  {/if}
{/each}

<style>
  .flow-edge-active {
    animation: flowEdgePulse 1.8s ease-in-out infinite;
  }

  @keyframes flowEdgePulse {
    0%, 100% {
      stroke-opacity: 1;
    }
    50% {
      stroke-opacity: 0.72;
    }
  }
</style>

<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { createViewportCamera } from './canvas/camera.svelte';
  import ZoomHud from './canvas/ZoomHud.svelte';
  import FlowLinksLayer from './FlowLinksLayer.svelte';
  import FlowNodeItem from './FlowNodeItem.svelte';
  import type { FlowCategoryTheme } from './flowTheme';
  import { computeDiagramBounds, findPrimaryStepForNode, resolveNodesForStep } from './geometry';
  import type { FlowDiagram, FlowStep } from './types';

  interface Props {
    diagram: FlowDiagram;
    step: FlowStep;
    theme: FlowCategoryTheme;
    layoutKey?: string;
    isFullscreen?: boolean;
    onToggleFullscreen?: () => void;
    onSelectStep?: (index: number) => void;
  }

  let {
    diagram,
    step,
    theme,
    layoutKey = 'expanded',
    isFullscreen = false,
    onToggleFullscreen,
    onSelectStep
  }: Props = $props();

  let viewportEl = $state<HTMLDivElement | null>(null);
  let hoveredNodeId = $state<string | null>(null);

  const camera = createViewportCamera({
    minScale: 0.35,
    maxScale: 2.2
  });

  let resolvedNodes = $derived(resolveNodesForStep(diagram, step));
  let callouts = $derived(step.callouts ?? []);
  let bounds = $derived(computeDiagramBounds(resolvedNodes, callouts));

  let worldOffsetX = $derived(bounds.minX - 120);
  let worldOffsetY = $derived(bounds.minY - 120);
  let worldWidth = $derived(Math.max(400, bounds.maxX - bounds.minX + 240));
  let worldHeight = $derived(Math.max(300, bounds.maxY - bounds.minY + 240));

  let lastFittedDiagramId = '';

  function fit(animate = true) {
    camera.fitToBounds(bounds, { padX: 48, padTop: 48, padBottom: 56, maxScale: 1.0 }, animate);
  }

  onMount(() => {
    if (!viewportEl) return;
    const detach = camera.attach(viewportEl);
    requestAnimationFrame(() => fit(false));

    return () => detach();
  });

  $effect(() => {
    const id = diagram.id;
    const w = camera.vpW;
    const h = camera.vpH;
    const b = bounds;

    if (w <= 0 || h <= 0) return;

    untrack(() => {
      if (id !== lastFittedDiagramId) {
        lastFittedDiagramId = id;
        camera.fitToBounds(b, { padX: 48, padTop: 48, padBottom: 56, maxScale: 1.0 }, false);
      } else if (!camera.userMoved) {
        camera.fitToBounds(b, { padX: 48, padTop: 48, padBottom: 56, maxScale: 1.0 }, true);
      }
    });
  });

  let worldTransform = $derived.by(() => {
    const tx = camera.dragging ? camera.cam.tx.toFixed(1) : String(Math.round(camera.cam.tx));
    const ty = camera.dragging ? camera.cam.ty.toFixed(1) : String(Math.round(camera.cam.ty));
    const isNativeScale = Math.abs(camera.cam.s - 1) < 0.002;

    if (isNativeScale) {
      return `translate(${tx}px, ${ty}px)`;
    }

    return `translate(${tx}px, ${ty}px) scale(${camera.cam.s.toFixed(4)})`;
  });

  $effect(() => {
    // Re-fit smoothly whenever the container mode (inline / expanded / fullscreen) changes
    void layoutKey;

    if (camera.vpW > 0 && camera.vpH > 0) {
      requestAnimationFrame(() => fit(true));
    }
  });

  function handleNodeSelect(nodeId: string) {
    if (!onSelectStep) return;
    const targetStep = findPrimaryStepForNode(diagram, nodeId);
    onSelectStep(targetStep);
  }

  export function zoomIn() {
    camera.zoomIn();
  }

  export function zoomOut() {
    camera.zoomOut();
  }

  export function resetFit() {
    fit(true);
  }
</script>

<div
  bind:this={viewportEl}
  ondblclick={() => fit(true)}
  role="region"
  aria-label={`${diagram.title} interactive flow diagram`}
  class={`flow-canvas-stage relative flex-1 min-h-[260px] overflow-hidden select-none ${
    camera.dragging ? 'cursor-grabbing' : 'cursor-grab'
  }`}
  style="background-position: {camera.cam.tx.toFixed(1)}px {camera.cam.ty.toFixed(1)}px; background-size: {(22 * camera.cam.s).toFixed(1)}px {(22 * camera.cam.s).toFixed(1)}px;"
>
  <!-- Subtle Interaction Hint Pill -->
  <div
    class="pointer-events-none absolute top-3 left-3.5 z-15 inline-flex items-center gap-2 rounded-xl border-2 border-slate-200 bg-surface/92 backdrop-blur-xs px-2.5 py-1 shadow-xs"
  >
    <span class="h-2 w-2 rounded-full" style={`background-color: ${theme.accent};`}></span>
    <span class="text-[11px] font-extrabold text-ink">{theme.label}</span>
    <span class="hidden sm:inline text-[10.5px] font-semibold text-slate-500">· Click nodes · Drag to pan · Scroll to zoom · Double-click to fit</span>
  </div>

  <!-- Transformed World Layer (2D transform + no will-change to preserve crisp native vector text) -->
  <div
    class="absolute left-0 top-0 origin-top-left"
    style="transform: {worldTransform};"
  >
    <FlowLinksLayer
      nodes={resolvedNodes}
      edges={step.edges}
      {callouts}
      {theme}
      {hoveredNodeId}
      {worldWidth}
      {worldHeight}
      offsetX={worldOffsetX}
      offsetY={worldOffsetY}
    />

    {#each resolvedNodes as node (node.id)}
      <FlowNodeItem
        {node}
        {theme}
        isHovered={hoveredNodeId === node.id}
        onHover={(id) => (hoveredNodeId = id)}
        onSelect={handleNodeSelect}
      />
    {/each}
  </div>

  <ZoomHud
    onZoomIn={() => camera.zoomIn()}
    onZoomOut={() => camera.zoomOut()}
    onFit={() => fit(true)}
    {onToggleFullscreen}
    {isFullscreen}
    scalePercent={camera.scalePercent}
  />
</div>

<style>
  .flow-canvas-stage {
    background-color: var(--color-canvas, #fbf9f1);
    background-image: radial-gradient(circle, rgba(148, 163, 184, 0.28) 1px, transparent 1px);
    touch-action: none;
  }
</style>

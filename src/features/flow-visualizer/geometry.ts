import type { CanvasBounds } from './canvas/camera.svelte';
import type {
  FlowAnchorSide,
  FlowCallout,
  FlowDiagram,
  FlowEdgeDef,
  FlowNodeDef,
  FlowStep,
  ResolvedFlowNode
} from './types';

export const DEFAULT_NODE_WIDTH = 248;
export const DEFAULT_NODE_BASE_HEIGHT = 90;
export const DEFAULT_FIELD_ROW_HEIGHT = 27;

const LAYOUT_SPACING_X = 1.34;
const LAYOUT_SPACING_Y = 1.18;
const NODE_WIDTH_SCALE = 1.1;

export interface NodeSize {
  w: number;
  h: number;
}

export interface Point2D {
  x: number;
  y: number;
}

interface Vector2D {
  dx: number;
  dy: number;
}

export function estimateNodeSize(node: FlowNodeDef, fieldsCount: number): NodeSize {
  const w = node.w ? Math.round(node.w * NODE_WIDTH_SCALE) : DEFAULT_NODE_WIDTH;

  const computedH =
    DEFAULT_NODE_BASE_HEIGHT + (fieldsCount > 0 ? 12 + fieldsCount * DEFAULT_FIELD_ROW_HEIGHT : 0);

  const h = node.h ? Math.max(Math.round(node.h * 1.08), computedH) : computedH;

  return { w, h };
}

export function resolveNodesForStep(diagram: FlowDiagram, step: FlowStep): ResolvedFlowNode[] {
  const activeSet = new Set(step.activeNodeIds);

  return diagram.nodes.map((node) => {
    const override = step.nodeOverrides?.[node.id];
    const fields = override?.fields ?? node.fields ?? [];
    const { w, h } = estimateNodeSize(node, fields.length);
    const isActive = activeSet.has(node.id);
    const status = override?.status ?? (isActive ? 'active' : 'idle');
    const dimmed = override?.dimmed ?? (!isActive && status === 'idle');

    return {
      ...node,
      x: Math.round(node.x * LAYOUT_SPACING_X),
      y: Math.round(node.y * LAYOUT_SPACING_Y),
      w,
      h,
      badge: override?.badge ?? node.badge,
      subtitle: override?.subtitle ?? node.subtitle,
      fields,
      status,
      dimmed,
      isActive
    };
  });
}

export function computeDiagramBounds(
  nodes: ResolvedFlowNode[],
  callouts: FlowCallout[] = []
): CanvasBounds {
  if (nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 600, maxY: 320 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const byId = new Map(nodes.map((n) => [n.id, n]));

  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.w);
    maxY = Math.max(maxY, n.y + n.h);
  }

  for (const co of callouts) {
    const anchor = byId.get(co.anchorNodeId);

    if (!anchor) continue;

    if (co.side === 't') minY = Math.min(minY, anchor.y - 54);

    if (co.side === 'b') maxY = Math.max(maxY, anchor.y + anchor.h + 54);

    if (co.side === 'l') minX = Math.min(minX, anchor.x - 160);

    if (co.side === 'r') maxX = Math.max(maxX, anchor.x + anchor.w + 160);
  }

  return {
    minX: minX - 24,
    minY: minY - 24,
    maxX: maxX + 24,
    maxY: maxY + 24
  };
}

export function getAnchorPoint(node: ResolvedFlowNode, side: FlowAnchorSide): Point2D {
  switch (side) {
    case 'l':
      return { x: node.x, y: node.y + node.h / 2 };
    case 'r':
      return { x: node.x + node.w, y: node.y + node.h / 2 };
    case 't':
      return { x: node.x + node.w / 2, y: node.y };
    case 'b':
      return { x: node.x + node.w / 2, y: node.y + node.h };
  }
}

function sideNormal(side: FlowAnchorSide): Vector2D {
  switch (side) {
    case 'l':
      return { dx: -1, dy: 0 };
    case 'r':
      return { dx: 1, dy: 0 };
    case 't':
      return { dx: 0, dy: -1 };
    case 'b':
      return { dx: 0, dy: 1 };
  }
}

export interface ComputedBezierEdge {
  edge: FlowEdgeDef;
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  midX: number;
  midY: number;
  arrowPoints: string;
}

export function computeBezierEdge(
  edge: FlowEdgeDef,
  fromNode: ResolvedFlowNode,
  toNode: ResolvedFlowNode
): ComputedBezierEdge {
  const p1 = getAnchorPoint(fromNode, edge.fromSide);
  const p2 = getAnchorPoint(toNode, edge.toSide);
  const n1 = sideNormal(edge.fromSide);
  const n2 = sideNormal(edge.toSide);

  const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const handle = Math.min(110, Math.max(38, dist * 0.36));
  const bend = edge.bend ?? 0;

  // Apply perpendicular bend for clean parallel return arrows (e.g., Request vs Response)
  const ux = dist > 0 ? (p2.x - p1.x) / dist : 1;
  const uy = dist > 0 ? (p2.y - p1.y) / dist : 0;
  const perpX = -uy * bend;
  const perpY = ux * bend;

  const c1x = p1.x + n1.dx * handle + perpX;
  const c1y = p1.y + n1.dy * handle + perpY;
  const c2x = p2.x + n2.dx * handle + perpX;
  const c2y = p2.y + n2.dy * handle + perpY;

  const d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;

  // Cubic Bezier midpoint at t = 0.5
  const midX = 0.125 * p1.x + 0.375 * c1x + 0.375 * c2x + 0.125 * p2.x;
  const midY = 0.125 * p1.y + 0.375 * c1y + 0.375 * c2y + 0.125 * p2.y;

  // Tangent at t = 1 points from c2 -> p2
  const tanX = p2.x - c2x;
  const tanY = p2.y - c2y;
  const tanLen = Math.hypot(tanX, tanY) || 1;
  const tx = tanX / tanLen;
  const ty = tanY / tanLen;
  const ax = -ty;
  const ay = tx;

  const headLen = 9;
  const headHalfW = 4.6;
  const bx = p2.x - tx * headLen;
  const by = p2.y - ty * headLen;

  const arrowPoints = [
    `${p2.x.toFixed(1)},${p2.y.toFixed(1)}`,
    `${(bx + ax * headHalfW).toFixed(1)},${(by + ay * headHalfW).toFixed(1)}`,
    `${(bx - ax * headHalfW).toFixed(1)},${(by - ay * headHalfW).toFixed(1)}`
  ].join(' ');

  return {
    edge,
    d,
    x1: p1.x,
    y1: p1.y,
    x2: p2.x,
    y2: p2.y,
    midX,
    midY,
    arrowPoints
  };
}

export function findPrimaryStepForNode(diagram: FlowDiagram, nodeId: string): number {
  const idx = diagram.steps.findIndex((step) => step.activeNodeIds.includes(nodeId));

  return idx >= 0 ? idx : 0;
}

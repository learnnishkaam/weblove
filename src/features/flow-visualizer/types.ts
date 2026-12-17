export type FlowAnchorSide = 'l' | 'r' | 't' | 'b';

export type FlowTone = 'idle' | 'active' | 'ok' | 'warn' | 'danger' | 'info';

export type FlowNodeKind =
  | 'browser'
  | 'crawler'
  | 'server'
  | 'tls'
  | 'token'
  | 'storage'
  | 'canvas'
  | 'dom'
  | 'api'
  | 'gate';

export interface FlowField {
  key: string;
  value: string;
  highlight?: boolean;
  tone?: 'neutral' | 'ok' | 'warn' | 'danger' | 'info';
}

export interface FlowNodeDef {
  id: string;
  kind: FlowNodeKind;
  title: string;
  subtitle?: string;
  badge?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  fields?: FlowField[];
}

export interface FlowNodeOverride {
  status?: FlowTone;
  badge?: string;
  subtitle?: string;
  fields?: FlowField[];
  dimmed?: boolean;
}

export interface FlowEdgeDef {
  id: string;
  from: string;
  fromSide: FlowAnchorSide;
  to: string;
  toSide: FlowAnchorSide;
  label?: string;
  packet?: string;
  tone?: FlowTone;
  bend?: number;
  dashed?: boolean;
  active?: boolean;
}

export interface FlowCallout {
  id: string;
  anchorNodeId: string;
  side: 't' | 'b' | 'l' | 'r';
  text: string;
  tone: 'ok' | 'warn' | 'danger' | 'info';
}

export interface FlowStep {
  id: string;
  label: string;
  stage?: string;
  title: string;
  explanation: string;
  snippet?: string;
  snippetLabel?: string;
  activeNodeIds: string[];
  nodeOverrides?: Record<string, FlowNodeOverride>;
  edges: FlowEdgeDef[];
  callouts?: FlowCallout[];
}

export interface FlowDiagram {
  id: string;
  title: string;
  subtitle: string;
  category: 'seo' | 'browser-api' | 'security' | 'http' | 'devtools' | 'backend';
  nodes: FlowNodeDef[];
  steps: FlowStep[];
}

export interface ResolvedFlowNode extends FlowNodeDef {
  w: number;
  h: number;
  status: FlowTone;
  dimmed: boolean;
  isActive: boolean;
}

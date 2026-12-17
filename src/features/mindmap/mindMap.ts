export interface MindMapDetail {
  name: string;
  values: string;
  note: string;
}

export interface MindMapEntry {
  key: string;
  label: string;
  summary: string;
  details: MindMapDetail[];
  example: string;
}

export interface MindMapCategory {
  id: string;
  title: string;
  color: string;
  description: string;
  items: MindMapEntry[];
}

export interface MindMapTheme {
  accent: string;
  accentBorder: string;
  codeBg: string;
  codeText: string;
  codeBorder: string;
  palette: string[];
}

export interface MindMapConfig {
  id: 'html5' | 'css' | 'js' | 'ts' | 'systems' | 'svelte_tauri' | 'devtools_curl' | 'fullstack_backend';
  rootTitle: string;
  title: string;
  buttonLabel: string;
  shortLabel: string;
  tooltip: string;
  detailSectionLabel: string;
  emptyDetailsNote?: string;
  theme: MindMapTheme;
  categories: MindMapCategory[];
}

function formatInlineCode(text: string): string {
  const backtickRuns = text.match(/`+/g);
  const fenceLen = backtickRuns ? Math.max(...backtickRuns.map((run) => run.length)) + 1 : 1;
  const fence = '`'.repeat(fenceLen);
  const needsPadding = text.startsWith('`') || text.endsWith('`');

  return needsPadding ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`;
}

function escapeMarkdownText(text: string): string {
  return text.replace(/([\\*_`[\]<>~])/g, '\\$1');
}

export function buildMindMapMarkdown(config: MindMapConfig): string {
  const lines: string[] = [`# **${escapeMarkdownText(config.rootTitle)}**`];

  for (const cat of config.categories) {
    lines.push(`## ${escapeMarkdownText(cat.title)}`);

    for (const item of cat.items) {
      lines.push(`### ${formatInlineCode(item.key)} · ${escapeMarkdownText(item.label)}`);
      lines.push(`- ${escapeMarkdownText(item.summary)}`);

      if (item.details.length > 0) {
        lines.push(`- **${escapeMarkdownText(config.detailSectionLabel)}**`);

        for (const detail of item.details) {
          lines.push(
            `  - ${formatInlineCode(detail.name)} (${escapeMarkdownText(detail.values)}): ${escapeMarkdownText(detail.note)}`
          );
        }
      } else if (config.emptyDetailsNote) {
        lines.push(`- ${config.emptyDetailsNote}`);
      }
    }
  }

  return lines.join('\n');
}

export function handleMindMapWheelZoom(
  event: Pick<WheelEvent, 'ctrlKey' | 'metaKey' | 'deltaY' | 'preventDefault' | 'stopPropagation'>,
  rescale?: (factor: number) => void
): boolean {
  if (!event.ctrlKey && !event.metaKey) return false;

  event.preventDefault();
  event.stopPropagation();

  if (rescale && event.deltaY !== 0) {
    rescale(event.deltaY < 0 ? 1.12 : 0.89);
  }

  return true;
}

export function handleMindMapKeyZoom(
  event: Pick<KeyboardEvent, 'ctrlKey' | 'metaKey' | 'key' | 'preventDefault' | 'stopPropagation'>,
  actions: { rescale?: (factor: number) => void; fit?: () => void }
): boolean {
  if (!event.ctrlKey && !event.metaKey) return false;

  if (event.key === '+' || event.key === '=') {
    event.preventDefault();
    event.stopPropagation();
    actions.rescale?.(1.2);

    return true;
  }

  if (event.key === '-' || event.key === '_') {
    event.preventDefault();
    event.stopPropagation();
    actions.rescale?.(0.83);

    return true;
  }

  if (event.key === '0') {
    event.preventDefault();
    event.stopPropagation();
    actions.fit?.();

    return true;
  }

  return false;
}

type TauriInvokePayload = {
  event: string;
  target?: { kind: 'Any' };
  handler?: number;
  eventId?: number;
};

interface TauriEventInternals {
  invoke: <T = void>(cmd: string, args?: TauriInvokePayload) => Promise<T>;
  transformCallback?: (callback: (payload: { payload?: number }) => void) => number;
}

interface TauriZoomWindow extends Window {
  __TAURI_INTERNALS__?: TauriEventInternals;
}

export async function listenToNativeZoom(
  onZoom: (factor: number) => void
): Promise<() => void> {
  if (typeof window === 'undefined') return () => {};

  // SAFETY: Tauri injects __TAURI_INTERNALS__ on the browser window in desktop builds.
  const internals = (window as TauriZoomWindow).__TAURI_INTERNALS__;

  if (!internals?.invoke || !internals.transformCallback) {
    return () => {};
  }

  try {
    const handlerId = internals.transformCallback((event) => {
      const factor = event?.payload;

      if (factor !== undefined && Number.isFinite(factor) && factor > 0) {
        onZoom(factor);
      }
    });

    const eventId = await internals.invoke<number>('plugin:event|listen', {
      event: 'native-zoom',
      target: { kind: 'Any' },
      handler: handlerId
    });

    return () => {
      internals.invoke('plugin:event|unlisten', { event: 'native-zoom', eventId }).catch(() => {});
    };
  } catch {
    return () => {};
  }
}

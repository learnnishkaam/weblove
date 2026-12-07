/**
 * Offline Tailwind CSS v4 utility compiler for LearnNishkaam Studio & Validator.
 * Compiles `@import 'tailwindcss'` and `@theme` directives plus utility classes
 * scanned from student HTML into standard CSS with zero network requests.
 */

const TAILWIND_IMPORT_RE = /@import\s+['"]tailwindcss(?:\/[^'"]*)?['"]\s*;?/gi;

const BREAKPOINTS = new Map<string, string>([
  ['sm', '640px'],
  ['md', '768px'],
  ['lg', '1024px'],
  ['xl', '1280px'],
  ['2xl', '1536px'],
]);

const CONTAINER_BREAKPOINTS = new Map<string, string>([
  ['@xs', '20rem'],
  ['@sm', '24rem'],
  ['@md', '28rem'],
  ['@lg', '32rem'],
  ['@xl', '36rem'],
  ['@2xl', '42rem'],
]);

const MAX_WIDTHS = new Map<string, string>([
  ['none', 'none'],
  ['xs', '20rem'],
  ['sm', '24rem'],
  ['md', '28rem'],
  ['lg', '32rem'],
  ['xl', '36rem'],
  ['2xl', '42rem'],
  ['3xl', '48rem'],
  ['4xl', '56rem'],
  ['5xl', '64rem'],
  ['6xl', '72rem'],
  ['7xl', '80rem'],
  ['full', '100%'],
  ['min', 'min-content'],
  ['max', 'max-content'],
  ['fit', 'fit-content'],
  ['prose', '65ch'],
  ['screen', '100vw'],
]);

const FONT_SIZES = new Map<string, [string, string]>([
  ['xs', ['0.75rem', '1rem']],
  ['sm', ['0.875rem', '1.25rem']],
  ['base', ['1rem', '1.5rem']],
  ['lg', ['1.125rem', '1.75rem']],
  ['xl', ['1.25rem', '1.75rem']],
  ['2xl', ['1.5rem', '2rem']],
  ['3xl', ['1.875rem', '2.25rem']],
  ['4xl', ['2.25rem', '2.5rem']],
  ['5xl', ['3rem', '1']],
  ['6xl', ['3.75rem', '1']],
]);

const FONT_WEIGHTS = new Map<string, string>([
  ['thin', '100'],
  ['extralight', '200'],
  ['light', '300'],
  ['normal', '400'],
  ['medium', '500'],
  ['semibold', '600'],
  ['bold', '700'],
  ['extrabold', '800'],
  ['black', '900'],
]);

const RADII = new Map<string, string>([
  ['none', '0px'],
  ['xs', '0.125rem'],
  ['sm', '0.25rem'],
  ['DEFAULT', '0.25rem'],
  ['md', '0.375rem'],
  ['lg', '0.5rem'],
  ['xl', '0.75rem'],
  ['2xl', '1rem'],
  ['3xl', '1.5rem'],
  ['full', '9999px'],
]);

const SHADOWS = new Map<string, string>([
  ['none', 'none'],
  ['xs', '0 1px 2px 0 rgb(0 0 0 / 0.05)'],
  ['sm', '0 1px 3px 0 rgb(0 0 0 / 0.1)'],
  ['DEFAULT', '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)'],
  ['md', '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)'],
  ['lg', '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)'],
  ['xl', '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)'],
  ['2xl', '0 25px 50px -12px rgb(0 0 0 / 0.25)'],
]);

const PALETTE: ReadonlyMap<string, Readonly<Record<string, string | undefined>>> = new Map(Object.entries({
  slate: { '50': '#f8fafc', '100': '#f1f5f9', '200': '#e2e8f0', '300': '#cbd5e1', '400': '#94a3b8', '500': '#64748b', '600': '#475569', '700': '#334155', '800': '#1e293b', '900': '#0f172a', '950': '#020617' },
  gray: { '50': '#f9fafb', '100': '#f3f4f6', '200': '#e5e7eb', '300': '#d1d5db', '400': '#9ca3af', '500': '#6b7280', '600': '#4b5563', '700': '#374151', '800': '#1f2937', '900': '#111827', '950': '#030712' },
  zinc: { '50': '#fafafa', '100': '#f4f4f5', '200': '#e4e4e7', '300': '#d4d4d8', '400': '#a1a1aa', '500': '#71717a', '600': '#52525b', '700': '#3f3f46', '800': '#27272a', '900': '#18181b', '950': '#09090b' },
  neutral: { '50': '#fafafa', '100': '#f5f5f5', '200': '#e5e5e5', '300': '#d4d4d4', '400': '#a3a3a3', '500': '#737373', '600': '#525252', '700': '#404040', '800': '#262626', '900': '#171717', '950': '#0a0a0a' },
  stone: { '50': '#fafaf9', '100': '#f5f5f4', '200': '#e7e5e4', '300': '#d6d3d1', '400': '#a8a29e', '500': '#78716c', '600': '#57534e', '700': '#44403c', '800': '#292524', '900': '#1c1917', '950': '#0c0a09' },
  red: { '50': '#fef2f2', '100': '#fee2e2', '200': '#fecaca', '300': '#fca5a5', '400': '#f87171', '500': '#ef4444', '600': '#dc2626', '700': '#b91c1c', '800': '#991b1b', '900': '#7f1d1d' },
  orange: { '50': '#fff7ed', '100': '#ffedd5', '200': '#fed7aa', '300': '#fdba74', '400': '#fb923c', '500': '#f97316', '600': '#ea580c', '700': '#c2410c', '800': '#9a3412', '900': '#7c2d12' },
  amber: { '50': '#fffbeb', '100': '#fef3c7', '200': '#fde68a', '300': '#fcd34d', '400': '#fbbf24', '500': '#f59e0b', '600': '#d97706', '700': '#b45309', '800': '#92400e', '900': '#78350f' },
  yellow: { '50': '#fefce8', '100': '#fef9c3', '200': '#fef08a', '300': '#fde047', '400': '#facc15', '500': '#eab308', '600': '#ca8a04', '700': '#a16207', '800': '#854d0e', '900': '#713f12' },
  green: { '50': '#f0fdf4', '100': '#dcfce7', '200': '#bbf7d0', '300': '#86efac', '400': '#4ade80', '500': '#22c55e', '600': '#16a34a', '700': '#15803d', '800': '#166534', '900': '#14532d' },
  emerald: { '50': '#ecfdf5', '100': '#d1fae5', '200': '#a7f3d0', '300': '#6ee7b7', '400': '#34d399', '500': '#10b981', '600': '#059669', '700': '#047857', '800': '#065f46', '900': '#064e3b' },
  teal: { '50': '#f0fdfa', '100': '#ccfbf1', '200': '#99f6e4', '300': '#5eead4', '400': '#2dd4bf', '500': '#14b8a6', '600': '#0d9488', '700': '#0f766e', '800': '#115e59', '900': '#134e4a' },
  cyan: { '50': '#ecfeff', '100': '#cffafe', '200': '#a5f3fc', '300': '#67e8f9', '400': '#22d3ee', '500': '#06b6d4', '600': '#0891b2', '700': '#0e7490', '800': '#155e75', '900': '#164e63' },
  sky: { '50': '#f0f9ff', '100': '#e0f2fe', '200': '#bae6fd', '300': '#7dd3fc', '400': '#38bdf8', '500': '#0ea5e9', '600': '#0284c7', '700': '#0369a1', '800': '#075985', '900': '#0c4a6e' },
  blue: { '50': '#eff6ff', '100': '#dbeafe', '200': '#bfdbfe', '300': '#93c5fd', '400': '#60a5fa', '500': '#3b82f6', '600': '#2563eb', '700': '#1d4ed8', '800': '#1e40af', '900': '#1e3a8a' },
  indigo: { '50': '#eef2ff', '100': '#e0e7ff', '200': '#c7d2fe', '300': '#a5b4fc', '400': '#818cf8', '500': '#6366f1', '600': '#4f46e5', '700': '#4338ca', '800': '#3730a3', '900': '#312e81' },
  violet: { '50': '#f5f3ff', '100': '#ede9fe', '200': '#ddd6fe', '300': '#c4b5fd', '400': '#a78bfa', '500': '#8b5cf6', '600': '#7c3aed', '700': '#6d28d9', '800': '#5b21b6', '900': '#4c1d95' },
  purple: { '50': '#faf5ff', '100': '#f3e8ff', '200': '#e9d5ff', '300': '#d8b4fe', '400': '#c084fc', '500': '#a855f7', '600': '#9333ea', '700': '#7e22ce', '800': '#6b21a8', '900': '#581c87' },
  pink: { '50': '#fdf2f8', '100': '#fce7f3', '200': '#fbcfe8', '300': '#f9a8d4', '400': '#f472b6', '500': '#ec4899', '600': '#db2777', '700': '#be185d', '800': '#9d174d', '900': '#831843' },
  rose: { '50': '#fff1f2', '100': '#ffe4e6', '200': '#fecdd3', '300': '#fda4af', '400': '#fb7185', '500': '#f43f5e', '600': '#e11d48', '700': '#be123c', '800': '#9f1239', '900': '#881337' },
}));

interface ThemeTokens {
  colors: Record<string, string>;
  spacing: Record<string, string>;
  radius: Record<string, string>;
  fonts: Record<string, string>;
  rawVars: Record<string, string>;
}

function escapeCssIdent(cls: string): string {
  return cls.replace(/([^a-zA-Z0-9_-])/g, '\\$1');
}

function parseArbitrary(token: string): string | null {
  if (!token.startsWith('[') || !token.endsWith(']')) return null;

  return token.slice(1, -1).replace(/_/g, ' ');
}

function resolveSpacing(raw: string, theme: ThemeTokens, negative = false): string | null {
  const sign = negative ? '-' : '';
  const arb = parseArbitrary(raw);

  if (arb !== null) return negative ? `calc(${arb} * -1)` : arb;

  if (theme.spacing[raw]) return negative ? `calc(${theme.spacing[raw]} * -1)` : theme.spacing[raw];

  if (raw === 'auto') return 'auto';

  if (raw === 'px') return `${sign}1px`;

  if (raw === '0') return '0px';

  if (raw === 'full') return `${sign}100%`;

  if (raw === 'screen') return `${sign}100vw`;

  if (raw === 'fit') return 'fit-content';

  if (raw === 'min') return 'min-content';

  if (raw === 'max') return 'max-content';

  const frac = raw.match(/^(\d+)\/(\d+)$/);

  if (frac) {
    const pct = Number(((Number(frac[1]) / Number(frac[2])) * 100).toFixed(4));

    return `${sign}${pct}%`;
  }

  if (/^\d+(?:\.\d+)?$/.test(raw)) {
    const rem = Number((parseFloat(raw) * 0.25).toFixed(4));

    return `${sign}${rem}rem`;
  }

  return null;
}

function resolveColor(raw: string, theme: ThemeTokens): string | null {
  const [basePart, opacityPart] = raw.split('/');
  let resolved: string | null = null;

  const arb = parseArbitrary(basePart);

  if (arb !== null) {
    resolved = arb;
  } else if (basePart === 'white') {
    resolved = '#ffffff';
  } else if (basePart === 'black') {
    resolved = '#000000';
  } else if (basePart === 'transparent') {
    resolved = 'transparent';
  } else if (basePart === 'current') {
    resolved = 'currentColor';
  } else if (theme.colors[basePart]) {
    resolved = theme.colors[basePart];
  } else {
    const m = basePart.match(/^([a-z]+)-(\d{2,3})$/);
    const shadeGroup = m ? PALETTE.get(m[1]) : undefined;
    const shade = m && shadeGroup ? shadeGroup[m[2]] : undefined;

    if (shade) {
      resolved = shade;
    }
  }

  if (!resolved) return null;

  if (opacityPart && /^\d+$/.test(opacityPart)) {
    return `color-mix(in oklab, ${resolved} ${opacityPart}%, transparent)`;
  }

  return resolved;
}

function compileUtilityDeclarations(rawUtil: string, theme: ThemeTokens): string | null {
  const negative = rawUtil.startsWith('-');
  const util = negative ? rawUtil.slice(1) : rawUtil;

  // Static layout & display utilities
  const STATIC = new Map<string, string>(Object.entries({
    block: 'display: block;',
    'inline-block': 'display: inline-block;',
    inline: 'display: inline;',
    flex: 'display: flex;',
    'inline-flex': 'display: inline-flex;',
    grid: 'display: grid;',
    'inline-grid': 'display: inline-grid;',
    hidden: 'display: none;',
    contents: 'display: contents;',
    table: 'display: table;',
    'flow-root': 'display: flow-root;',
    static: 'position: static;',
    relative: 'position: relative;',
    absolute: 'position: absolute;',
    fixed: 'position: fixed;',
    sticky: 'position: sticky;',
    'flex-row': 'flex-direction: row;',
    'flex-row-reverse': 'flex-direction: row-reverse;',
    'flex-col': 'flex-direction: column;',
    'flex-col-reverse': 'flex-direction: column-reverse;',
    'flex-wrap': 'flex-wrap: wrap;',
    'flex-wrap-reverse': 'flex-wrap: wrap-reverse;',
    'flex-nowrap': 'flex-wrap: nowrap;',
    'flex-1': 'flex: 1 1 0%;',
    'flex-auto': 'flex: 1 1 auto;',
    'flex-initial': 'flex: 0 1 auto;',
    'flex-none': 'flex: none;',
    grow: 'flex-grow: 1;',
    'grow-0': 'flex-grow: 0;',
    shrink: 'flex-shrink: 1;',
    'shrink-0': 'flex-shrink: 0;',
    'items-start': 'align-items: flex-start;',
    'items-end': 'align-items: flex-end;',
    'items-center': 'align-items: center;',
    'items-baseline': 'align-items: baseline;',
    'items-stretch': 'align-items: stretch;',
    'justify-start': 'justify-content: flex-start;',
    'justify-end': 'justify-content: flex-end;',
    'justify-center': 'justify-content: center;',
    'justify-between': 'justify-content: space-between;',
    'justify-around': 'justify-content: space-around;',
    'justify-evenly': 'justify-content: space-evenly;',
    'justify-stretch': 'justify-content: stretch;',
    'justify-items-start': 'justify-items: start;',
    'justify-items-end': 'justify-items: end;',
    'justify-items-center': 'justify-items: center;',
    'justify-items-stretch': 'justify-items: stretch;',
    'self-auto': 'align-self: auto;',
    'self-start': 'align-self: flex-start;',
    'self-end': 'align-self: flex-end;',
    'self-center': 'align-self: center;',
    'self-stretch': 'align-self: stretch;',
    'content-start': 'align-content: flex-start;',
    'content-end': 'align-content: flex-end;',
    'content-center': 'align-content: center;',
    'content-between': 'align-content: space-between;',
    'content-around': 'align-content: space-around;',
    'content-evenly': 'align-content: space-evenly;',
    'place-items-start': 'place-items: start;',
    'place-items-end': 'place-items: end;',
    'place-items-center': 'place-items: center;',
    'place-items-stretch': 'place-items: stretch;',
    'place-content-center': 'place-content: center;',
    'place-content-between': 'place-content: space-between;',
    'place-self-center': 'place-self: center;',
    'grid-cols-subgrid': 'grid-template-columns: subgrid;',
    'grid-rows-subgrid': 'grid-template-rows: subgrid;',
    'overflow-auto': 'overflow: auto;',
    'overflow-hidden': 'overflow: hidden;',
    'overflow-visible': 'overflow: visible;',
    'overflow-scroll': 'overflow: scroll;',
    'overflow-clip': 'overflow: clip;',
    'overflow-x-auto': 'overflow-x: auto;',
    'overflow-x-hidden': 'overflow-x: hidden;',
    'overflow-x-scroll': 'overflow-x: scroll;',
    'overflow-y-auto': 'overflow-y: auto;',
    'overflow-y-hidden': 'overflow-y: hidden;',
    'overflow-y-scroll': 'overflow-y: scroll;',
    'box-border': 'box-sizing: border-box;',
    'box-content': 'box-sizing: content-box;',
    '@container': 'container-type: inline-size;',
    'sr-only': 'position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0;',
    'not-sr-only': 'position: static; width: auto; height: auto; padding: 0; margin: 0; overflow: visible; clip: auto; white-space: normal;',
    'pointer-events-none': 'pointer-events: none;',
    'pointer-events-auto': 'pointer-events: auto;',
    'cursor-pointer': 'cursor: pointer;',
    'cursor-not-allowed': 'cursor: not-allowed;',
    'cursor-default': 'cursor: default;',
    'select-none': 'user-select: none;',
    'text-left': 'text-align: left;',
    'text-center': 'text-align: center;',
    'text-right': 'text-align: right;',
    'text-justify': 'text-align: justify;',
    uppercase: 'text-transform: uppercase;',
    lowercase: 'text-transform: lowercase;',
    capitalize: 'text-transform: capitalize;',
    'normal-case': 'text-transform: none;',
    underline: 'text-decoration-line: underline;',
    'no-underline': 'text-decoration-line: none;',
    'line-through': 'text-decoration-line: line-through;',
    italic: 'font-style: italic;',
    'not-italic': 'font-style: normal;',
    truncate: 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;',
    'whitespace-nowrap': 'white-space: nowrap;',
    'whitespace-normal': 'white-space: normal;',
    'whitespace-pre-wrap': 'white-space: pre-wrap;',
    'break-words': 'overflow-wrap: break-word;',
    'break-all': 'word-break: break-all;',
    'object-cover': 'object-fit: cover;',
    'object-contain': 'object-fit: contain;',
    'object-fill': 'object-fit: fill;',
    'aspect-video': 'aspect-ratio: 16 / 9;',
    'aspect-square': 'aspect-ratio: 1 / 1;',
    'aspect-auto': 'aspect-ratio: auto;',
    border: 'border-width: 1px; border-style: solid;',
    'border-t': 'border-top-width: 1px; border-top-style: solid;',
    'border-r': 'border-right-width: 1px; border-right-style: solid;',
    'border-b': 'border-bottom-width: 1px; border-bottom-style: solid;',
    'border-l': 'border-left-width: 1px; border-left-style: solid;',
    'border-solid': 'border-style: solid;',
    'border-dashed': 'border-style: dashed;',
    'border-dotted': 'border-style: dotted;',
    'border-none': 'border-style: none;',
    'outline-none': 'outline: 2px solid transparent; outline-offset: 2px;',
    visible: 'visibility: visible;',
    invisible: 'visibility: hidden;',
    isolate: 'isolation: isolate;',
    'transition-colors': 'transition-property: color, background-color, border-color; transition-duration: 150ms;',
    'transition-all': 'transition-property: all; transition-duration: 150ms;',
    transition: 'transition-property: color, background-color, border-color, opacity, box-shadow, transform; transition-duration: 150ms;',
  }));

  const staticDecl = STATIC.get(rawUtil);

  if (staticDecl) return staticDecl;

  // Padding & Margin
  const padMap = new Map<string, string[]>(Object.entries({
    p: ['padding'],
    px: ['padding-left', 'padding-right'],
    py: ['padding-top', 'padding-bottom'],
    pt: ['padding-top'],
    pr: ['padding-right'],
    pb: ['padding-bottom'],
    pl: ['padding-left'],
    ps: ['padding-inline-start'],
    pe: ['padding-inline-end'],
    m: ['margin'],
    mx: ['margin-left', 'margin-right'],
    my: ['margin-top', 'margin-bottom'],
    mt: ['margin-top'],
    mr: ['margin-right'],
    mb: ['margin-bottom'],
    ml: ['margin-left'],
    ms: ['margin-inline-start'],
    me: ['margin-inline-end'],
  }));

  const spaceMatch = util.match(/^(p[xytrblse]?|m[xytrblse]?)-(.+)$/);

  if (spaceMatch) {
    const props = padMap.get(spaceMatch[1]);
    const val = props ? resolveSpacing(spaceMatch[2], theme, negative) : null;

    if (props && val) return props.map((p) => `${p}: ${val};`).join(' ');
  }

  // Sizing: w, h, size, min-w, max-w, min-h, max-h
  const sizeMatch = util.match(/^(w|h|size|min-w|max-w|min-h|max-h|basis)-(.+)$/);

  if (sizeMatch) {
    const [, kind, rest] = sizeMatch;
    const maxW = kind === 'max-w' ? MAX_WIDTHS.get(rest) : undefined;

    if (maxW) return `max-width: ${maxW};`;
    let val = resolveSpacing(rest, theme, negative);

    if (rest === 'screen' && (kind === 'h' || kind === 'min-h' || kind === 'max-h')) val = '100vh';

    if (rest === 'dvh' && (kind === 'h' || kind === 'min-h')) val = '100dvh';

    if (val) {
      if (kind === 'size') return `width: ${val}; height: ${val};`;

      const prop =
        kind === 'w' ? 'width'
          : kind === 'h' ? 'height'
            : kind === 'min-w' ? 'min-width'
              : kind === 'max-w' ? 'max-width'
                : kind === 'min-h' ? 'min-height'
                  : kind === 'max-h' ? 'max-height'
                    : 'flex-basis';

      return `${prop}: ${val};`;
    }
  }

  // Insets & positioning
  const insetMatch = util.match(/^(inset|inset-x|inset-y|top|right|bottom|left)-(.+)$/);

  if (insetMatch) {
    const val = resolveSpacing(insetMatch[2], theme, negative);

    if (val) {
      if (insetMatch[1] === 'inset-x') return `left: ${val}; right: ${val};`;

      if (insetMatch[1] === 'inset-y') return `top: ${val}; bottom: ${val};`;

      return `${insetMatch[1]}: ${val};`;
    }
  }

  // Gap
  const gapMatch = util.match(/^(gap|gap-x|gap-y)-(.+)$/);

  if (gapMatch) {
    const val = resolveSpacing(gapMatch[2], theme, false);

    if (val) {
      const prop = gapMatch[1] === 'gap-x' ? 'column-gap' : gapMatch[1] === 'gap-y' ? 'row-gap' : 'gap';

      return `${prop}: ${val};`;
    }
  }

  // Grid template columns/rows & spans
  if (util.startsWith('grid-cols-')) {
    const rest = util.slice(10);
    const arb = parseArbitrary(rest);

    if (arb) return `grid-template-columns: ${arb};`;

    if (rest === 'none') return 'grid-template-columns: none;';

    if (/^\d+$/.test(rest)) return `grid-template-columns: repeat(${rest}, minmax(0, 1fr));`;
  }

  if (util.startsWith('grid-rows-')) {
    const rest = util.slice(10);
    const arb = parseArbitrary(rest);

    if (arb) return `grid-template-rows: ${arb};`;

    if (rest === 'none') return 'grid-template-rows: none;';

    if (/^\d+$/.test(rest)) return `grid-template-rows: repeat(${rest}, minmax(0, 1fr));`;
  }

  if (util.startsWith('col-span-')) {
    const rest = util.slice(9);

    if (rest === 'full') return 'grid-column: 1 / -1;';

    if (/^\d+$/.test(rest)) return `grid-column: span ${rest} / span ${rest};`;
  }

  if (util.startsWith('row-span-')) {
    const rest = util.slice(9);

    if (rest === 'full') return 'grid-row: 1 / -1;';

    if (/^\d+$/.test(rest)) return `grid-row: span ${rest} / span ${rest};`;
  }

  // Z-index & order
  if (util.startsWith('z-')) {
    const rest = util.slice(2);
    const val = parseArbitrary(rest) ?? (rest === 'auto' || /^\d+$/.test(rest) ? `${negative ? '-' : ''}${rest}` : null);

    if (val) return `z-index: ${val};`;
  }

  if (util.startsWith('order-')) {
    const rest = util.slice(6);

    if (rest === 'first') return 'order: -9999;';

    if (rest === 'last') return 'order: 9999;';

    if (rest === 'none') return 'order: 0;';

    if (/^\d+$/.test(rest)) return `order: ${negative ? '-' : ''}${rest};`;
  }

  // Opacity
  if (util.startsWith('opacity-')) {
    const rest = util.slice(8);
    const arb = parseArbitrary(rest);

    if (arb) return `opacity: ${arb};`;

    if (/^\d+$/.test(rest)) return `opacity: ${Number(rest) / 100};`;
  }

  // Border radius
  if (util === 'rounded' || util.startsWith('rounded-')) {
    const rest = util === 'rounded' ? 'DEFAULT' : util.slice(8);
    const arb = parseArbitrary(rest);
    const val = arb ?? theme.radius[rest] ?? RADII.get(rest) ?? null;

    if (val) return `border-radius: ${val};`;
  }

  // Border width & color
  if (util.startsWith('border-')) {
    const rest = util.slice(7);
    const arb = parseArbitrary(rest);

    if (arb && /^\d/.test(arb)) return `border-width: ${arb}; border-style: solid;`;

    if (/^\d+$/.test(rest)) return `border-width: ${rest}px; border-style: solid;`;
    const color = resolveColor(rest, theme);

    if (color) return `border-color: ${color};`;
  }

  // Background color
  if (util.startsWith('bg-')) {
    const color = resolveColor(util.slice(3), theme);

    if (color) return `background-color: ${color};`;
  }

  // Text size or color
  if (util.startsWith('text-')) {
    const rest = util.slice(5);
    const fontSize = FONT_SIZES.get(rest);

    if (fontSize) {
      return `font-size: ${fontSize[0]}; line-height: ${fontSize[1]};`;
    }

    const arb = parseArbitrary(rest);

    if (arb && /^\d|clamp\(|calc\(/.test(arb)) return `font-size: ${arb};`;

    const color = resolveColor(rest, theme);

    if (color) return `color: ${color};`;
  }

  // Font weight & family
  if (util.startsWith('font-')) {
    const rest = util.slice(5);
    const weight = FONT_WEIGHTS.get(rest);

    if (weight) return `font-weight: ${weight};`;

    if (rest === 'sans') return 'font-family: ui-sans-serif, system-ui, sans-serif;';

    if (rest === 'serif') return 'font-family: ui-serif, Georgia, serif;';

    if (rest === 'mono') return 'font-family: ui-monospace, monospace;';

    if (theme.fonts[rest]) return `font-family: ${theme.fonts[rest]};`;
  }

  // Line height & letter spacing
  if (util.startsWith('leading-')) {
    const rest = util.slice(8);

    const leadingMap = new Map<string, string>([
      ['none', '1'],
      ['tight', '1.25'],
      ['snug', '1.375'],
      ['normal', '1.5'],
      ['relaxed', '1.625'],
      ['loose', '2'],
    ]);

    const val = parseArbitrary(rest) ?? leadingMap.get(rest) ?? resolveSpacing(rest, theme);

    if (val) return `line-height: ${val};`;
  }

  if (util.startsWith('tracking-')) {
    const rest = util.slice(9);

    const trackMap = new Map<string, string>([
      ['tighter', '-0.05em'],
      ['tight', '-0.025em'],
      ['normal', '0em'],
      ['wide', '0.025em'],
      ['wider', '0.05em'],
      ['widest', '0.1em'],
    ]);

    const val = parseArbitrary(rest) ?? trackMap.get(rest) ?? null;

    if (val) return `letter-spacing: ${val};`;
  }

  // Line clamp
  if (util.startsWith('line-clamp-')) {
    const rest = util.slice(11);

    if (rest === 'none') return 'overflow: visible; display: block; -webkit-line-clamp: none;';

    if (/^\d+$/.test(rest)) return `overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: ${rest};`;
  }

  // Shadows
  if (util === 'shadow' || util.startsWith('shadow-')) {
    const rest = util === 'shadow' ? 'DEFAULT' : util.slice(7);
    const shadow = SHADOWS.get(rest);

    if (shadow) return `box-shadow: ${shadow};`;
  }

  // Outline & Ring
  if (util.startsWith('outline-')) {
    const rest = util.slice(8);

    if (/^\d+$/.test(rest)) return `outline-width: ${rest}px; outline-style: solid;`;

    if (rest.startsWith('offset-')) {
      const off = rest.slice(7);

      if (/^\d+$/.test(off)) return `outline-offset: ${off}px;`;
    }

    const color = resolveColor(rest, theme);

    if (color) return `outline-color: ${color};`;
  }

  // Arbitrary CSS property syntax: [property:value]
  const arbProp = parseArbitrary(rawUtil);

  if (arbProp && arbProp.includes(':')) {
    const idx = arbProp.indexOf(':');

    return `${arbProp.slice(0, idx).trim()}: ${arbProp.slice(idx + 1).trim()};`;
  }

  return null;
}

interface SplitVariantResult {
  variants: string[];
  utility: string;
}

function splitVariants(className: string): SplitVariantResult {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;

  for (let i = 0; i < className.length; i++) {
    const ch = className[i];

    if (ch === '[') depth++;
    else if (ch === ']') depth = Math.max(0, depth - 1);

    if (ch === ':' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }

  return { variants: parts, utility: cur };
}

interface ExtractedThemeResult {
  theme: ThemeTokens;
  cleanedCss: string;
  customDarkSelector: string | null;
}

function extractThemeTokens(css: string): ExtractedThemeResult {
  const theme: ThemeTokens = { colors: {}, spacing: {}, radius: {}, fonts: {}, rawVars: {} };
  let customDarkSelector: string | null = null;

  let cleanedCss = css.replace(TAILWIND_IMPORT_RE, '');

  // Parse @custom-variant dark (...)
  cleanedCss = cleanedCss.replace(/@custom-variant\s+dark\s*\(([^;]+)\)\s*;/gi, (_m, expr) => {
    const trimmed = String(expr || '').trim();

    if (trimmed) customDarkSelector = trimmed;

    return '';
  });

  // Parse @theme { ... } blocks into :root variables + utility tokens
  cleanedCss = cleanedCss.replace(/@theme\s*\{([\s\S]*?)\}/gi, (_m, body) => {
    const varRegex = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);?/g;
    let vm: RegExpExecArray | null;

    while ((vm = varRegex.exec(body)) !== null) {
      const name = vm[1].trim();
      const val = vm[2].trim();
      theme.rawVars[name] = val;

      if (name.startsWith('--color-')) theme.colors[name.slice(8)] = val;
      else if (name.startsWith('--spacing-')) theme.spacing[name.slice(10)] = val;
      else if (name.startsWith('--radius-')) theme.radius[name.slice(9)] = val;
      else if (name.startsWith('--font-')) theme.fonts[name.slice(7)] = val;
    }

    return '';
  });

  return { theme, cleanedCss, customDarkSelector };
}

function extractClassesFromHtml(html: string): string[] {
  const classes = new Set<string>();
  const re = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let m: RegExpExecArray | null;

  while ((m = re.exec(html || '')) !== null) {
    const raw = (m[1] ?? m[2] ?? '').trim();

    if (!raw) continue;

    for (const token of raw.split(/\s+/)) {
      if (token) classes.add(token);
    }
  }

  return Array.from(classes);
}

/**
 * Returns true if the CSS contains Tailwind CSS v4 directives (`@import 'tailwindcss'` or `@theme`).
 */
export function hasTailwindDirectives(css: string): boolean {
  return Boolean(css) && (/@import\s+['"]tailwindcss/i.test(css) || /@theme\s*\{/i.test(css));
}

/**
 * Compiles Tailwind utility classes found in `html` when `css` imports Tailwind or defines `@theme`.
 * Returns standard CSS ready for both `BrowserPreview` and `evaluateCode`.
 */
export function compileTailwindCss(html: string, css: string): string {
  if (!hasTailwindDirectives(css)) return css || '';

  const { theme, cleanedCss } = extractThemeTokens(css);
  const classes = extractClassesFromHtml(html);

  const rootVars = Object.entries(theme.rawVars);
  const baseRules: string[] = [];
  const mediaRules: string[] = [];

  if (rootVars.length > 0) {
    baseRules.push(`:root { ${rootVars.map(([k, v]) => `${k}: ${v};`).join(' ')} }`);
  }

  for (const cls of classes) {
    const { variants, utility } = splitVariants(cls);
    const decls = compileUtilityDeclarations(utility, theme);

    if (!decls) continue;

    let selector = `.${escapeCssIdent(cls)}`;
    const wrappers: string[] = [];

    for (const v of variants) {
      const bp = BREAKPOINTS.get(v);
      const cbp = CONTAINER_BREAKPOINTS.get(v);

      if (bp) {
        wrappers.push(`@media (min-width: ${bp})`);
      } else if (cbp) {
        wrappers.push(`@container (min-width: ${cbp})`);
      } else if (v === 'dark') {
        selector = `.dark ${selector}, [data-theme="dark"] ${selector}`;
      } else if (v === 'motion-reduce') {
        wrappers.push('@media (prefers-reduced-motion: reduce)');
      } else if (v === 'motion-safe') {
        wrappers.push('@media (prefers-reduced-motion: no-preference)');
      } else if (v === 'group-hover') {
        selector = `.group:hover ${selector}`;
      } else if (v === 'group-focus-within') {
        selector = `.group:focus-within ${selector}`;
      } else if (v === 'peer-checked') {
        selector = `.peer:checked ~ ${selector}`;
      } else if (v === 'before' || v === 'after' || v === 'placeholder') {
        selector = `${selector}::${v}`;
      } else if (v === 'odd') {
        selector = `${selector}:nth-child(odd)`;
      } else if (v === 'even') {
        selector = `${selector}:nth-child(even)`;
      } else if (v === 'first') {
        selector = `${selector}:first-child`;
      } else if (v === 'last') {
        selector = `${selector}:last-child`;
      } else if (v === 'open') {
        selector = `${selector}[open]`;
      } else if (v === 'aria-expanded') {
        selector = `${selector}[aria-expanded="true"]`;
      } else if (v === 'aria-selected') {
        selector = `${selector}[aria-selected="true"]`;
      } else if (v === 'aria-current') {
        selector = `${selector}[aria-current="page"]`;
      } else if (v.startsWith('aria-[') && v.endsWith(']')) {
        selector = `${selector}[aria-${v.slice(6, -1)}]`;
      } else if (v.startsWith('data-[') && v.endsWith(']')) {
        selector = `${selector}[data-${v.slice(6, -1)}]`;
      } else if (v.startsWith('has-[') && v.endsWith(']')) {
        selector = `${selector}:has(${v.slice(5, -1)})`;
      } else {
        selector = `${selector}:${v}`;
      }
    }

    let rule = `${selector} { ${decls} }`;

    for (const w of wrappers.reverse()) {
      rule = `${w} { ${rule} }`;
    }

    if (wrappers.length > 0) {
      mediaRules.push(rule);
    } else {
      baseRules.push(rule);
    }
  }

  return [baseRules.join('\n'), mediaRules.join('\n'), cleanedCss.trim()].filter(Boolean).join('\n\n');
}

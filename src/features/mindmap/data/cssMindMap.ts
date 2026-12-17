import type { MindMapConfig } from '../mindMap';

export interface CssPropertyValue {
  name: string;
  values: string;
  note: string;
}

export interface CssPropertyNode {
  property: string;
  name: string;
  summary: string;
  values: CssPropertyValue[];
  example: string;
}

export interface CssMindMapCategory {
  id: string;
  title: string;
  color: string;
  description: string;
  items: CssPropertyNode[];
}

export const CSS_MIND_MAP: CssMindMapCategory[] = [
  {
    id: 'selectors',
    title: 'Selectors, Cascade & Variables',
    color: '#2563EB',
    description: 'Targeting elements, specificity rules, pseudo-states, and reusable CSS custom properties.',
    items: [
      {
        property: 'Selectors & Combinators',
        name: 'Element, Class, ID & Combinators',
        summary: 'Match elements directly or by their relationship in the DOM tree.',
        values: [
          { name: 'Basic', values: 'tag, .class, #id, *', note: 'Specificity: ID (100) > Class/Attr/Pseudo (10) > Tag (1)' },
          { name: 'Descendant / Child', values: 'A B, A > B', note: 'Space matches any nested descendant; > matches direct children only' },
          { name: 'Sibling', values: 'A + B, A ~ B', note: '+ matches immediately following sibling; ~ matches any following sibling' },
          { name: 'Attribute', values: '[type="email"], [data-state^="open"]', note: 'Target elements by attribute presence or value prefix/suffix' }
        ],
        example: `.card > h2 + p {\n  color: #334155;\n}`
      },
      {
        property: 'Pseudo-Classes',
        name: 'Interactive & Structural States',
        summary: 'Style elements based on user interaction, form state, or tree position.',
        values: [
          { name: 'Interaction', values: ':hover, :active, :focus, :focus-visible', note: ':focus-visible shows focus ring only for keyboard navigation' },
          { name: 'Structural', values: ':first-child, :last-child, :nth-child(odd)', note: 'Select siblings by index or pattern (2n, 3n+1)' },
          { name: 'Form State', values: ':checked, :disabled, :invalid, :placeholder-shown', note: 'React to input validation and toggle states without JS' },
          { name: 'Modern Logic', values: ':is(), :where(), :not(), :has()', note: ':has() acts as a parent selector based on child state' }
        ],
        example: `.card:has(input:checked) {\n  border-color: #2563eb;\n}`
      },
      {
        property: 'Pseudo-Elements',
        name: 'Generated Sub-Elements',
        summary: 'Style specific parts of an element or insert decorative content.',
        values: [
          { name: '::before / ::after', values: 'content: "";', note: 'Requires content property; great for badges, dividers, and overlays' },
          { name: '::placeholder', values: 'color, opacity', note: 'Styles hint text inside input and textarea fields' },
          { name: '::selection', values: 'background, color', note: 'Customizes highlight colors when the user selects text' }
        ],
        example: `.badge::before {\n  content: "● ";\n  color: #10b981;\n}`
      },
      {
        property: '--custom-property & var()',
        name: 'CSS Variables & Math',
        summary: 'Define reusable design tokens and compute dynamic values in CSS.',
        values: [
          { name: '--token', values: ':root { --brand: #2563eb; }', note: 'Scoped to selector and inherited down the DOM tree' },
          { name: 'var()', values: 'var(--brand, #000)', note: 'Reads custom property with an optional fallback value' },
          { name: 'calc() / clamp()', values: 'calc(100% - 2rem), clamp(1rem, 2vw, 2rem)', note: 'Mix units dynamically or clamp fluid typography/spacing' }
        ],
        example: `:root {\n  --radius: 12px;\n}\n.panel {\n  border-radius: var(--radius);\n}`
      }
    ]
  },
  {
    id: 'box-model',
    title: 'Box Model, Padding, Rounding & Sizing',
    color: '#059669',
    description: 'Content box, padding, margin, borders, rounded corners, and responsive units.',
    items: [
      {
        property: 'box-sizing',
        name: 'Box Sizing Model',
        summary: 'Controls whether width and height include padding and border.',
        values: [
          { name: 'border-box', values: 'Recommended default', note: 'Width & height include content + padding + border' },
          { name: 'content-box', values: 'Browser default', note: 'Padding and border add extra size outside width/height' }
        ],
        example: `*, *::before, *::after {\n  box-sizing: border-box;\n}`
      },
      {
        property: 'padding',
        name: 'Inner Spacing (Padding)',
        summary: 'Creates breathing room inside an element between content and border.',
        values: [
          { name: 'Shorthand', values: '1 | 2 | 4 values', note: '16px (all), 12px 24px (y x), 8px 16px 12px 16px (t r b l)' },
          { name: 'Logical', values: 'padding-inline, padding-block', note: 'Writing-mode aware horizontal (inline) and vertical (block) padding' }
        ],
        example: `.btn {\n  padding: 0.75rem 1.25rem;\n}`
      },
      {
        property: 'margin',
        name: 'Outer Spacing (Margin)',
        summary: 'Pushes neighboring elements away outside the border.',
        values: [
          { name: 'Auto Centering', values: 'margin-inline: auto;', note: 'Horizontally centers block elements with a set width' },
          { name: 'Collapse', values: 'Vertical margins merge', note: 'Adjacent block vertical margins collapse to the larger value (not in flex/grid)' },
          { name: 'Negative', values: 'margin-top: -12px;', note: 'Pulls an element closer or overlaps adjacent boxes' }
        ],
        example: `.container {\n  max-width: 1120px;\n  margin-inline: auto;\n}`
      },
      {
        property: 'border & outline',
        name: 'Borders & Focus Outlines',
        summary: 'Draws strokes around boxes without or with layout impact.',
        values: [
          { name: 'border', values: '2px solid #0f172a', note: 'width | style (solid, dashed, dotted) | color; takes space in box' },
          { name: 'outline', values: '2px solid #3b82f6; outline-offset: 2px;', note: 'Draws outside border without shifting layout; ideal for focus states' }
        ],
        example: `.input:focus-visible {\n  outline: 2px solid #2563eb;\n  outline-offset: 2px;\n}`
      },
      {
        property: 'border-radius',
        name: 'Rounded Corners',
        summary: 'Rounds the outer corners of an element box and its background/border.',
        values: [
          { name: 'Uniform / Per-Corner', values: '12px | 12px 12px 0 0', note: 'Supports 1 to 4 values (TL TR BR BL)' },
          { name: 'Pill & Circle', values: '9999px (pill) | 50% (circle)', note: '50% creates a circle on square elements, ellipse on rectangles' },
          { name: 'Elliptical', values: '24px / 12px', note: 'Slash separates horizontal and vertical corner radii' }
        ],
        example: `.pill-badge {\n  border-radius: 9999px;\n}`
      },
      {
        property: 'Sizing & Units',
        name: 'Width, Height, Aspect Ratio & Units',
        summary: 'Controls element dimensions and fluid scaling.',
        values: [
          { name: 'Constraints', values: 'width, min-width, max-width, min-height', note: 'Prefer max-width + width: 100% for responsive containers' },
          { name: 'Intrinsic Keywords', values: 'fit-content, min-content, max-content', note: 'Size boxes cleanly to their content' },
          { name: 'aspect-ratio', values: '16 / 9, 1 / 1', note: 'Maintains proportional height/width automatically' },
          { name: 'Units', values: 'px, rem, em, %, vw, dvh, ch', note: 'rem scales from root html font-size; dvh adapts to mobile address bars' }
        ],
        example: `.video-frame {\n  width: 100%;\n  aspect-ratio: 16 / 9;\n}`
      }
    ]
  },
  {
    id: 'typography',
    title: 'Typography & Text',
    color: '#7C3AED',
    description: 'Font stacks, scale, weight, spacing, alignment, and text truncation.',
    items: [
      {
        property: 'Font Properties',
        name: 'Family, Size, Weight & Line Height',
        summary: 'Core typographic controls for readability and visual hierarchy.',
        values: [
          { name: 'font-family', values: '"Inter", system-ui, sans-serif', note: 'Always include fallback generic family' },
          { name: 'font-size', values: '1rem, clamp(1.5rem, 4vw, 3rem)', note: 'Use rem for accessibility; clamp() for fluid headings' },
          { name: 'font-weight', values: '400 (normal), 600 (semibold), 700 (bold)', note: 'Variable fonts support any weight 100 to 900' },
          { name: 'line-height', values: '1.5 (body), 1.15 (headings)', note: 'Unitless numbers scale proportionally with font-size' }
        ],
        example: `h1 {\n  font-size: clamp(1.75rem, 3vw, 2.75rem);\n  line-height: 1.15;\n  letter-spacing: -0.02em;\n}`
      },
      {
        property: 'Text Alignment & Truncation',
        name: 'Align, Overflow & Line Clamp',
        summary: 'Control horizontal alignment, wrapping, and multi-line ellipsis.',
        values: [
          { name: 'text-align', values: 'left, center, right, start, end', note: 'start/end adapt automatically to RTL languages' },
          { name: 'Single-Line Ellipsis', values: 'white-space: nowrap; overflow: hidden; text-overflow: ellipsis;', note: 'Requires constrained width and hidden overflow' },
          { name: 'Multi-Line Clamp', values: 'line-clamp: 2; (with -webkit-box)', note: 'Truncates long descriptions cleanly after N lines' },
          { name: 'Wrapping', values: 'text-wrap: balance | pretty; overflow-wrap: anywhere;', note: 'Balances multi-line headings and stops long URLs from overflowing' }
        ],
        example: `.truncate {\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}`
      }
    ]
  },
  {
    id: 'colors-backgrounds',
    title: 'Colors, Gradients & Surfaces',
    color: '#D97706',
    description: 'Modern color spaces, multi-stop gradients, background sizing, and blend modes.',
    items: [
      {
        property: 'Color Formats',
        name: 'Hex, RGB, HSL & OKLCH',
        summary: 'Specify solid and translucent colors across sRGB and wide-gamut spaces.',
        values: [
          { name: 'Hex & RGB', values: '#2563eb, rgb(37 99 235 / 0.8)', note: 'Modern space-separated syntax uses / for alpha opacity' },
          { name: 'HSL', values: 'hsl(221 83% 53%)', note: 'Hue (0 to 360), Saturation %, Lightness %: intuitive for themes' },
          { name: 'OKLCH & color-mix()', values: 'oklch(62% 0.21 255), color-mix(in oklch, var(--brand) 20%, white)', note: 'Perceptually uniform wide-gamut colors and dynamic tinting' },
          { name: 'light-dark() & currentColor', values: 'light-dark(#0f172a, #f8fafc)', note: 'Switches automatically with color-scheme: light dark' }
        ],
        example: `.chip {\n  color: oklch(48% 0.2 260);\n  background: oklch(95% 0.03 260);\n}`
      },
      {
        property: 'background & Gradients',
        name: 'Images, Gradients & Positioning',
        summary: 'Layer colors, SVG/bitmap images, and smooth CSS gradients.',
        values: [
          { name: 'linear-gradient', values: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', note: 'Directional color transitions with optional stop %' },
          { name: 'radial / conic', values: 'radial-gradient(...), conic-gradient(...)', note: 'Spotlights, glows, and pie/ring progress indicators' },
          { name: 'background-size', values: 'cover, contain, 100% auto', note: 'cover fills box without distortion; contain fits whole image' },
          { name: 'background-clip', values: 'text (with transparent color)', note: 'Clips a gradient directly into heading text' }
        ],
        example: `.hero-bg {\n  background: linear-gradient(135deg, #0f172a, #1e293b);\n  background-size: cover;\n}`
      }
    ]
  },
  {
    id: 'effects-blur',
    title: 'Blur, Shadows, Filters & Clipping',
    color: '#0891B2',
    description: 'Elevation shadows, element filters, frosted glass backdrop blur, and custom shapes.',
    items: [
      {
        property: 'box-shadow & text-shadow',
        name: 'Elevation & Inset Shadows',
        summary: 'Add depth, soft elevation, or crisp tactile borders using shadows.',
        values: [
          { name: 'Syntax', values: 'x y blur spread color', note: 'e.g. 0 10px 25px -5px rgb(0 0 0 / 0.15)' },
          { name: 'inset', values: 'inset 0 2px 4px rgb(0 0 0 / 0.1)', note: 'Draws shadow inside the box for pressed or recessed surfaces' },
          { name: 'Layered Shadows', values: 'Comma-separated list', note: 'Combine a tight crisp shadow with a wide soft shadow for realism' }
        ],
        example: `.card {\n  box-shadow:\n    0 1px 2px rgb(0 0 0 / 0.06),\n    0 12px 24px -8px rgb(0 0 0 / 0.12);\n}`
      },
      {
        property: 'filter',
        name: 'Element Visual Filters',
        summary: 'Apply blur, brightness, contrast, or drop-shadows to the element itself.',
        values: [
          { name: 'blur()', values: 'filter: blur(8px);', note: 'Gaussian blur on the element and its children' },
          { name: 'Color Adjust', values: 'brightness(1.1) contrast(1.05) saturate(1.2) grayscale(100%)', note: 'Chain multiple filter functions space-separated' },
          { name: 'drop-shadow()', values: 'filter: drop-shadow(0 4px 8px rgb(0 0 0 / 0.25));', note: 'Follows transparent PNG/SVG alpha shapes unlike box-shadow' }
        ],
        example: `.muted-img {\n  filter: grayscale(100%) contrast(1.1);\n}`
      },
      {
        property: 'backdrop-filter',
        name: 'Frosted Glass (Backdrop Blur)',
        summary: 'Blurs or adjusts whatever is rendered behind a semi-transparent element.',
        values: [
          { name: 'blur()', values: 'backdrop-filter: blur(12px);', note: 'Requires semi-transparent background (e.g. rgb(255 255 255 / 0.7))' },
          { name: 'Glass Combo', values: 'blur(16px) saturate(180%)', note: 'Classic macOS/iOS frosted glass vibrancy effect' }
        ],
        example: `.glass-nav {\n  background: rgb(255 255 255 / 0.72);\n  backdrop-filter: blur(12px) saturate(160%);\n}`
      },
      {
        property: 'opacity, clip-path & mask',
        name: 'Transparency & Shape Masking',
        summary: 'Control element visibility or clip it to polygons, circles, or gradients.',
        values: [
          { name: 'opacity', values: '0 to 1 (e.g. 0.5)', note: 'Fades entire element; GPU-friendly for animations' },
          { name: 'clip-path', values: 'circle(50%), polygon(...), inset(0 round 12px)', note: 'Crops element to any geometric shape' },
          { name: 'mix-blend-mode', values: 'multiply, screen, overlay', note: 'Blends element pixels with layers underneath' }
        ],
        example: `.avatar-hex {\n  clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);\n}`
      }
    ]
  },
  {
    id: 'layout',
    title: 'Flexbox, Grid & Positioning',
    color: '#DC2626',
    description: 'Modern 1D/2D layouts, sticky headers, z-index stacking, and overflow control.',
    items: [
      {
        property: 'display Modes',
        name: 'Flow, Inline, Flex, Grid & Contents',
        summary: 'Determines how an element participates in layout and formats its children.',
        values: [
          { name: 'block / inline / inline-block', values: 'Classic document flow', note: 'inline ignores width/height; inline-block respects both while sitting inline' },
          { name: 'flex / grid', values: '1D / 2D layout engines', note: 'Turns children into flex or grid items with native gap support' },
          { name: 'none / contents / flow-root', values: 'Visibility & BFC', note: 'flow-root creates a clean Block Formatting Context; contents promotes children' }
        ],
        example: `.wrapper {\n  display: flow-root;\n}`
      },
      {
        property: 'Flexbox (display: flex)',
        name: '1D Flexible Box Layout',
        summary: 'Align, distribute, and wrap items along a single row or column axis.',
        values: [
          { name: 'flex-direction', values: 'row | column | row-reverse', note: 'Sets main axis direction' },
          { name: 'justify-content', values: 'flex-start | center | space-between | space-evenly', note: 'Distributes space along the main axis' },
          { name: 'align-items', values: 'stretch | center | flex-start | baseline', note: 'Aligns items along the cross axis' },
          { name: 'flex-wrap & gap', values: 'flex-wrap: wrap; gap: 1rem;', note: 'Wraps overflowing items and adds clean spacing without margins' },
          { name: 'Child flex', values: 'flex: 1 (grow shrink basis)', note: 'flex: 1 lets a child expand to fill remaining space' }
        ],
        example: `.toolbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 1rem;\n}`
      },
      {
        property: 'CSS Grid (display: grid)',
        name: '2D Grid Layout',
        summary: 'Define explicit rows, columns, and responsive auto-fitting card grids.',
        values: [
          { name: 'grid-template-columns', values: 'repeat(3, 1fr) | 260px 1fr', note: 'fr divides remaining free space proportionally' },
          { name: 'Responsive Auto-Fit', values: 'repeat(auto-fit, minmax(240px, 1fr))', note: 'Creates responsive columns with zero media queries' },
          { name: 'Spanning & Subgrid', values: 'grid-column: span 2; grid-template-rows: subgrid;', note: 'subgrid aligns nested card internals to the outer grid tracks' },
          { name: 'place-items', values: 'place-items: center;', note: 'Shorthand for align-items + justify-items' }
        ],
        example: `.bento {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));\n  gap: 1.25rem;\n}`
      },
      {
        property: 'position & z-index',
        name: 'Positioning & Stacking Order',
        summary: 'Pin headers, float badges, or anchor overlays relative to a parent.',
        values: [
          { name: 'relative', values: 'Establishes anchor + z-index', note: 'Offsets from normal flow without leaving a gap' },
          { name: 'absolute', values: 'inset: 0; / top: 8px; right: 8px;', note: 'Positions relative to nearest positioned ancestor' },
          { name: 'fixed / sticky', values: 'position: sticky; top: 0;', note: 'fixed pins to viewport; sticky sticks inside its scroll container' },
          { name: 'z-index & Stacking Context', values: 'z-index: 50; isolation: isolate;', note: 'isolation: isolate creates a clean stacking boundary without side effects' }
        ],
        example: `.sticky-header {\n  position: sticky;\n  top: 0;\n  z-index: 40;\n}`
      },
      {
        property: 'overflow',
        name: 'Overflow & Scroll Containers',
        summary: 'Control how content that exceeds its container bounds behaves.',
        values: [
          { name: 'overflow', values: 'visible | hidden | auto | clip', note: 'auto shows scrollbars only when needed; clip prevents scrolling without creating a scroll container' },
          { name: 'overscroll-behavior', values: 'contain', note: 'Stops modal scrolling from chaining to the page body' }
        ],
        example: `.scroll-pane {\n  max-height: 400px;\n  overflow-y: auto;\n}`
      },
      {
        property: 'object-fit & Interaction UX',
        name: 'Media Cropping, Cursor & Pointer Events',
        summary: 'Control how images/videos fill boxes and how elements respond to mouse/touch interaction.',
        values: [
          { name: 'object-fit / object-position', values: 'cover | contain | top center', note: 'Crops or fits <img>/<video> cleanly inside fixed aspect ratios' },
          { name: 'cursor / pointer-events', values: 'pointer | not-allowed / none', note: 'pointer-events: none lets clicks pass through decorative overlays' },
          { name: 'user-select / accent-color', values: 'none / #2563eb', note: 'Prevents accidental text highlight on buttons; themes native checkboxes' }
        ],
        example: `.avatar {\n  width: 64px;\n  height: 64px;\n  object-fit: cover;\n  border-radius: 50%;\n}`
      }
    ]
  },
  {
    id: 'animations',
    title: 'Transitions, Transforms & Keyframes',
    color: '#E34F26',
    description: 'Smooth state transitions, GPU transforms, multi-step @keyframes, and reduced motion.',
    items: [
      {
        property: 'transition',
        name: 'State-to-State Transitions',
        summary: 'Animate property changes smoothly on hover, focus, or class toggles.',
        values: [
          { name: 'Shorthand', values: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)', note: 'property | duration | timing-function | delay' },
          { name: 'Best Properties', values: 'transform, opacity', note: 'GPU-composited; avoid animating width/height/top/left for 60fps' }
        ],
        example: `.card {\n  transition: transform 200ms ease, box-shadow 200ms ease;\n}\n.card:hover {\n  transform: translateY(-4px);\n}`
      },
      {
        property: 'transform',
        name: '2D & 3D Transforms',
        summary: 'Move, scale, rotate, or skew elements without triggering layout reflow.',
        values: [
          { name: 'translate / scale', values: 'translate(10px, -4px) scale(1.03)', note: 'Hardware-accelerated movement and zoom' },
          { name: 'rotate / skew', values: 'rotate(45deg) skewX(-6deg)', note: 'Rotates or slants around transform-origin' },
          { name: 'transform-origin', values: 'center | top left | 50% 100%', note: 'Pivot point for scale and rotation' }
        ],
        example: `.icon-btn:active {\n  transform: scale(0.96);\n}`
      },
      {
        property: '@keyframes & animation',
        name: 'Keyframe Animations',
        summary: 'Create continuous, looping, or multi-stage choreographed motion.',
        values: [
          { name: '@keyframes', values: 'from / to or 0% / 50% / 100%', note: 'Defines intermediate frames of an animation sequence' },
          { name: 'animation', values: 'float 3s ease-in-out infinite alternate', note: 'name | duration | timing | delay | count | direction | fill-mode' },
          { name: 'fill-mode', values: 'forwards | both', note: 'forwards keeps the final 100% state after animation ends' }
        ],
        example: `@keyframes pulseGlow {\n  0%, 100% { transform: scale(1); opacity: 1; }\n  50% { transform: scale(1.05); opacity: 0.8; }\n}\n.orb {\n  animation: pulseGlow 2s ease-in-out infinite;\n}`
      },
      {
        property: 'prefers-reduced-motion',
        name: 'Accessible Motion',
        summary: 'Respect users who prefer minimal or no decorative animation.',
        values: [
          { name: '@media query', values: '@media (prefers-reduced-motion: reduce)', note: 'Disable or shorten non-essential transitions and keyframes' }
        ],
        example: `@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after {\n    animation-duration: 0.01ms !important;\n    transition-duration: 0.01ms !important;\n  }\n}`
      }
    ]
  },
  {
    id: 'responsive',
    title: 'Responsive & Modern CSS',
    color: '#4F46E5',
    description: 'Media queries, container queries, cascade layers, and scroll snapping.',
    items: [
      {
        property: '@media',
        name: 'Media Queries',
        summary: 'Adapt layouts and styles to viewport width, theme, or pointer capabilities.',
        values: [
          { name: 'Breakpoints', values: '@media (min-width: 768px)', note: 'Mobile-first uses min-width; range syntax supports (width >= 768px)' },
          { name: 'User Preferences', values: '(prefers-color-scheme: dark), (hover: hover)', note: 'Avoid sticky hover effects on touch-only screens' }
        ],
        example: `@media (min-width: 768px) {\n  .sidebar { display: block; }\n}`
      },
      {
        property: '@container',
        name: 'Container Queries',
        summary: 'Style a component based on its parent container size instead of the viewport.',
        values: [
          { name: 'container-type', values: 'inline-size', note: 'Marks parent as a queryable container' },
          { name: '@container', values: '@container (min-width: 420px) { ... }', note: 'True component-level responsiveness' }
        ],
        example: `.card-wrap { container-type: inline-size; }\n@container (min-width: 400px) {\n  .card { flex-direction: row; }\n}`
      },
      {
        property: '@layer & Scroll Snap',
        name: 'Cascade Layers & Scroll Snap',
        summary: 'Control CSS specificity order cleanly and create snap carousels.',
        values: [
          { name: '@layer', values: '@layer base, components, utilities;', note: 'Later layers always win regardless of selector specificity' },
          { name: 'scroll-snap', values: 'scroll-snap-type: x mandatory; scroll-snap-align: center;', note: 'Native smooth-snapping carousels with zero JS' }
        ],
        example: `.carousel {\n  display: flex;\n  overflow-x: auto;\n  scroll-snap-type: x mandatory;\n}`
      },
      {
        property: 'CSS Nesting (&) & @property',
        name: 'Native Nesting & Typed Custom Properties',
        summary: 'Write scoped nested rules without a preprocessor and register typed CSS variables that can animate smoothly.',
        values: [
          { name: 'Native Nesting', values: '.card { &:hover { ... } }', note: '& references the parent selector directly in modern browsers' },
          { name: '@property', values: 'syntax: "<color>"; inherits: false;', note: 'Enables smooth transitions on gradients and custom properties' }
        ],
        example: `@property --angle {\n  syntax: "<angle>";\n  initial-value: 0deg;\n  inherits: false;\n}\n.card { &:hover { --angle: 180deg; } }`
      }
    ]
  },
  {
    id: 'tailwind',
    title: 'Tailwind CSS Utilities',
    color: '#0EA5E9',
    description: 'Utility-first classes mapping directly to layout, spacing, blur, rounding, variants, and motion.',
    items: [
      {
        property: 'Layout & Spacing Utilities',
        name: 'Flex, Grid, Padding & Gap',
        summary: 'Compose responsive layouts directly in HTML with Tailwind spacing scale (1 = 0.25rem).',
        values: [
          { name: 'Flex & Grid', values: 'flex, grid, grid-cols-3, items-center, justify-between, gap-4', note: 'gap-4 = 1rem (16px)' },
          { name: 'Padding & Margin', values: 'p-4, px-6, py-2, m-auto, mt-8, space-y-4', note: 'x = inline left/right, y = block top/bottom' },
          { name: 'Sizing', values: 'w-full, max-w-4xl, h-screen, min-h-0, aspect-video', note: 'min-h-0 fixes flex/grid child overflow' }
        ],
        example: `<div class="flex items-center justify-between gap-4 p-6 max-w-4xl mx-auto">\n  ...\n</div>`
      },
      {
        property: 'Rounding, Borders, Blur & Shadows',
        name: 'Visual Surface Utilities',
        summary: 'Apply rounded corners, borders, rings, shadows, and glass blur in one class.',
        values: [
          { name: 'Rounding', values: 'rounded-lg, rounded-2xl, rounded-full, rounded-t-xl', note: 'Maps directly to border-radius' },
          { name: 'Borders & Rings', values: 'border, border-2, border-slate-200, ring-2, ring-blue-500', note: 'ring uses box-shadow so it never shifts layout' },
          { name: 'Blur & Glass', values: 'blur-sm, backdrop-blur-md, bg-white/75, shadow-lg', note: 'bg-white/75 sets 75% opacity for frosted glass' }
        ],
        example: `<div class="rounded-2xl border border-white/40 bg-white/70 backdrop-blur-md shadow-xl p-6">\n  Glass Card\n</div>`
      },
      {
        property: 'Responsive & State Variants',
        name: 'Breakpoints, Hover, Group & Dark Mode',
        summary: 'Prefix any utility class with responsive or interactive state modifiers.',
        values: [
          { name: 'Breakpoints', values: 'sm: (640px), md: (768px), lg: (1024px), xl: (1280px)', note: 'Mobile-first: grid-cols-1 md:grid-cols-3' },
          { name: 'States', values: 'hover:, focus-visible:, active:, disabled:', note: 'Can stack: md:hover:bg-blue-600' },
          { name: 'Parent / Sibling', values: 'group + group-hover:translate-x-1, peer + peer-checked:', note: 'Style children when parent or sibling state changes' },
          { name: 'Arbitrary & Modern Selectors', values: 'w-[320px], has-[:checked]:border-blue-500, data-[open]:block, @container', note: 'Escape hatch for exact values plus :has() and container queries' },
          { name: 'Accessibility & Dark Mode', values: 'sr-only, dark:bg-slate-900, motion-reduce:transition-none', note: 'Screen-reader-only utility, dark theme, and reduced motion' }
        ],
        example: `<button class="group rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 transition">\n  <span class="inline-block group-hover:translate-x-1 transition-transform">→</span>\n</button>`
      },
      {
        property: 'Tailwind Motion Utilities',
        name: 'Transitions, Transforms & Animate',
        summary: 'Built-in utilities for smooth interactions and keyframe presets.',
        values: [
          { name: 'Transitions', values: 'transition, transition-all, duration-200, ease-out', note: 'Defaults to color, bg, border, opacity, shadow, transform' },
          { name: 'Transforms', values: 'scale-95, -translate-y-1, rotate-12', note: 'Compose directly with hover: or active:' },
          { name: 'Animations', values: 'animate-spin, animate-pulse, animate-bounce, animate-ping', note: 'Ready-made keyframe animations; supports motion-reduce:' }
        ],
        example: `<span class="inline-block w-3 h-3 rounded-full bg-emerald-500 animate-ping"></span>`
      }
    ]
  }
];

export const CSS_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'css',
  rootTitle: 'CSS & Tailwind',
  title: 'CSS, Animations & Tailwind Mind Map',
  buttonLabel: 'CSS & Tailwind Mind Map',
  shortLabel: 'CSS Map',
  tooltip: 'Explore CSS, Animations & Tailwind Mind Map',
  detailSectionLabel: 'Values & Usage',
  theme: {
    accent: '#2563EB',
    accentBorder: '#1D4ED8',
    codeBg: '#eff6ff',
    codeText: '#1d4ed8',
    codeBorder: '#bfdbfe',
    palette: ['#2563EB', '#059669', '#7C3AED', '#D97706', '#0891B2', '#DC2626', '#0EA5E9']
  },
  categories: CSS_MIND_MAP.map((cat) => ({
    id: cat.id,
    title: cat.title,
    color: cat.color,
    description: cat.description,
    items: cat.items.map((node) => ({
      key: node.property,
      label: node.name,
      summary: node.summary,
      details: node.values,
      example: node.example
    }))
  }))
};

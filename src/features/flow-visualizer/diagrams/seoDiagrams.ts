import type { FlowDiagram } from '../types';

export const SEO_CRAWLER_PIPELINE: FlowDiagram = {
  id: 'seo_crawler_pipeline',
  title: 'How Search Crawlers & Social Bots Read Your HTML',
  subtitle: 'From raw HTTP response to search snippets and rich social preview cards',
  category: 'seo',
  nodes: [
    {
      id: 'crawler',
      kind: 'crawler',
      title: 'Search & Social Bot',
      subtitle: 'Requests URL & inspects HTML',
      badge: 'Bot',
      x: 20,
      y: 95,
      w: 215,
      fields: [
        { key: 'GET', value: '/blog/web-vitals' },
        { key: 'Accept', value: 'text/html' }
      ]
    },
    {
      id: 'head',
      kind: 'dom',
      title: 'Document <head>',
      subtitle: 'Machine-readable metadata',
      badge: 'Metadata',
      x: 310,
      y: 20,
      w: 245,
      fields: [
        { key: '<title>', value: 'Core Web Vitals Guide' },
        { key: 'description', value: '150-char search summary' },
        { key: 'canonical', value: 'https://haydermuhib.me/blog/web-vitals' }
      ]
    },
    {
      id: 'structured',
      kind: 'api',
      title: 'Open Graph & JSON-LD',
      subtitle: 'Social cards & rich schema',
      badge: 'Rich Data',
      x: 310,
      y: 215,
      w: 245,
      fields: [
        { key: 'og:title', value: 'Core Web Vitals Guide' },
        { key: 'og:image', value: 'https://haydermuhib.me/img/vitals-card.png' },
        { key: '@type', value: 'Article (JSON-LD)' }
      ]
    },
    {
      id: 'serp',
      kind: 'browser',
      title: 'Search Result & Social Card',
      subtitle: 'What users see before clicking',
      badge: 'Rendered',
      x: 635,
      y: 95,
      w: 235,
      fields: [
        { key: 'Title', value: 'Core Web Vitals Guide' },
        { key: 'URL', value: 'haydermuhib.me/blog/web-vitals' },
        { key: 'Preview', value: '1200×630 card + snippet' }
      ]
    }
  ],
  steps: [
    {
      id: 'fetch',
      label: 'Fetch HTML',
      stage: '1. Crawl',
      title: 'Bot fetches raw HTML document',
      explanation:
        'Search crawlers and chat link unfurlers fetch your page over HTTP and inspect the initial HTML response before rendering heavy client scripts.',
      snippetLabel: 'HTTP',
      snippet: 'GET /blog/web-vitals HTTP/2  →  200 OK (Content-Type: text/html; charset=utf-8)',
      activeNodeIds: ['crawler', 'head'],
      edges: [
        {
          id: 'e1',
          from: 'crawler',
          fromSide: 'r',
          to: 'head',
          toSide: 'l',
          packet: 'GET /blog/web-vitals',
          tone: 'info',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'crawler',
          side: 'b',
          text: 'Social unfurlers rarely execute JS!',
          tone: 'warn'
        }
      ]
    },
    {
      id: 'meta',
      label: 'Parse Meta',
      stage: '2. Head',
      title: 'Extract <title> and <meta name="description">',
      explanation:
        'The crawler reads <title> for the clickable search headline and <meta name="description"> for the summary snippet. Missing or duplicate titles weaken search relevance.',
      snippetLabel: 'HTML',
      snippet: '<title>Core Web Vitals Guide | WebLove</title>\n<meta name="description" content="Measure and optimize LCP, INP, and CLS.">',
      activeNodeIds: ['crawler', 'head'],
      nodeOverrides: {
        head: {
          status: 'active',
          fields: [
            { key: '<title>', value: 'Core Web Vitals Guide', highlight: true, tone: 'ok' },
            { key: 'description', value: 'Measure LCP, INP & CLS', highlight: true, tone: 'ok' },
            { key: 'canonical', value: 'https://haydermuhib.me/blog/web-vitals' }
          ]
        }
      },
      edges: [
        {
          id: 'e1',
          from: 'crawler',
          fromSide: 'r',
          to: 'head',
          toSide: 'l',
          label: 'HTML stream',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'canonical',
      label: 'Canonical',
      stage: '3. Deduplicate',
      title: 'Resolve <link rel="canonical"> & robots directives',
      explanation:
        'If the same article is reachable via query parameters (?utm_source=x), <link rel="canonical"> consolidates ranking signals to one authoritative URL.',
      snippetLabel: 'Canonical',
      snippet: '<link rel="canonical" href="https://haydermuhib.me/blog/web-vitals">\n<meta name="robots" content="index, follow">',
      activeNodeIds: ['head', 'serp'],
      nodeOverrides: {
        head: {
          status: 'ok',
          fields: [
            { key: '<title>', value: 'Core Web Vitals Guide' },
            { key: 'canonical', value: 'https://haydermuhib.me/blog/web-vitals', highlight: true, tone: 'info' },
            { key: 'robots', value: 'index, follow', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'head',
          fromSide: 'r',
          to: 'serp',
          toSide: 'l',
          packet: 'Canonical URL',
          tone: 'info',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c2',
          anchorNodeId: 'head',
          side: 't',
          text: 'Merges ?utm_* duplicates into 1 URL',
          tone: 'info'
        }
      ]
    },
    {
      id: 'og-jsonld',
      label: 'OG + JSON-LD',
      stage: '4. Rich Data',
      title: 'Read Open Graph tags & JSON-LD structured data',
      explanation:
        'Messaging apps read og:title, og:description, and og:image to build link previews, while search engines parse JSON-LD (<script type="application/ld+json">) for author, publish date, and rich results.',
      snippetLabel: 'JSON-LD',
      snippet: '<meta property="og:title" content="Core Web Vitals Guide">\n<script type="application/ld+json">{"@context":"https://schema.org","@type":"Article"}</script>',
      activeNodeIds: ['crawler', 'structured'],
      nodeOverrides: {
        structured: {
          status: 'active',
          fields: [
            { key: 'og:title', value: 'Core Web Vitals Guide', highlight: true, tone: 'ok' },
            { key: 'og:image', value: 'https://haydermuhib.me/img/vitals-card.png', highlight: true, tone: 'ok' },
            { key: '@type', value: 'Article (schema.org)', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'crawler',
          fromSide: 'r',
          to: 'structured',
          toSide: 'l',
          packet: 'og:* & JSON-LD',
          tone: 'active',
          active: true
        }
      ]
    },
    {
      id: 'render',
      label: 'Index & Card',
      stage: '5. Output',
      title: 'Search snippet and social preview card go live',
      explanation:
        'Combining clean semantic headings (<h1>→<h2>), descriptive alt text, canonical links, Open Graph tags, and JSON-LD yields an accurate search listing and rich share card.',
      activeNodeIds: ['head', 'structured', 'serp'],
      nodeOverrides: {
        head: { status: 'ok' },
        structured: { status: 'ok' },
        serp: {
          status: 'ok',
          fields: [
            { key: 'Snippet', value: 'Title + Meta Description', highlight: true, tone: 'ok' },
            { key: 'Rich Result', value: 'Article + Author + Date', highlight: true, tone: 'ok' },
            { key: 'Social Card', value: 'og:image + og:title', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'head',
          fromSide: 'r',
          to: 'serp',
          toSide: 'l',
          label: 'SERP snippet',
          tone: 'ok',
          active: true
        },
        {
          id: 'e4',
          from: 'structured',
          fromSide: 'r',
          to: 'serp',
          toSide: 'l',
          label: 'Social & Rich Card',
          tone: 'ok',
          active: true
        }
      ]
    }
  ]
};

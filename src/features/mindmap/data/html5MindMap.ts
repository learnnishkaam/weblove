import type { MindMapConfig } from '../mindMap';

export interface HtmlTagAttribute {
  name: string;
  values: string;
  note: string;
}

export interface HtmlTagNode {
  tag: string;
  name: string;
  voidTag?: boolean;
  summary: string;
  attributes: HtmlTagAttribute[];
  example: string;
}

export interface HtmlMindMapCategory {
  id: string;
  title: string;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  description: string;
  tags: HtmlTagNode[];
}

export const HTML5_MIND_MAP: HtmlMindMapCategory[] = [
  {
    id: 'document',
    title: 'Document & Metadata',
    color: '#E34F26',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-300',
    textClass: 'text-orange-900',
    description: 'Page root, head metadata, stylesheets, scripts, and document body.',
    tags: [
      {
        tag: '<!DOCTYPE html>',
        name: 'Document Type',
        voidTag: true,
        summary: 'Tells the browser to render the page in modern HTML5 standards mode.',
        attributes: [],
        example: '<!DOCTYPE html>\n<html lang="en">\n  <head>...</head>\n  <body>...</body>\n</html>'
      },
      {
        tag: '<html>',
        name: 'Root Element',
        summary: 'Wraps the entire HTML document.',
        attributes: [
          { name: 'lang', values: '"en", "es", "fr"', note: 'Declares page language for screen readers and search engines' },
          { name: 'dir', values: '"ltr" | "rtl" | "auto"', note: 'Sets text directionality' }
        ],
        example: '<html lang="en" dir="ltr">...</html>'
      },
      {
        tag: '<head>',
        name: 'Document Head',
        summary: 'Container for metadata (title, meta tags, CSS links, scripts) not shown in the page body.',
        attributes: [],
        example: '<head>\n  <meta charset="UTF-8">\n  <title>My App</title>\n</head>'
      },
      {
        tag: '<title>',
        name: 'Document Title',
        summary: 'Sets the browser tab title, bookmark name, and search result heading.',
        attributes: [],
        example: '<title>Learn HTML5</title>'
      },
      {
        tag: '<meta>',
        name: 'Metadata',
        voidTag: true,
        summary: 'Defines character encoding, responsive viewport, SEO description, robots directives, and Open Graph social cards.',
        attributes: [
          { name: 'charset', values: '"UTF-8"', note: 'Character encoding for the document' },
          { name: 'name', values: '"viewport" | "description" | "robots" | "twitter:card"', note: 'Standard metadata key name' },
          { name: 'property', values: '"og:title" | "og:description" | "og:image" | "og:type"', note: 'Open Graph social preview metadata' },
          { name: 'content', values: 'string', note: 'Value paired with name or property' }
        ],
        example: '<meta name="description" content="Learn web engineering offline.">\n<meta property="og:title" content="WebLove Guide">'
      },
      {
        tag: '<link>',
        name: 'External Resource Link',
        voidTag: true,
        summary: 'Connects external stylesheets, favicons, canonical SEO URLs, or preloaded assets.',
        attributes: [
          { name: 'rel', values: '"stylesheet" | "canonical" | "icon" | "preload"', note: 'Relationship to the linked resource (use canonical for SEO deduplication)' },
          { name: 'href', values: 'URL or path', note: 'Location of the resource' },
          { name: 'as', values: '"style" | "script" | "font"', note: 'Used with rel="preload"' }
        ],
        example: '<link rel="canonical" href="https://haydermuhib.me/guides/seo">\n<link rel="stylesheet" href="styles.css">'
      },
      {
        tag: '<base>',
        name: 'Base URL',
        voidTag: true,
        summary: 'Sets the base URL and default target for all relative links on the page.',
        attributes: [
          { name: 'href', values: 'URL', note: 'Base URL prefix' },
          { name: 'target', values: '"_self" | "_blank"', note: 'Default link target' }
        ],
        example: '<base href="https://haydermuhib.me/docs/">'
      },
      {
        tag: '<style>',
        name: 'Internal CSS',
        summary: 'Embeds CSS rules directly inside the HTML document.',
        attributes: [
          { name: 'media', values: 'media query', note: 'Applies styles only when media query matches' }
        ],
        example: '<style>\n  body { font-family: sans-serif; }\n</style>'
      },
      {
        tag: '<script>',
        name: 'JavaScript',
        summary: 'Embeds inline JavaScript or loads an external JS file.',
        attributes: [
          { name: 'src', values: 'URL or path', note: 'External script file' },
          { name: 'type', values: '"module" | "text/javascript"', note: 'Use "module" for ES imports' },
          { name: 'defer', values: 'boolean', note: 'Runs script after HTML parsing finishes' },
          { name: 'async', values: 'boolean', note: 'Downloads in parallel and runs immediately' }
        ],
        example: '<script type="module" src="app.js" defer></script>'
      },
      {
        tag: '<noscript>',
        name: 'No-Script Fallback',
        summary: 'Renders fallback content when JavaScript is disabled.',
        attributes: [],
        example: '<noscript>Enable JavaScript to use this app.</noscript>'
      },
      {
        tag: '<body>',
        name: 'Document Body',
        summary: 'Contains all visible page content.',
        attributes: [],
        example: '<body>\n  <h1>Hello</h1>\n</body>'
      }
    ]
  },
  {
    id: 'landmarks',
    title: 'Landmarks & Layout',
    color: '#2563EB',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-300',
    textClass: 'text-blue-900',
    description: 'Semantic page regions for structure, accessibility, and screen-reader navigation.',
    tags: [
      {
        tag: '<header>',
        name: 'Header',
        summary: 'Introductory content or navigation bar at the top of a page or section.',
        attributes: [],
        example: '<header>\n  <h1>Site Name</h1>\n  <nav>...</nav>\n</header>'
      },
      {
        tag: '<nav>',
        name: 'Navigation',
        summary: 'Major navigation links for the page or site.',
        attributes: [
          { name: 'aria-label', values: 'string', note: 'Distinguishes multiple nav landmarks' }
        ],
        example: '<nav aria-label="Main">\n  <a href="/">Home</a>\n</nav>'
      },
      {
        tag: '<main>',
        name: 'Main Content',
        summary: 'Primary unique content of the page (only one visible <main> per page).',
        attributes: [],
        example: '<main>\n  <article>...</article>\n</main>'
      },
      {
        tag: '<section>',
        name: 'Thematic Section',
        summary: 'Groups related content, typically with a heading.',
        attributes: [
          { name: 'aria-labelledby', values: 'element id', note: 'Links section to its heading ID' }
        ],
        example: '<section>\n  <h2>Features</h2>\n  <p>...</p>\n</section>'
      },
      {
        tag: '<article>',
        name: 'Self-Contained Article',
        summary: 'Independent, reusable content (blog post, product card, comment).',
        attributes: [],
        example: '<article>\n  <h2>Release Notes</h2>\n  <p>...</p>\n</article>'
      },
      {
        tag: '<aside>',
        name: 'Sidebar / Tangential',
        summary: 'Related side content such as callouts, TOCs, or ads.',
        attributes: [],
        example: '<aside>\n  <h3>Related Links</h3>\n</aside>'
      },
      {
        tag: '<footer>',
        name: 'Footer',
        summary: 'Closing info: copyright, author links, or legal notices.',
        attributes: [],
        example: '<footer>\n  <p>&copy; 2026 Studio</p>\n</footer>'
      },
      {
        tag: '<address>',
        name: 'Contact Information',
        summary: 'Author or organization contact details.',
        attributes: [],
        example: '<address>Contact: <a href="mailto:hi@haydermuhib.me">hi@haydermuhib.me</a></address>'
      },
      {
        tag: '<search>',
        name: 'Search Landmark',
        summary: 'HTML5 landmark wrapping search inputs and controls.',
        attributes: [],
        example: '<search>\n  <form><input type="search" placeholder="Search..."></form>\n</search>'
      },
      {
        tag: '<div>',
        name: 'Generic Block Container',
        summary: 'Non-semantic block container used for CSS layout and grouping.',
        attributes: [
          { name: 'class / id', values: 'string', note: 'CSS/JS hooks' }
        ],
        example: '<div class="card">...</div>'
      },
      {
        tag: '<span>',
        name: 'Generic Inline Container',
        summary: 'Non-semantic inline wrapper for styling part of a text run.',
        attributes: [
          { name: 'class / id', values: 'string', note: 'CSS/JS hooks' }
        ],
        example: '<p>Status: <span class="badge">Active</span></p>'
      }
    ]
  },
  {
    id: 'text',
    title: 'Text & Semantics',
    color: '#7C3AED',
    bgClass: 'bg-violet-50',
    borderClass: 'border-violet-300',
    textClass: 'text-violet-900',
    description: 'Headings, paragraphs, quotes, code snippets, and inline meaning.',
    tags: [
      {
        tag: '<h1> - <h6>',
        name: 'Headings',
        summary: 'Six hierarchical heading levels (<h1> main title down to <h6>).',
        attributes: [],
        example: '<h1>Main Title</h1>\n<h2>Subheading</h2>'
      },
      {
        tag: '<p>',
        name: 'Paragraph',
        summary: 'A block of prose text.',
        attributes: [],
        example: '<p>HTML structures web content.</p>'
      },
      {
        tag: '<br>',
        name: 'Line Break',
        voidTag: true,
        summary: 'Forces a single line break inside text (such as poems or addresses).',
        attributes: [],
        example: '123 Main St<br>Springfield'
      },
      {
        tag: '<hr>',
        name: 'Thematic Break',
        voidTag: true,
        summary: 'Horizontal rule separating topics inside a section.',
        attributes: [],
        example: '<p>Part 1</p>\n<hr>\n<p>Part 2</p>'
      },
      {
        tag: '<strong>',
        name: 'Strong Importance',
        summary: 'Marks text with high importance (rendered bold by default).',
        attributes: [],
        example: '<p><strong>Warning:</strong> Save before closing.</p>'
      },
      {
        tag: '<em>',
        name: 'Emphasis',
        summary: 'Marks stressed emphasis that changes sentence tone (rendered italic).',
        attributes: [],
        example: '<p>You <em>must</em> close non-void tags.</p>'
      },
      {
        tag: '<blockquote>',
        name: 'Block Quote',
        summary: 'Long quotation from another source.',
        attributes: [
          { name: 'cite', values: 'URL', note: 'Source URL of the quotation' }
        ],
        example: '<blockquote cite="https://haydermuhib.me">\n  Simplicity is prerequisite for reliability.\n</blockquote>'
      },
      {
        tag: '<q>',
        name: 'Inline Quote',
        summary: 'Short inline quotation; browsers add quotation marks automatically.',
        attributes: [
          { name: 'cite', values: 'URL', note: 'Source URL' }
        ],
        example: '<p>She said <q>Ship it!</q></p>'
      },
      {
        tag: '<cite>',
        name: 'Work Citation',
        summary: 'Title of a creative work (book, paper, film, website).',
        attributes: [],
        example: '<p>Read <cite>The Pragmatic Programmer</cite>.</p>'
      },
      {
        tag: '<pre>',
        name: 'Preformatted Text',
        summary: 'Preserves whitespace and line breaks exactly as written.',
        attributes: [],
        example: '<pre>Line 1\n  Indented Line 2</pre>'
      },
      {
        tag: '<code>',
        name: 'Inline Code',
        summary: 'Displays a fragment of computer code in monospace.',
        attributes: [],
        example: '<p>Use <code>display: flex;</code>.</p>'
      },
      {
        tag: '<kbd>',
        name: 'Keyboard Input',
        summary: 'Represents user keyboard shortcuts or key presses.',
        attributes: [],
        example: '<p>Press <kbd>Ctrl</kbd> + <kbd>Enter</kbd>.</p>'
      },
      {
        tag: '<mark>',
        name: 'Highlighted Text',
        summary: 'Highlights text for reference or search match.',
        attributes: [],
        example: '<p>Matched <mark>HTML5</mark> tag.</p>'
      },
      {
        tag: '<time>',
        name: 'Date / Time',
        summary: 'Machine-readable timestamp paired with human-readable text.',
        attributes: [
          { name: 'datetime', values: 'ISO 8601 date/time', note: 'Machine-readable value' }
        ],
        example: '<time datetime="2026-12-07">Dec 7, 2026</time>'
      },
      {
        tag: '<abbr>',
        name: 'Abbreviation',
        summary: 'Abbreviation or acronym with full expansion on hover.',
        attributes: [
          { name: 'title', values: 'string', note: 'Full expanded phrase' }
        ],
        example: '<abbr title="HyperText Markup Language">HTML</abbr>'
      },
      {
        tag: '<del> / <ins>',
        name: 'Deleted & Inserted',
        summary: 'Marks removed (<del>) or added (<ins>) text in edits.',
        attributes: [
          { name: 'datetime', values: 'ISO date', note: 'When edit occurred' }
        ],
        example: '<p><del>$50</del> <ins>$35</ins></p>'
      },
      {
        tag: '<sub> / <sup>',
        name: 'Subscript & Superscript',
        summary: 'Renders chemical formulas (H2O) or exponents (x^2).',
        attributes: [],
        example: '<p>H<sub>2</sub>O and 2<sup>10</sup></p>'
      },
      {
        tag: '<small> / <s> / <u>',
        name: 'Side Comments, Strikethrough & Annotation',
        summary: '<small> marks fine print/legal notes, <s> marks no-longer-accurate info, <u> marks unarticulated annotations.',
        attributes: [],
        example: '<p><s>$99</s> $49 <small>Limited launch offer</small></p>'
      },
      {
        tag: '<var> / <samp> / <data>',
        name: 'Variables, Program Output & Machine Data',
        summary: '<var> represents a math/code variable, <samp> represents sample terminal output, and <data> links human text to a machine value.',
        attributes: [
          { name: 'value', values: 'string | number', note: 'Machine-readable value on <data>' }
        ],
        example: '<p>Exit code <samp>0</samp> for <var>n</var> = <data value="42">forty-two</data>.</p>'
      },
      {
        tag: '<wbr> / <bdi> / <bdo>',
        name: 'Word Break & Bidirectional Text',
        summary: '<wbr> suggests an optional line-break point; <bdi> isolates unknown-direction text; <bdo> overrides text direction.',
        attributes: [
          { name: 'dir', values: '"ltr" | "rtl"', note: 'Required on <bdo> to force direction' }
        ],
        example: '<p>User <bdi>محمد</bdi> scored 98. https://haydermuhib.me/<wbr>very-long-slug</p>'
      },
      {
        tag: '<ruby> / <rt> / <rp>',
        name: 'Ruby Pronunciation Annotations',
        summary: 'Displays phonetic guides above East Asian typography, with <rp> fallback parentheses.',
        attributes: [],
        example: '<ruby>漢<rp>(</rp><rt>kan</rt><rp>)</rp>字<rp>(</rp><rt>ji</rt><rp>)</rp></ruby>'
      },
      {
        tag: '<hgroup>',
        name: 'Heading Group',
        summary: 'Groups a main heading (<h1>-<h6>) with secondary subtitle paragraphs.',
        attributes: [],
        example: '<hgroup>\n  <h1>LearnNishkaam</h1>\n  <p>Offline-first full-stack engineering studio</p>\n</hgroup>'
      }
    ]
  },
  {
    id: 'media',
    title: 'Media & Embeds (iframe, video...)',
    color: '#059669',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-300',
    textClass: 'text-emerald-900',
    description: 'Images, responsive pictures, video, audio, iframes, canvas, and SVG.',
    tags: [
      {
        tag: '<iframe>',
        name: 'Inline Frame',
        summary: 'Embeds another HTML page, map, or interactive widget inside the current page.',
        attributes: [
          { name: 'src', values: 'URL', note: 'URL of the embedded page' },
          { name: 'title', values: 'string', note: 'Accessible label required for screen readers' },
          { name: 'width / height', values: 'pixels', note: 'Frame dimensions' },
          { name: 'loading', values: '"lazy" | "eager"', note: 'Defers off-screen iframe loading' },
          { name: 'sandbox', values: '"allow-scripts allow-same-origin"', note: 'Restricts embedded page privileges' },
          { name: 'allow', values: 'permissions policy', note: 'Grants features like fullscreen or camera' }
        ],
        example: '<iframe src="https://haydermuhib.me" title="Demo Frame" width="600" height="400" loading="lazy"></iframe>'
      },
      {
        tag: '<img>',
        name: 'Image',
        voidTag: true,
        summary: 'Embeds a raster or SVG image.',
        attributes: [
          { name: 'src', values: 'URL or path', note: 'Image source' },
          { name: 'alt', values: 'string', note: 'Alternative text for accessibility & broken loads (use alt="" for decorative images)' },
          { name: 'width / height', values: 'number', note: 'Reserves aspect ratio to prevent layout shift (CLS)' },
          { name: 'srcset / sizes', values: 'responsive candidates', note: 'Lets browser pick optimal resolution per viewport & DPR' },
          { name: 'loading / decoding / fetchpriority', values: '"lazy" | "async" | "high"', note: 'Use fetchpriority="high" on LCP hero images and loading="lazy" below the fold' }
        ],
        example: '<img src="/hero.webp" alt="Mountain sunrise" width="800" height="450" loading="lazy">'
      },
      {
        tag: '<picture>',
        name: 'Responsive Picture',
        summary: 'Wraps multiple <source> elements and one fallback <img> for art direction or modern formats.',
        attributes: [],
        example: '<picture>\n  <source srcset="hero.avif" type="image/avif">\n  <img src="hero.jpg" alt="Hero">\n</picture>'
      },
      {
        tag: '<figure>',
        name: 'Figure Container',
        summary: 'Self-contained media unit (image, diagram, code) optionally paired with <figcaption>.',
        attributes: [],
        example: '<figure>\n  <img src="chart.png" alt="Sales">\n  <figcaption>Q4 Growth</figcaption>\n</figure>'
      },
      {
        tag: '<figcaption>',
        name: 'Figure Caption',
        summary: 'Caption describing the parent <figure>.',
        attributes: [],
        example: '<figcaption>Figure 1: System Diagram</figcaption>'
      },
      {
        tag: '<video>',
        name: 'Video Player',
        summary: 'Native HTML5 video player.',
        attributes: [
          { name: 'src', values: 'URL', note: 'Video file URL (or use <source> children)' },
          { name: 'controls', values: 'boolean', note: 'Shows play/pause/volume controls' },
          { name: 'poster', values: 'URL', note: 'Thumbnail shown before playback' },
          { name: 'autoplay / muted / loop', values: 'boolean', note: 'Autoplay usually requires muted' },
          { name: 'preload', values: '"none" | "metadata" | "auto"', note: 'Buffering hint' }
        ],
        example: '<video controls width="640" poster="thumb.jpg">\n  <source src="clip.mp4" type="video/mp4">\n</video>'
      },
      {
        tag: '<audio>',
        name: 'Audio Player',
        summary: 'Native HTML5 audio player.',
        attributes: [
          { name: 'src', values: 'URL', note: 'Audio file URL' },
          { name: 'controls', values: 'boolean', note: 'Shows playback controls' },
          { name: 'loop / muted', values: 'boolean', note: 'Repeat or mute audio' }
        ],
        example: '<audio controls src="podcast.mp3"></audio>'
      },
      {
        tag: '<source>',
        name: 'Media Source',
        voidTag: true,
        summary: 'Specifies alternate formats/resolutions inside <video>, <audio>, or <picture>.',
        attributes: [
          { name: 'src / srcset', values: 'URL', note: 'Media file URL' },
          { name: 'type', values: 'MIME type', note: 'e.g. "video/mp4", "image/webp"' },
          { name: 'media', values: 'media query', note: 'Breakpoint for <picture>' }
        ],
        example: '<source src="intro.webm" type="video/webm">'
      },
      {
        tag: '<track>',
        name: 'Captions & Subtitles',
        voidTag: true,
        summary: 'Adds WebVTT captions, subtitles, or chapters to <video> or <audio>.',
        attributes: [
          { name: 'src', values: '.vtt URL', note: 'Track file path' },
          { name: 'kind', values: '"subtitles" | "captions" | "chapters"', note: 'Track purpose' },
          { name: 'srclang', values: '"en"', note: 'Track language code' },
          { name: 'label', values: 'string', note: 'Menu display label' }
        ],
        example: '<track src="captions_en.vtt" kind="captions" srclang="en" label="English">'
      },
      {
        tag: '<canvas>',
        name: '2D / WebGL Canvas',
        summary: 'Drawable pixel surface controlled via JavaScript Canvas 2D or WebGL APIs.',
        attributes: [
          { name: 'width / height', values: 'pixels', note: 'Drawing buffer size (default 300x150)' }
        ],
        example: '<canvas id="chart" width="400" height="200"></canvas>'
      },
      {
        tag: '<svg>',
        name: 'Scalable Vector Graphics',
        summary: 'Inline crisp vector graphics, icons, and diagrams.',
        attributes: [
          { name: 'viewBox', values: '"0 0 24 24"', note: 'Coordinate system' },
          { name: 'width / height', values: 'number', note: 'Rendered dimensions' }
        ],
        example: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10" /></svg>'
      },
      {
        tag: '<embed> / <object>',
        name: 'External Plugin / PDF Embed',
        summary: 'Embeds external content such as PDF documents.',
        attributes: [
          { name: 'src / data', values: 'URL', note: 'Resource URL' },
          { name: 'type', values: 'MIME type', note: 'e.g. "application/pdf"' }
        ],
        example: '<embed src="manual.pdf" type="application/pdf" width="600" height="400">'
      },
      {
        tag: '<map> / <area>',
        name: 'Clickable Image Map',
        summary: 'Defines clickable geometric regions on an <img> linked via usemap="#name".',
        attributes: [
          { name: 'shape / coords', values: '"rect" | "circle" | "poly"', note: 'Region geometry in pixel coordinates' },
          { name: 'href / alt', values: 'URL / string', note: 'Destination link and accessible label' }
        ],
        example: '<img src="floorplan.png" usemap="#rooms" alt="Office map">\n<map name="rooms"><area shape="rect" coords="0,0,120,80" href="#lab" alt="Lab"></map>'
      }
    ]
  },
  {
    id: 'links_lists_tables',
    title: 'Links, Lists & Tables',
    color: '#D97706',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-300',
    textClass: 'text-amber-900',
    description: 'Hyperlinks, ordered/unordered/description lists, and structured data tables.',
    tags: [
      {
        tag: '<a>',
        name: 'Anchor Link',
        summary: 'Creates a hyperlink to another page, section (#id), email, or downloadable file.',
        attributes: [
          { name: 'href', values: 'URL | #id | mailto:', note: 'Link destination' },
          { name: 'target', values: '"_self" | "_blank"', note: 'Where to open the link' },
          { name: 'rel', values: '"noopener noreferrer"', note: 'Security relation for _blank links' },
          { name: 'download', values: 'filename', note: 'Prompts file download instead of navigation' }
        ],
        example: '<a href="https://haydermuhib.me" target="_blank" rel="noopener noreferrer">Visit Site</a>'
      },
      {
        tag: '<ul> / <ol> / <li>',
        name: 'Unordered & Ordered Lists',
        summary: '<ul> renders bulleted lists, <ol> renders numbered lists; both contain <li> items.',
        attributes: [
          { name: 'type', values: '"1" | "A" | "i"', note: 'Numbering style on <ol>' },
          { name: 'start', values: 'number', note: 'Starting number on <ol>' },
          { name: 'reversed', values: 'boolean', note: 'Counts down on <ol>' }
        ],
        example: '<ol start="1">\n  <li>First step</li>\n  <li>Second step</li>\n</ol>'
      },
      {
        tag: '<dl> / <dt> / <dd>',
        name: 'Description List',
        summary: 'Pairs terms (<dt>) with their definitions/descriptions (<dd>) inside <dl>.',
        attributes: [],
        example: '<dl>\n  <dt>HTML</dt>\n  <dd>Markup language for the web.</dd>\n</dl>'
      },
      {
        tag: '<table>',
        name: 'Data Table',
        summary: 'Organizes tabular data into rows and columns.',
        attributes: [],
        example: '<table>\n  <thead><tr><th>Name</th><th>Role</th></tr></thead>\n  <tbody><tr><td>Ada</td><td>Lead</td></tr></tbody>\n</table>'
      },
      {
        tag: '<thead> / <tbody> / <tfoot>',
        name: 'Table Row Groups',
        summary: 'Separates table header, body, and footer rows semantically.',
        attributes: [],
        example: '<thead><tr><th>Item</th><th>Price</th></tr></thead>'
      },
      {
        tag: '<tr> / <th> / <td>',
        name: 'Table Row, Header & Cell',
        summary: '<tr> defines a row, <th> a header cell, and <td> a data cell.',
        attributes: [
          { name: 'scope', values: '"col" | "row"', note: 'Associates <th> with its column or row for screen readers' },
          { name: 'colspan / rowspan', values: 'number', note: 'Spans across multiple columns or rows' }
        ],
        example: '<th scope="col" colspan="2">Summary</th>'
      },
      {
        tag: '<caption>',
        name: 'Table Caption',
        summary: 'Provides an accessible title for the parent <table>.',
        attributes: [],
        example: '<table>\n  <caption>Monthly Revenue</caption>\n</table>'
      },
      {
        tag: '<colgroup> / <col>',
        name: 'Table Column Styling',
        summary: 'Applies shared width or background classes to whole columns without repeating classes on every <td>.',
        attributes: [
          { name: 'span', values: 'positive integer', note: 'Number of consecutive columns targeted' }
        ],
        example: '<table>\n  <colgroup><col span="1" class="name-col"><col span="2" class="num-col"></colgroup>\n</table>'
      }
    ]
  },
  {
    id: 'forms',
    title: 'Forms & Controls',
    color: '#DC2626',
    bgClass: 'bg-red-50',
    borderClass: 'border-red-300',
    textClass: 'text-red-900',
    description: 'User input, validation, labels, dropdowns, buttons, and progress bars.',
    tags: [
      {
        tag: '<form>',
        name: 'Form Container',
        summary: 'Collects user inputs and submits them via HTTP or JavaScript.',
        attributes: [
          { name: 'action', values: 'URL', note: 'Submission endpoint' },
          { name: 'method', values: '"GET" | "POST"', note: 'HTTP request method' },
          { name: 'novalidate', values: 'boolean', note: 'Disables browser built-in validation' }
        ],
        example: '<form action="/login" method="POST">\n  ...\n</form>'
      },
      {
        tag: '<label>',
        name: 'Input Label',
        summary: 'Accessible caption bound to a form control via for="id".',
        attributes: [
          { name: 'for', values: 'input id', note: 'Matches the target control id' }
        ],
        example: '<label for="email">Email</label>\n<input id="email" type="email">'
      },
      {
        tag: '<input>',
        name: 'Form Input',
        voidTag: true,
        summary: 'Versatile single-line input control whose behavior changes by type.',
        attributes: [
          { name: 'type', values: '"text" | "email" | "password" | "number" | "checkbox" | "radio" | "date" | "file" | "range" | "search" | "tel" | "url" | "color" | "hidden" | "submit"', note: 'Input control type' },
          { name: 'name / value', values: 'string', note: 'Form field key and value sent on submit' },
          { name: 'placeholder / required / disabled / readonly', values: 'string / boolean', note: 'Hint text, required constraint, and edit state' },
          { name: 'min / max / step / pattern / accept', values: 'number | regex | MIME', note: 'Built-in client validation and file-type filtering' },
          { name: 'autocomplete / inputmode / enterkeyhint', values: '"email" | "numeric" | "search"', note: 'Triggers autofill and optimal mobile virtual keyboards' }
        ],
        example: '<input type="email" name="email" autocomplete="email" inputmode="email" placeholder="you@haydermuhib.me" required>'
      },
      {
        tag: '<textarea>',
        name: 'Multi-line Text',
        summary: 'Resizable multi-line text input.',
        attributes: [
          { name: 'rows / cols', values: 'number', note: 'Visible text rows and columns' },
          { name: 'maxlength', values: 'number', note: 'Maximum character limit' },
          { name: 'placeholder / required', values: 'string / boolean', note: 'Hint and required state' }
        ],
        example: '<textarea name="bio" rows="4" maxlength="300"></textarea>'
      },
      {
        tag: '<select> / <option> / <optgroup>',
        name: 'Dropdown Select',
        summary: 'Dropdown menu of <option> choices (optionally grouped in <optgroup>).',
        attributes: [
          { name: 'name', values: 'string', note: 'Form field key' },
          { name: 'multiple', values: 'boolean', note: 'Allows selecting multiple options' },
          { name: 'selected / disabled', values: 'boolean', note: 'Used on <option>' }
        ],
        example: '<select name="role">\n  <option value="dev">Developer</option>\n  <option value="des">Designer</option>\n</select>'
      },
      {
        tag: '<datalist>',
        name: 'Autocomplete Suggestions',
        summary: 'Provides autocomplete <option> suggestions linked to an <input list="...">.',
        attributes: [
          { name: 'id', values: 'string', note: 'Referenced by <input list="id">' }
        ],
        example: '<input list="browsers">\n<datalist id="browsers">\n  <option value="Firefox">\n  <option value="Chrome">\n</datalist>'
      },
      {
        tag: '<button>',
        name: 'Clickable Button',
        summary: 'Interactive button for submitting forms or triggering JS actions.',
        attributes: [
          { name: 'type', values: '"submit" | "button" | "reset"', note: 'Always specify type="button" when not submitting a form' },
          { name: 'disabled', values: 'boolean', note: 'Prevents clicks' }
        ],
        example: '<button type="submit">Save Changes</button>'
      },
      {
        tag: '<fieldset> / <legend>',
        name: 'Field Group',
        summary: 'Groups related form inputs under a <legend> title.',
        attributes: [
          { name: 'disabled', values: 'boolean', note: 'Disables all child inputs at once' }
        ],
        example: '<fieldset>\n  <legend>Plan</legend>\n  <label><input type="radio" name="plan"> Free</label>\n</fieldset>'
      },
      {
        tag: '<progress> / <meter>',
        name: 'Progress & Gauge',
        summary: '<progress> tracks task completion; <meter> displays a scalar measurement in a known range.',
        attributes: [
          { name: 'value / max / min', values: 'number', note: 'Current value and range bounds' },
          { name: 'low / high / optimum', values: 'number', note: 'Color thresholds on <meter>' }
        ],
        example: '<progress value="70" max="100">70%</progress>\n<meter value="0.8" min="0" max="1">80%</meter>'
      },
      {
        tag: '<output>',
        name: 'Calculated Result',
        summary: 'Semantically announces the computed result of a form calculation or user action.',
        attributes: [
          { name: 'for', values: 'space-separated input IDs', note: 'Links result back to contributing inputs' },
          { name: 'name', values: 'string', note: 'Accessible output name' }
        ],
        example: '<form oninput="sum.value = Number(a.value) + Number(b.value)">\n  <input id="a" type="number" value="2"> + <input id="b" type="number" value="3"> = <output name="sum" for="a b">5</output>\n</form>'
      }
    ]
  },
  {
    id: 'interactive',
    title: 'Interactive & Templates',
    color: '#0891B2',
    bgClass: 'bg-cyan-50',
    borderClass: 'border-cyan-300',
    textClass: 'text-cyan-900',
    description: 'Zero-JS disclosure widgets, native modals, and reusable HTML templates.',
    tags: [
      {
        tag: '<details> / <summary>',
        name: 'Native Accordion',
        summary: 'Expandable disclosure widget with <summary> as the clickable toggle.',
        attributes: [
          { name: 'open', values: 'boolean', note: 'Expanded by default when present' }
        ],
        example: '<details open>\n  <summary>FAQ Question</summary>\n  <p>Answer text here.</p>\n</details>'
      },
      {
        tag: '<dialog>',
        name: 'Native Modal Dialog',
        summary: 'Built-in accessible modal/dialog controlled via showModal() and close().',
        attributes: [
          { name: 'open', values: 'boolean', note: 'Indicates the dialog is visible' }
        ],
        example: '<dialog open>\n  <p>Saved successfully.</p>\n</dialog>'
      },
      {
        tag: '<template> / <slot>',
        name: 'HTML Template & Slot',
        summary: 'Holds inert HTML fragments for cloning in JS or projecting Web Component slots.',
        attributes: [
          { name: 'name', values: 'string', note: 'Named slot identifier' }
        ],
        example: '<template id="row-tpl">\n  <tr><td></td></tr>\n</template>'
      },
      {
        tag: 'popover / popovertarget',
        name: 'Native Popover API',
        summary: 'Creates light-dismiss top-layer tooltips, menus, and toasts with zero JavaScript.',
        attributes: [
          { name: 'popover', values: '"auto" | "manual"', note: 'auto closes on outside click or Escape; manual requires explicit toggle' },
          { name: 'popovertarget / popovertargetaction', values: 'id / "toggle" | "show" | "hide"', note: 'Connects a button directly to the target popover element' }
        ],
        example: '<button popovertarget="help-tip">Info</button>\n<div id="help-tip" popover>Native top-layer popover!</div>'
      }
    ]
  },
  {
    id: 'global_aria',
    title: 'Global & ARIA Attributes',
    color: '#4F46E5',
    bgClass: 'bg-indigo-50',
    borderClass: 'border-indigo-300',
    textClass: 'text-indigo-900',
    description: 'Universal HTML attributes, keyboard focus control, security attributes, and core WAI-ARIA landmarks/states.',
    tags: [
      {
        tag: 'id / class / data-* / hidden',
        name: 'Core Global Attributes',
        summary: 'Attributes valid on every HTML element for hooks, styling, custom metadata, and visibility.',
        attributes: [
          { name: 'id / class', values: 'unique id / space-separated classes', note: 'Hooks for CSS, JS, <label for>, and #fragment links' },
          { name: 'data-*', values: 'custom string', note: 'Exposed in JavaScript via element.dataset (camelCased)' },
          { name: 'hidden / inert', values: 'boolean', note: 'inert disables clicks, focus, and screen-reader access for background UI behind modals' },
          { name: 'tabindex', values: '0 | -1', note: '0 adds to natural Tab order; -1 makes programmatically focusable only (avoid > 0)' }
        ],
        example: '<button data-plan="pro" tabindex="0">Upgrade</button>\n<main inert>Background disabled while modal is open</main>'
      },
      {
        tag: 'role / aria-*',
        name: 'Accessibility (WAI-ARIA)',
        summary: 'Communicates interactive states, labels, and live announcements to assistive technologies when native HTML needs extra context.',
        attributes: [
          { name: 'aria-label / aria-labelledby / aria-describedby', values: 'string / ID ref', note: 'Provides accessible name (e.g. icon buttons) or error hint linkage' },
          { name: 'aria-expanded / aria-controls', values: '"true" | "false" / id', note: 'Indicates whether a dropdown, menu, or accordion panel is open' },
          { name: 'aria-live', values: '"polite" | "assertive"', note: 'Announces dynamic toast/status updates without moving keyboard focus' },
          { name: 'aria-hidden / aria-current', values: '"true" / "page" | "step"', note: 'Hides decorative icons from screen readers; marks active nav link' }
        ],
        example: '<button aria-expanded="false" aria-controls="menu-1" aria-label="Open menu">☰</button>\n<div role="status" aria-live="polite">Saved!</div>'
      },
      {
        tag: 'integrity / crossorigin',
        name: 'Subresource Integrity (SRI) & CORS',
        summary: 'Verifies third-party scripts and stylesheets have not been tampered with on a CDN.',
        attributes: [
          { name: 'integrity', values: '"sha384-..."', note: 'Browser refuses to execute asset if SHA-384 hash does not match' },
          { name: 'crossorigin', values: '"anonymous" | "use-credentials"', note: 'Required alongside integrity for cross-origin assets' }
        ],
        example: '<script src="https://cdn.haydermuhib.me/app.js" integrity="sha384-abc..." crossorigin="anonymous"></script>'
      }
    ]
  }
];

export const HTML5_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'html5',
  rootTitle: 'HTML5 Tags',
  title: 'HTML5 Tags Mind Map',
  buttonLabel: 'HTML5 Mind Map',
  shortLabel: 'HTML5 Map',
  tooltip: 'Explore all HTML5 tags & attributes',
  detailSectionLabel: 'Attributes & Parameters',
  emptyDetailsNote: '**Attributes**: Global attributes (`id`, `class`, `style`, `data-*`, `aria-*`)',
  theme: {
    accent: '#E34F26',
    accentBorder: '#B83510',
    codeBg: '#fff7ed',
    codeText: '#c2410c',
    codeBorder: '#fed7aa',
    palette: ['#E34F26', '#2563EB', '#7C3AED', '#059669', '#D97706', '#DC2626', '#0891B2']
  },
  categories: HTML5_MIND_MAP.map((cat) => ({
    id: cat.id,
    title: cat.title,
    color: cat.color,
    description: cat.description,
    items: cat.tags.map((node) => ({
      key: node.tag,
      label: node.name,
      summary: node.summary,
      details: node.attributes,
      example: node.example
    }))
  }))
};

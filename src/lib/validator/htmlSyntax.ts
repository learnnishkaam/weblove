import { parser as htmlParser } from '@lezer/html';
import { parser as cssParser } from '@lezer/css';

const VOID_HTML_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

const OPTIONAL_CLOSE_TAGS = new Set(['option']);
const HEAD_OR_META_TAGS = new Set(['head', 'title', 'meta', 'link', 'style', 'script', 'base']);

function formatLocation(source: string, offset: number): string {
  const clamped = Math.max(0, Math.min(offset, source.length));
  let line = 1;
  let lastNewline = -1;

  for (let i = 0; i < clamped; i++) {
    if (source.charCodeAt(i) === 10) {
      line++;
      lastNewline = i;
    }
  }

  const col = clamped - lastNewline;

  return `Line ${line}, Col ${col}`;
}

const SVELTE_SYNTAX_RE = /\{#(if|each|await|key|snippet)\b|\{@(html|const|debug|render)\b|\b(?:on|bind|class|use|transition|in|out|animate):[a-zA-Z_-]+|=\{[^}]*(?:=>|[()])|<svelte:[a-z]+/;

/**
 * Validates HTML syntax and document structure using the real `@lezer/html` AST parser:
 * 1. Lezer syntax error nodes (`⚠`, e.g. unclosed `<img src="..."` missing `>`)
 * 2. Unclosed or mismatched non-void HTML tags (`<div>` missing `</div>`, `<h2>...</h3>`)
 * 3. Content elements placed outside `<body>...</body>` when `<body>` is present
 */
export function validateHtmlSyntax(rawHtml: string): string | null {
  if (!rawHtml || !rawHtml.trim()) return null;

  // Do not apply strict HTML5 tag/attribute rules to Svelte component/template syntax
  if (SVELTE_SYNTAX_RE.test(rawHtml)) return null;

  const tree = htmlParser.parse(rawHtml);
  let errorMsg: string | null = null;
  let hasBody = false;
  let firstOutsideBodyErr: string | null = null;

  const checkNode = (node: ReturnType<typeof tree.cursor>['node'], insideBody: boolean, insideHead: boolean): void => {
    if (errorMsg) return;

    if (node.type.isError) {
      const loc = formatLocation(rawHtml, node.from);
      const snippet = rawHtml.slice(Math.max(0, node.from - 20), Math.min(rawHtml.length, node.to + 10)).trim();
      errorMsg = `HTML syntax error at ${loc} near "${snippet || '<'}" — make sure every tag is properly closed with '>'.`;

      return;
    }

    if (node.name === 'MismatchedCloseTag') {
      const loc = formatLocation(rawHtml, node.from);
      const snippet = rawHtml.slice(node.from, node.to).trim();
      errorMsg = `HTML syntax error at ${loc}: Unexpected closing tag "${snippet}".`;

      return;
    }

    if (node.name === 'Element') {
      const openTag = node.getChild('OpenTag');
      const selfClosing = node.getChild('SelfClosingTag');
      const closeTag = node.getChild('CloseTag');
      const openTagNameNode = (openTag || selfClosing)?.getChild('TagName');
      const rawTagName = openTagNameNode ? rawHtml.slice(openTagNameNode.from, openTagNameNode.to) : '';
      const tagName = rawTagName.toLowerCase();

      const isSelfClosedComponent =
        openTag !== null &&
        rawTagName.length > 0 &&
        rawTagName[0] >= 'A' &&
        rawTagName[0] <= 'Z' &&
        rawHtml.slice(openTag.from, openTag.to).trimEnd().endsWith('/>');

      if (tagName === 'body') {
        hasBody = true;
      } else if (tagName && tagName !== 'html' && tagName !== 'head' && !insideBody && !insideHead && !HEAD_OR_META_TAGS.has(tagName) && !firstOutsideBodyErr) {
        const loc = formatLocation(rawHtml, node.from);
        firstOutsideBodyErr = `HTML structure error at ${loc}: <${tagName}> is placed outside <body>...</body>. Move it inside <body>.`;
      }

      // Check unclosed or mismatched non-void tags
      if (openTag && !selfClosing && !isSelfClosedComponent && tagName && !VOID_HTML_TAGS.has(tagName) && !OPTIONAL_CLOSE_TAGS.has(tagName)) {
        if (!closeTag) {
          const loc = formatLocation(rawHtml, openTag.from);
          errorMsg = `HTML syntax error at ${loc}: Unclosed <${tagName}> tag — add a matching </${tagName}> closing tag.`;

          return;
        }

        const closeTagNameNode = closeTag.getChild('TagName');
        const closeName = closeTagNameNode ? rawHtml.slice(closeTagNameNode.from, closeTagNameNode.to).toLowerCase() : '';

        if (closeName && closeName !== tagName) {
          const loc = formatLocation(rawHtml, closeTag.from);
          errorMsg = `HTML syntax error at ${loc}: Mismatched closing tag </${closeName}> for <${tagName}>.`;

          return;
        }
      }

      const nextInsideBody = insideBody || tagName === 'body';
      const nextInsideHead = insideHead || tagName === 'head';

      for (let child = node.firstChild; child; child = child.nextSibling) {
        checkNode(child, nextInsideBody, nextInsideHead);

        if (errorMsg) return;
      }

      return;
    }

    for (let child = node.firstChild; child; child = child.nextSibling) {
      checkNode(child, insideBody, insideHead);

      if (errorMsg) return;
    }
  };

  checkNode(tree.topNode, false, false);

  return errorMsg ?? (hasBody ? firstOutsideBodyErr : null);
}

/**
 * Validates CSS syntax using the real `@lezer/css` AST parser.
 */
export function validateCssSyntax(rawCss: string): string | null {
  if (!rawCss || !rawCss.trim()) return null;

  const tree = cssParser.parse(rawCss);
  const cursor = tree.cursor();

  do {
    if (cursor.type.isError) {
      const loc = formatLocation(rawCss, cursor.from);
      const snippet = rawCss.slice(Math.max(0, cursor.from - 20), Math.min(rawCss.length, cursor.to + 10)).trim();

      return `CSS syntax error at ${loc} near "${snippet || '{'}" — check for missing braces, colons, or semicolons.`;
    }
  } while (cursor.next());

  return null;
}

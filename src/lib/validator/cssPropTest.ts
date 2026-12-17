import type { LessonTest } from '../curriculum';
import {
  extractCssProperty,
  normalizeBoxShadow,
  normalizeCssValue,
  resolveCssVars,
  transformToMatrix
} from './css';
import type { TestResult } from './types';

export interface CssPropTestInput {
  index: number;
  description: string;
  element: Element | null;
  by: string;
  byValue: string;
  html: string;
  effectiveCss: string;
  activePseudoState?: string;
  activeViewportWidth: number | null;
  props: NonNullable<LessonTest['properties']>;
  expected: NonNullable<LessonTest['expected']>;
}

/**
 * Evaluates a `css_prop` assertion against computed, inline, and declared CSS styles.
 */
export function evaluateCssPropTest(input: CssPropTestInput): TestResult {
  const {
    index,
    description,
    element,
    by,
    byValue,
    html,
    effectiveCss,
    activePseudoState,
    activeViewportWidth,
    props,
    expected
  } = input;

  const propName = props.property || props.attr || props.attribute || '';
  let compStyle = '';

  if (typeof window !== 'undefined' && window.getComputedStyle && element) {
    try {
      compStyle = window.getComputedStyle(element).getPropertyValue(propName);
    } catch {}
  }

  // SAFETY: DOM elements created inside our test container are HTMLElement instances.
  const inlineStyle = (element as HTMLElement)?.style?.getPropertyValue?.(propName) || '';
  let actualStyle = inlineStyle || compStyle;

  const inlineStyleBlocks =
    html
      .match(/<style[^>]*>([\s\S]*?)<\/style>/gi)
      ?.map((s) => s.replace(/<\/?style[^>]*>/gi, ''))
      .join('\n') || '';

  const fullCss = `${effectiveCss || ''}\n${inlineStyleBlocks}`;

  const isAutoLayoutProp =
    /^(margin|padding|width|height|min-width|max-width|min-height|max-height|top|right|bottom|left|inset|overflow|flex|align-self|justify-self|z-index|grid-auto)/i.test(
      propName
    );

  const expectedStr = String(expected.value ?? '');

  if (
    !inlineStyle &&
    (activePseudoState ||
      activeViewportWidth !== null ||
      !actualStyle ||
      actualStyle === 'rgba(0, 0, 0, 0)' ||
      actualStyle === 'canvastext' ||
      propName.startsWith('border') ||
      propName === 'box-shadow' ||
      propName === 'transform' ||
      expectedStr.includes('var(') ||
      expectedStr.trim().endsWith('%') ||
      expectedStr.trim() === 'inherit' ||
      (isAutoLayoutProp && /\bauto\b/i.test(expectedStr)))
  ) {
    const cssSelector =
      byValue === '//body'
        ? 'body'
        : by === 'xpath' && activePseudoState && element
          ? element.id
            ? `#${element.id}`
            : element.classList[0]
              ? `.${element.classList[0]}`
              : element.tagName.toLowerCase()
          : byValue;

    const declaredVal = extractCssProperty(cssSelector, propName, fullCss, activePseudoState, activeViewportWidth);

    if (declaredVal && (declaredVal !== 'auto' || /\bauto\b/i.test(expectedStr))) {
      actualStyle = declaredVal;
    }
  }

  if (!expectedStr.includes('var(')) {
    actualStyle = resolveCssVars(actualStyle, fullCss);
  }

  if (!actualStyle) {
    if (propName === 'font-size') actualStyle = '16px';

    if (propName === 'color' || (propName.includes('border') && propName.includes('color'))) {
      actualStyle = 'rgb(0, 0, 0)';
    }

    if (propName === 'transform') actualStyle = 'none';
  }

  let passed = false;

  if (expected.value === null) {
    passed = expected.inverse ? actualStyle === '' : actualStyle !== '';
  } else {
    const cleanExpected = normalizeCssValue(expectedStr);
    let cleanActual = normalizeCssValue(actualStyle);

    if (propName === 'box-shadow') {
      passed = normalizeBoxShadow(actualStyle) === normalizeBoxShadow(expectedStr);
    } else if (propName === 'transform') {
      const mat = transformToMatrix(actualStyle);
      const normMat = mat ? normalizeCssValue(mat) : cleanActual;
      const roundNums = (v: string) => v.replace(/-?\d+\.\d+/g, (n) => String(Number(parseFloat(n).toFixed(4))));

      passed =
        cleanActual === cleanExpected ||
        normMat === cleanExpected ||
        roundNums(normMat).replace(/\s+/g, '') === roundNums(cleanExpected).replace(/\s+/g, '');
    } else {
      if (cleanExpected.endsWith('px') && /^(?:[\d.]+)(?:em|rem|%|vw|vh|vmin|vmax)$/.test(cleanActual)) {
        const num = parseFloat(cleanActual);

        const pxVal = cleanActual.endsWith('vw')
          ? num * 12.8
          : cleanActual.endsWith('vh') || cleanActual.endsWith('vmin')
            ? num * 7.2
            : cleanActual.endsWith('vmax')
              ? num * 12.8
              : cleanActual.endsWith('%')
                ? (num / 100) * 16
                : num * 16;

        cleanActual = `${Number(pxVal.toFixed(2))}px`;
      }

      if (propName === 'transition') {
        cleanActual = cleanActual.replace(/\s+ease(?=,|$)/g, '');
      }

      let cmpExpected = cleanExpected;

      if (propName === 'animation') {
        const stripAnimDefaults = (v: string) => {
          if (/^none(?:\s+(?:0s|ease|1|normal|none|running))*$/i.test(v.trim())) {
            return '';
          }

          return v.replace(/\b(?:0s|normal|none|running|ease)\b/g, '').replace(/\s+/g, ' ').trim();
        };

        cleanActual = stripAnimDefaults(cleanActual);
        cmpExpected = stripAnimDefaults(cmpExpected);
      }

      if (propName === 'font-family') {
        cleanActual = cleanActual.replace(/['"]/g, '');
        cmpExpected = cmpExpected.replace(/['"]/g, '');
      }

      if (cmpExpected.includes('0px')) {
        cleanActual = cleanActual.replace(/(^|\s)0(?=\s|$)/g, '$10px');
      }

      const escapedCmp = cmpExpected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      const tokenBoundaryMatch =
        cmpExpected.length > 0 &&
        new RegExp(`(?:^|[\\s,])${escapedCmp}(?:$|[\\s,])`).test(cleanActual);

      passed =
        cleanActual === cmpExpected ||
        cleanActual.replace(/\s+/g, '') === cmpExpected.replace(/\s+/g, '') ||
        tokenBoundaryMatch;
    }

    if (expected.inverse) passed = !passed;
  }

  return {
    index,
    description,
    passed,
    expected: expected.value,
    received: actualStyle,
    error: passed
      ? undefined
      : `Expected '${propName}' to be ${JSON.stringify(expected.value)}, but got ${JSON.stringify(actualStyle)}`
  };
}

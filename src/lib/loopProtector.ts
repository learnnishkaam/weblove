/**
 * Loop Protector Utility for LearnNishkaam Studio
 *
 * Automatically guards JavaScript and TypeScript loops against runaway infinite execution
 * that could freeze the browser or desktop UI thread.
 *
 * Injects non-intrusive guards into `for`, `while`, and `do-while` loops that monitor
 * iteration counts and elapsed wall-clock execution time.
 */

export interface LoopProtectorOptions {
  timeoutMs?: number;
  maxIterations?: number;
}

export function protectLoops(
  code: string,
  options: LoopProtectorOptions = {}
): string {
  if (!code) return code;

  const timeoutMs = options.timeoutMs ?? 1500;
  const maxIterations = options.maxIterations ?? 500000;

  let result = '';
  let i = 0;
  const n = code.length;
  let loopId = 0;

  function isWhitespace(ch: string): boolean {
    return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';
  }

  function isWordChar(ch: string): boolean {
    return (
      (ch >= 'a' && ch <= 'z') ||
      (ch >= 'A' && ch <= 'Z') ||
      (ch >= '0' && ch <= '9') ||
      ch === '_' ||
      ch === '$'
    );
  }

  function findSingleStmtEnd(terminator: string, includeTerminator: boolean): number {
    let braceDepth = 0;
    let parenDepth = 0;
    let bracketDepth = 0;
    let pos = i;

    while (pos < n) {
      const c = code[pos];

      if (c === '"' || c === "'" || c === '`') {
        const q = c;
        pos++;

        while (pos < n) {
          if (code[pos] === '\\') pos += 2;
          else if (code[pos] === q) { pos++; break; }
          else pos++;
        }

        continue;
      }

      if (c === '/' && code[pos + 1] === '/') {
        const nl = code.indexOf('\n', pos + 2);
        pos = nl === -1 ? n : nl + 1;
        continue;
      }

      if (c === '/' && code[pos + 1] === '*') {
        const end = code.indexOf('*/', pos + 2);
        pos = end === -1 ? n : end + 2;
        continue;
      }

      if (c === '{') braceDepth++;
      else if (c === '}') {
        if (braceDepth > 0) braceDepth--;

        if (braceDepth === 0 && parenDepth === 0 && bracketDepth === 0 && terminator === ';') {
          return pos + 1;
        }
      } else if (c === '(') parenDepth++;
      else if (c === ')') parenDepth = Math.max(0, parenDepth - 1);
      else if (c === '[') bracketDepth++;
      else if (c === ']') bracketDepth = Math.max(0, bracketDepth - 1);

      if (
        braceDepth === 0 &&
        parenDepth === 0 &&
        bracketDepth === 0 &&
        code.startsWith(terminator, pos)
      ) {
        return includeTerminator ? pos + terminator.length : pos;
      }

      pos++;
    }

    return n;
  }

  function injectLoopGuard(
    loopHeaderStart: number,
    singleStmtTerminator: string,
    includeTerminator: boolean
  ): void {
    while (i < n && isWhitespace(code[i])) i++;
    const guardVar = `_lp_${loopId++}`;
    const guardInit = `var ${guardVar} = { c: 0, t: Date.now() }; `;
    const guardCheck = `if ((++${guardVar}.c % 1024 === 0 && (Date.now() - ${guardVar}.t > ${timeoutMs})) || ${guardVar}.c > ${maxIterations}) { throw new Error("Infinite loop detected: loop exceeded execution threshold. Check your loop exit conditions."); } `;

    if (code[i] === '{') {
      i++;
      result += guardInit + code.slice(loopHeaderStart, i) + ' ' + guardCheck;

      return;
    }

    result += guardInit + code.slice(loopHeaderStart, i) + ' { ' + guardCheck;
    const stmtEnd = findSingleStmtEnd(singleStmtTerminator, includeTerminator);
    result += code.slice(i, stmtEnd) + ' }';
    i = stmtEnd;
  }

  function skipParenHeader(): boolean {
    while (i < n && isWhitespace(code[i])) i++;

    if (code[i] !== '(') return false;
    let parenDepth = 1;
    i++;

    while (i < n && parenDepth > 0) {
      const c = code[i];

      if (c === '"' || c === "'" || c === '`') {
        const q = c;
        i++;

        while (i < n) {
          if (code[i] === '\\') i += 2;
          else if (code[i] === q) { i++; break; }
          else i++;
        }

        continue;
      }

      if (c === '(') parenDepth++;
      else if (c === ')') parenDepth--;
      i++;
    }

    return true;
  }

  while (i < n) {
    const ch = code[i];

    // 1. Skip single-line comments
    if (ch === '/' && code[i + 1] === '/') {
      const end = code.indexOf('\n', i + 2);

      if (end === -1) {
        result += code.slice(i);
        break;
      } else {
        result += code.slice(i, end + 1);
        i = end + 1;
        continue;
      }
    }

    // 2. Skip multi-line comments
    if (ch === '/' && code[i + 1] === '*') {
      const end = code.indexOf('*/', i + 2);

      if (end === -1) {
        result += code.slice(i);
        break;
      } else {
        result += code.slice(i, end + 2);
        i = end + 2;
        continue;
      }
    }

    // 3. Skip strings (single, double, template literals)
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      let str = quote;
      i++;

      while (i < n) {
        const c = code[i];

        if (c === '\\') {
          str += c + (code[i + 1] || '');
          i += 2;
        } else if (c === quote) {
          str += c;
          i++;
          break;
        } else {
          str += c;
          i++;
        }
      }

      result += str;
      continue;
    }

    // 4. Check for loop keywords: for, while, do
    const prevChar = i > 0 ? code[i - 1] : ' ';
    const isKeywordStart = !isWordChar(prevChar);

    if (isKeywordStart) {
      if (code.startsWith('while', i) && !isWordChar(code[i + 5] || '')) {
        let backIdx = i - 1;

        while (backIdx >= 0 && isWhitespace(code[backIdx])) backIdx--;
        const isDoWhileEnd = backIdx >= 0 && code[backIdx] === '}';

        if (!isDoWhileEnd) {
          const loopHeaderStart = i;
          i += 5;

          if (skipParenHeader()) {
            injectLoopGuard(loopHeaderStart, ';', true);
          } else {
            result += code.slice(loopHeaderStart, i);
          }

          continue;
        }
      } else if (code.startsWith('for', i) && !isWordChar(code[i + 3] || '')) {
        const loopHeaderStart = i;
        i += 3;

        while (i < n && isWhitespace(code[i])) i++;

        if (code.startsWith('await', i) && !isWordChar(code[i + 5] || '')) {
          i += 5;
        }

        if (skipParenHeader()) {
          injectLoopGuard(loopHeaderStart, ';', true);
        } else {
          result += code.slice(loopHeaderStart, i);
        }

        continue;
      } else if (code.startsWith('do', i) && !isWordChar(code[i + 2] || '')) {
        const loopHeaderStart = i;
        i += 2;
        injectLoopGuard(loopHeaderStart, 'while', false);
        continue;
      }
    }

    result += code[i];
    i++;
  }

  return result;
}

const TOKEN_RE = /\s*(?:(\d+)|([A-Za-z_]\w*)|(&&|\|\||[<>=!]=|[-+*/%()<>!]))/y;
const MAX_SUBSTITUTED_CHARS = 10_000;
const MAX_NESTING = 100;

/** Splits an expression into tokens, or returns null if it contains anything unexpected. */
export function tokenizeExpression(raw) {
  const text = String(raw ?? '').trim();
  const tokens = [];
  TOKEN_RE.lastIndex = 0;
  while (TOKEN_RE.lastIndex < text.length) {
    const match = TOKEN_RE.exec(text);
    if (!match) return null;
    const [, number, symbol, op] = match;
    if (number != null) tokens.push({ type: 'number', value: number });
    else if (symbol != null) tokens.push({ type: 'symbol', value: symbol });
    else tokens.push({ type: 'op', value: op });
  }
  return tokens;
}

/**
 * EQU is textual substitution, so `n EQU 1+2` makes `n*2` mean `1+2*2`, and a value may hold an
 * addressing mode or both operands. Returns null for circular, runaway or multi-line definitions.
 * @param {string} raw
 * @param {Record<string, string[]>} equates the lines each name stands for
 */
export function expandEquates(raw, equates) {
  const active = new Set();
  let charsRead = 0;

  function expand(text) {
    let ok = true;
    const expanded = text.replace(/[A-Za-z_]\w*/g, (name) => {
      if (!ok || !Object.hasOwn(equates, name)) return name;
      const [value, ...moreLines] = equates[name];
      // Count at least one per use, because definitions can be empty.
      charsRead += value.length + 1;
      if (moreLines.length > 0 || active.has(name) || charsRead > MAX_SUBSTITUTED_CHARS) {
        ok = false;
        return name;
      }
      active.add(name);
      const inner = expand(value);
      active.delete(name);
      if (inner == null) ok = false;
      return ` ${inner} `;
    });
    return ok ? expanded : null;
  }

  return expand(raw);
}

const BINARY_OPERATIONS = Object.freeze({
  '+': (left, right) => left + right,
  '-': (left, right) => left - right,
  '*': (left, right) => left * right,
  '/': (left, right) => (right === 0 ? null : Math.trunc(left / right)),
  '%': (left, right) => (right === 0 ? null : left % right),
  '<': (left, right) => Number(left < right),
  '>': (left, right) => Number(left > right),
  '<=': (left, right) => Number(left <= right),
  '>=': (left, right) => Number(left >= right),
  '==': (left, right) => Number(left === right),
  '!=': (left, right) => Number(left !== right),
  '&&': (left, right) => Number(left !== 0 && right !== 0),
  '||': (left, right) => Number(left !== 0 || right !== 0)
});

/** From loosest to tightest, as in pMARS. */
const PRECEDENCE = [['||'], ['&&'], ['<', '>', '<=', '>=', '==', '!='], ['+', '-'], ['*', '/', '%']];

/**
 * Evaluates an integer expression. Comparisons and logic give 1 or 0.
 * @param {string} raw
 * @param {{ resolveSymbol?: (name: string) => number|null }} scope
 * @returns {number|null} null when the expression is invalid or uses an unknown symbol
 */
export function evaluateExpression(raw, { resolveSymbol = () => null } = {}) {
  const tokens = tokenizeExpression(raw);
  if (!tokens || tokens.length === 0) return null;

  let index = 0;
  let depth = 0;

  function primary() {
    const token = tokens[index];
    if (!token) return null;
    index += 1;
    if (token.type === 'number') return Number.parseInt(token.value, 10);
    if (token.type === 'symbol') return resolveSymbol(token.value);
    if (token.value !== '(') return null;
    const value = binary();
    if (tokens[index]?.value !== ')') return null;
    index += 1;
    return value;
  }

  function unary() {
    const sign = tokens[index]?.value;
    if (depth >= MAX_NESTING) return null;
    depth += 1;
    let value;
    if (sign === '+' || sign === '-' || sign === '!') {
      index += 1;
      value = unary();
      if (sign === '-' && value != null) value = -value;
      if (sign === '!' && value != null) value = Number(value === 0);
    } else {
      value = primary();
    }
    depth -= 1;
    return value;
  }

  function binary(level = 0) {
    if (level === PRECEDENCE.length) return unary();
    let left = binary(level + 1);
    while (left != null && PRECEDENCE[level].includes(tokens[index]?.value)) {
      const operation = BINARY_OPERATIONS[tokens[index].value];
      index += 1;
      const right = binary(level + 1);
      left = right == null ? null : operation(left, right);
    }
    return left;
  }

  const value = binary();
  return index === tokens.length && Number.isSafeInteger(value) ? value : null;
}

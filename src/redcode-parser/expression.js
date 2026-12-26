const TOKEN_RE = /\s*(?:(\d+)|([A-Za-z_]\w*)|([-+*/%()]))/y;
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
 * EQU is textual substitution, so `n EQU 1+2` makes `n*2` mean `1+2*2`.
 * Returns null for invalid, circular or runaway definitions.
 */
function substituteEquates(tokens, equates) {
  const output = [];
  const active = new Set();
  let charsRead = 0;

  function substitute(entries) {
    return entries.every((token) => {
      if (token.type !== 'symbol' || !Object.hasOwn(equates, token.value)) {
        output.push(token);
        return true;
      }
      const text = String(equates[token.value] ?? '');
      // Count at least one per use, because definitions can be empty.
      charsRead += text.length + 1;
      if (active.has(token.value) || charsRead > MAX_SUBSTITUTED_CHARS) return false;
      active.add(token.value);
      const definition = tokenizeExpression(text);
      const ok = definition != null && substitute(definition);
      active.delete(token.value);
      return ok;
    });
  }

  return substitute(tokens) ? output : null;
}

const BINARY_OPERATIONS = Object.freeze({
  '+': (left, right) => left + right,
  '-': (left, right) => left - right,
  '*': (left, right) => left * right,
  '/': (left, right) => (right === 0 ? null : Math.trunc(left / right)),
  '%': (left, right) => (right === 0 ? null : left % right)
});

/**
 * Evaluates an integer expression.
 * @param {string} raw
 * @param {{ equates?: Record<string, string>, resolveSymbol?: (name: string) => number|null }} scope
 * @returns {number|null} null when the expression is invalid or uses an unknown symbol
 */
export function evaluateExpression(raw, { equates = {}, resolveSymbol = () => null } = {}) {
  const rawTokens = tokenizeExpression(raw);
  const tokens = rawTokens && substituteEquates(rawTokens, equates);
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
    const value = binary(['+', '-'], product);
    if (tokens[index]?.value !== ')') return null;
    index += 1;
    return value;
  }

  function unary() {
    const sign = tokens[index]?.value;
    if (depth >= MAX_NESTING) return null;
    depth += 1;
    let value;
    if (sign === '+' || sign === '-') {
      index += 1;
      value = unary();
      if (sign === '-' && value != null) value = -value;
    } else {
      value = primary();
    }
    depth -= 1;
    return value;
  }

  function binary(operators, operand) {
    let left = operand();
    while (left != null && operators.includes(tokens[index]?.value)) {
      const operation = BINARY_OPERATIONS[tokens[index].value];
      index += 1;
      const right = operand();
      left = right == null ? null : operation(left, right);
    }
    return left;
  }

  function product() {
    return binary(['*', '/', '%'], unary);
  }

  const value = binary(['+', '-'], product);
  return index === tokens.length && Number.isSafeInteger(value) ? value : null;
}

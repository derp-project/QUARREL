import { evaluateExpression } from './expression.js';

const MAX_FOR_REPEAT = 1024;
const MAX_FOR_NESTING = 16;
const MAX_EXPANDED_LINES = 20_000;
// Small sources can nest blocks so that expanding them takes minutes, even with little output.
// This bounds the characters read or copied; evaluating a repeat count costs a flat amount.
const MAX_EXPANSION_WORK = 5_000_000;
const REPEAT_COUNT_WORK = 2_000;

const MACRO_RE = /^(?:([A-Za-z_]\w*):?\s+)?(FOR|ROF|EQU|END)(?:\s+(.*))?$/i;
const LABEL_ONLY_RE = /^([A-Za-z_]\w*):?$/;

export function stripComment(line) {
  const idx = line.indexOf(';');
  return idx >= 0 ? line.slice(0, idx) : line;
}

function parseMacroLine(text) {
  const match = MACRO_RE.exec(stripComment(text).trim());
  if (!match) return null;
  return { label: match[1] ?? null, keyword: match[2].toUpperCase(), rest: (match[3] ?? '').trim() };
}

/** Replaces `counter` and the concatenation form `&counter` with a two-digit value, as pMARS does. */
function substituteCounter(text, counter, value) {
  if (!counter) return text;
  return text.replace(new RegExp(`&${counter}\\b|\\b${counter}\\b`, 'g'), String(value).padStart(2, '0'));
}

function findMatchingRof(lines, forIndex, charge) {
  let depth = 0;
  for (let idx = forIndex; idx < lines.length; idx += 1) {
    if (!charge(lines[idx])) return -1;
    const keyword = parseMacroLine(lines[idx].text)?.keyword;
    if (keyword === 'FOR') depth += 1;
    if (keyword === 'ROF') depth -= 1;
    if (depth === 0) return idx;
  }
  return -1;
}

/**
 * Expands FOR/ROF blocks. Nested blocks are expanded after the outer counter is substituted,
 * so inner repeat counts may depend on it.
 */
export function preprocessSource(source, instructionSet, predefined = {}) {
  const errors = [];
  const output = [];
  const equates = {};
  const resolveSymbol = (name) => predefined[name] ?? null;
  let visitedLines = 0;
  let work = 0;
  let stopped = false;

  /** Adds to the work done so far, and stops with an error once there is too much. */
  function charge({ lineNo, text }, amount = text.length + 1) {
    work += amount;
    if (work > MAX_EXPANSION_WORK && !stopped) {
      errors.push(`Line ${lineNo}: FOR/ROF expansion is too complex; use fewer or smaller nested blocks.`);
      stopped = true;
    }
    return !stopped;
  }

  function repeatCount(expression, lineNo) {
    const count = evaluateExpression(expression, { equates, resolveSymbol });
    if (count == null || count < 0) {
      errors.push(
        `Line ${lineNo}: FOR repeat count "${expression}" is invalid; use a non-negative integer expression with known EQU symbols.`
      );
      return 0;
    }
    if (count > MAX_FOR_REPEAT) {
      errors.push(`Line ${lineNo}: FOR repeat count "${expression}" exceeds max ${MAX_FOR_REPEAT}.`);
      return 0;
    }
    return count;
  }

  function expandFor(lines, forIndex, macro, precedingLabel, depth) {
    const { lineNo } = lines[forIndex];
    const rofIndex = findMatchingRof(lines, forIndex, charge);
    if (stopped) return lines.length;
    if (rofIndex < 0) {
      errors.push(`Line ${lineNo}: FOR without matching ROF.`);
      stopped = true;
      return lines.length;
    }
    if (instructionSet.id !== 'icws-94') {
      errors.push(`Line ${lineNo}: FOR/ROF macro expansion is not supported by ${instructionSet.id}.`);
      return rofIndex;
    }
    if (depth >= MAX_FOR_NESTING) {
      errors.push(`Line ${lineNo}: FOR nesting limit exceeded (${MAX_FOR_NESTING}); reduce macro nesting depth.`);
      stopped = true;
      return rofIndex;
    }

    const counter = macro.label ?? precedingLabel;
    const body = lines.slice(forIndex + 1, rofIndex);
    if (!charge(lines[forIndex], REPEAT_COUNT_WORK)) return rofIndex;
    const count = repeatCount(macro.rest, lineNo);
    for (let value = 1; value <= count && !stopped; value += 1) {
      const copy = [];
      for (const entry of body) {
        if (!charge(entry)) return rofIndex;
        copy.push({ ...entry, text: substituteCounter(entry.text, counter, value) });
      }
      expand(copy, depth + 1);
    }
    return rofIndex;
  }

  function expand(lines, depth) {
    // Only a label on the line(s) directly above an unlabelled FOR names its counter.
    let precedingLabel = null;
    for (let idx = 0; idx < lines.length && !stopped; idx += 1) {
      const entry = lines[idx];
      visitedLines += 1;
      if (visitedLines > MAX_EXPANDED_LINES) {
        errors.push(`Line ${entry.lineNo}: Source expands to more than ${MAX_EXPANDED_LINES} lines.`);
        stopped = true;
        return;
      }

      const clean = stripComment(entry.text).trim();
      if (!clean) continue;
      const macro = parseMacroLine(clean);

      if (macro?.keyword === 'FOR') {
        idx = expandFor(lines, idx, macro, precedingLabel, depth);
        precedingLabel = null;
        continue;
      }
      if (macro?.keyword === 'ROF') {
        errors.push(`Line ${entry.lineNo}: ROF without matching FOR.`);
        continue;
      }
      if (macro?.keyword === 'EQU' && macro.label) {
        equates[macro.label] = macro.rest;
      }
      output.push(entry);
      precedingLabel = LABEL_ONLY_RE.exec(clean)?.[1] ?? null;
      if (macro?.keyword === 'END') stopped = true;
    }
  }

  expand(
    String(source || '')
      // A lone CR ends a line in files from old Macs, and many warriors are that old.
      .split(/\r\n|\r|\n/)
      .map((text, idx) => ({ text, lineNo: idx + 1 })),
    0
  );
  return { lines: output, errors };
}

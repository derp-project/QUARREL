import { evaluateExpression, expandEquates } from './expression.js';
import { DIRECTIVES, normalizeOpcode } from '../simulator/types.js';
import { normalizeInstructionSetOpcode } from '../simulator/instructionSets.js';

const MAX_FOR_REPEAT = 1024;
const MAX_FOR_NESTING = 16;
const MAX_EXPANDED_LINES = 20_000;
// Small sources can nest blocks so that expanding them takes minutes, even with little output.
// This bounds the characters read or copied; evaluating a repeat count costs a flat amount.
const MAX_EXPANSION_WORK = 5_000_000;
const REPEAT_COUNT_WORK = 2_000;

const WORD_RE = /\s*([A-Za-z_][\w&]*)/y;
const BLOCK_RE = /\b(?:FOR|ROF)\b/i;
const KEYWORDS = new Set([...DIRECTIVES, 'FOR', 'ROF', 'PIN']);

export function stripComment(line) {
  const idx = line.indexOf(';');
  return idx >= 0 ? line.slice(0, idx) : line;
}

/**
 * Splits a line into its labels, the opcode or keyword after them, and the rest. It stops early at a
 * name in `equates`, which stands for other text. No space is needed after an opcode or `label:`.
 */
function splitLine(text, instructionSet, equates = {}) {
  const line = stripComment(text).trim();
  const labels = [];
  let position = 0;
  while (position < line.length) {
    WORD_RE.lastIndex = position;
    const word = WORD_RE.exec(line)?.[1];
    if (!word) break;
    const rest = line.slice(WORD_RE.lastIndex);
    const keyword = normalizeOpcode(word);
    if (KEYWORDS.has(keyword)) return { labels, keyword, rest: rest.trim() };
    if (instructionSet.opcodeSet.has(normalizeInstructionSetOpcode(word, instructionSet.id))) {
      const [modifier] = /^(\.\w*)?/.exec(rest);
      return { labels, opcode: word + modifier, rest: rest.slice(modifier.length).trim() };
    }
    if (Object.hasOwn(equates, word)) return { labels, macro: word, rest };
    labels.push(word);
    position = WORD_RE.lastIndex + /^(\s*:)?/.exec(rest)[0].length;
  }
  return { labels, rest: line.slice(position).trim() };
}

/** Replaces `counter` and the concatenation form `&counter` with a two-digit value, as pMARS does. */
function substituteCounter(text, counter, value) {
  if (!counter) return text;
  return text.replace(new RegExp(`(?<!&)&${counter}\\b|\\b${counter}\\b`, 'g'), String(value).padStart(2, '0'));
}

function findMatchingRof(lines, forIndex, instructionSet, charge) {
  let depth = 0;
  for (let idx = forIndex; idx < lines.length; idx += 1) {
    if (!charge(lines[idx])) return -1;
    // Nested blocks scan their lines again and again, so skip the ones that can't matter.
    if (!BLOCK_RE.test(lines[idx].text)) continue;
    const { keyword } = splitLine(lines[idx].text, instructionSet);
    if (keyword === 'FOR') depth += 1;
    if (keyword === 'ROF') depth -= 1;
    if (depth === 0) return idx;
  }
  return -1;
}

/**
 * Expands FOR/ROF blocks and names that stand for whole lines, and collects EQU definitions. Nested
 * blocks are expanded after the outer counter is substituted, so inner repeat counts may depend on it.
 * Each line returned holds one label, one directive or one instruction.
 */
export function preprocessSource(source, instructionSet, predefined = {}) {
  const errors = [];
  const output = [];
  const equates = {};
  const labels = {};
  /** Labels waiting for the instruction, EQU or FOR they belong to. */
  let pending = [];
  /** The names a following EQU without a label adds a line to. */
  let openEquate = null;
  let instructionCount = 0;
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
    const text = expandEquates(expression, equates);
    const count =
      text == null
        ? null
        : evaluateExpression(text, {
            resolveSymbol: (name) => {
              if (name === 'CURLINE') return instructionCount;
              if (Object.hasOwn(labels, name)) return labels[name] - instructionCount;
              return predefined[name] ?? null;
            }
          });
    if (count == null || count < 0) {
      errors.push(
        `Line ${lineNo}: FOR repeat count "${expression}" is invalid; use a non-negative integer expression with known EQU symbols and earlier labels.`
      );
      return 0;
    }
    if (count > MAX_FOR_REPEAT) {
      errors.push(`Line ${lineNo}: FOR repeat count "${expression}" exceeds max ${MAX_FOR_REPEAT}.`);
      return 0;
    }
    return count;
  }

  function flushLabels() {
    for (const { name, lineNo } of pending) {
      labels[name] = instructionCount;
      output.push({ text: name, lineNo });
    }
    pending = [];
  }

  function defineEquate(value, lineNo) {
    const names = pending.map(({ name }) => name);
    pending = [];
    if (names.length === 0 && !openEquate) {
      errors.push(`Line ${lineNo}: EQU requires a label name.`);
      return;
    }
    if (names.length === 0) {
      openEquate.push(value);
      return;
    }
    openEquate = [value];
    for (const name of names) {
      if (Object.hasOwn(labels, name)) errors.push(`Line ${lineNo}: "${name}" is already a label.`);
      equates[name] = openEquate;
    }
  }

  /** Puts the lines that `macro` stands for in place of its name. */
  function expandMacro({ macro, rest }, lineNo, depth) {
    if (depth >= MAX_FOR_NESTING) {
      errors.push(`Line ${lineNo}: "${macro}" is defined in terms of itself or nested too deeply.`);
      stopped = true;
      return;
    }
    const lines = equates[macro].map((text) => ({ text, lineNo }));
    const last = lines[lines.length - 1];
    last.text += rest;
    if (lines.every((line) => charge(line))) expand(lines, depth + 1);
  }

  function expandFor(lines, forIndex, repeat, depth) {
    const { lineNo } = lines[forIndex];
    const rofIndex = findMatchingRof(lines, forIndex, instructionSet, charge);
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

    // The last label names the counter; any others mark the start of the block.
    const counter = pending.pop()?.name;
    flushLabels();
    const body = lines.slice(forIndex + 1, rofIndex);
    if (!charge(lines[forIndex], REPEAT_COUNT_WORK)) return rofIndex;
    const count = repeatCount(repeat, lineNo);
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
    for (let idx = 0; idx < lines.length && !stopped; idx += 1) {
      const entry = lines[idx];
      const { lineNo } = entry;
      visitedLines += 1;
      if (visitedLines > MAX_EXPANDED_LINES) {
        errors.push(`Line ${lineNo}: Source expands to more than ${MAX_EXPANDED_LINES} lines.`);
        stopped = true;
        return;
      }

      const clean = stripComment(entry.text).trim();
      if (!clean) continue;
      const statement = splitLine(clean, instructionSet, equates);
      const { labels: names, keyword, opcode, rest } = statement;
      const onlyLabels = !keyword && !opcode && !statement.macro;
      // Several words without an opcode are far more likely to be a typo than a list of labels.
      if ((onlyLabels && (rest || names.length > 1)) || names.some((name) => name.includes('&'))) {
        const word = names.pop() ?? clean;
        errors.push(`Line ${lineNo}: Unknown opcode/directive "${normalizeOpcode(word)}".`);
        continue;
      }

      pending.push(...names.map((name) => ({ name, lineNo })));
      if (keyword === 'EQU') {
        defineEquate(rest, lineNo);
        continue;
      }
      openEquate = null;
      if (statement.macro) {
        expandMacro(statement, lineNo, depth);
      } else if (keyword === 'FOR') {
        idx = expandFor(lines, idx, rest, depth);
      } else if (keyword === 'ROF') {
        errors.push(`Line ${lineNo}: ROF without matching FOR.`);
      } else if (keyword || opcode) {
        flushLabels();
        output.push({ text: `${keyword ?? opcode} ${rest}`, lineNo });
        if (opcode) instructionCount += 1;
        if (keyword === 'END') stopped = true;
      }
    }
  }

  expand(
    String(source || '')
      // A lone CR ends a line in files from old Macs, and many warriors are that old.
      .split(/\r\n|\r|\n/)
      .map((text, idx) => ({ text, lineNo: idx + 1 })),
    0
  );
  flushLabels();
  return { lines: output, equates, errors };
}

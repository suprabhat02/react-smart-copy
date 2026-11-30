import { expect, it } from 'vitest';
import { normalizeCode } from '../src/code';
import { insertText } from '../src/core/text-field';
import { detectFileType, extensionOf, FILE_TYPES, safeFileName } from '../src/files';
import { htmlToMarkdown } from '../src/markdown';
import { plainText } from '../src/rich';

function withinBudget<T>(run: () => T): T {
  const start = performance.now();
  const result = run();
  expect(performance.now() - start).toBeLessThan(500);
  return result;
}

const n = 1_000_000;

it('normalizes and inserts long single lines within the paste budget', () => {
  const tabs = '\t'.repeat(n);
  const inside = `a${' \t'.repeat(n / 2)}x`;
  expect(withinBudget(() => normalizeCode(inside))).toBe(inside);
  expect(withinBudget(() => normalizeCode(tabs))).toBe('');
  const input = document.createElement('input');
  withinBudget(() => insertText(input, inside));
  expect(input.value).toBe(inside);
  expect(insertText(input, 'a\n \nb')).toBe(true);
  expect(input.value.endsWith('a  b')).toBe(true);
});

it('checks long filenames and incomplete file prologs within the paste budget', () => {
  const name = `a${'.'.repeat(n)}b`;
  expect(withinBudget(() => extensionOf(name))).toBe('b');
  expect(withinBudget(() => safeFileName(name))).toBe('a.b');
  const zeros = `${'0'.repeat(n)}1`;
  expect(withinBudget(() => safeFileName(zeros))).toBe('0'.repeat(255));
  for (const prefix of ['<?', '<!--']) {
    const bytes = new TextEncoder().encode(prefix.repeat(n / prefix.length));
    expect(withinBudget(() => detectFileType(bytes))).toBe(FILE_TYPES.text);
  }
  const encode = (text: string) => new TextEncoder().encode(text);
  expect(detectFileType(encode('<!DOCTYPE svg>\n<svg/>'))).toBe(FILE_TYPES.svg);
  expect(detectFileType(encode('<!doctype html>'))).toBe(FILE_TYPES.html);
});

it('trims preformatted Markdown and rich text within the paste budget', () => {
  const pre = document.createElement('pre');
  const text = `a${' \t'.repeat(n / 2)}x`;
  pre.textContent = text;
  expect(withinBudget(() => htmlToMarkdown(pre)).markdown).toContain(text);
  expect(withinBudget(() => plainText(pre))).toBe(text);
});

import fc from 'fast-check';
import { expect, it } from 'vitest';
import { collapseNewlineRuns, spaceOrTab, suffixStart } from '../../src/core/clipboard-input';
import { afterProlog } from '../../src/files/detect';
import { runs } from '../property';

const chars = fc.string({ unit: fc.constantFrom(' ', '\t', '.', '0', '\n', '\r', 'x', '\u00a0', '\ufeff', '\u2028', '\u2003'), maxLength: 200 });

it('preserves the original trailing character sets', () => {
  fc.assert(fc.property(chars, (s) => {
    expect(s.slice(0, suffixStart(s, spaceOrTab))).toBe(s.replace(/[ \t]+$/, ''));
    expect(s.slice(0, suffixStart(s, (ch) => spaceOrTab(ch) || ch === '\u00a0'))).toBe(s.replace(/[ \t\u00a0]+$/, ''));
    expect(s.slice(0, suffixStart(s, (ch) => ch === '.' || ch.trim() === ''))).toBe(s.replace(/[\s.]+$/u, ''));
    expect(s.slice(0, suffixStart(s, (ch) => ch === '0'))).toBe(s.replace(/0+$/, ''));
    expect(s.trimEnd()).toBe(s.replace(/\s+$/, ''));
  }), runs(500));
});

it('collapses precisely the same newline matches', () => {
  fc.assert(fc.property(chars, (s) => {
    expect(collapseNewlineRuns(s)).toBe(s.replace(/[ \t]*(?:\r\n|\r|\n)+[ \t]*/g, ' '));
  }), runs(500));
});

it('skips the same prolog, including incomplete declarations and HTML doctypes', () => {
  const tokens = fc.constantFrom('<?', '?>', '<!--', '-->', '<!doctype', 'html', 'svg', '<a>', ' ', '\n', '\u00a0', '>');
  fc.assert(fc.property(fc.array(tokens, { maxLength: 14 }), (parts) => {
    const s = parts.join('');
    expect(afterProlog(s)).toBe(s.replace(/^(?:<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!doctype\s+(?!html)[^>]*>|\s+)*/, ''));
  }), runs(500));
});

import { afterEach, expect, it, vi } from 'vitest';
import { configureTrustedTypes, forNativeUndo, readHtml } from '../../src/core/clipboard-input';
import { pasteToMarkdown, htmlToMarkdown } from '../../src/markdown';
import { pasteToRich } from '../../src/rich';
import { readLink } from '../../src/link';
import { parseTable } from '../../src/table';
import { pasteToCode } from '../../src/code';

const slot = Symbol.for('react-smart-copy.tt-policy');
afterEach(() => {
  Reflect.deleteProperty(globalThis, slot);
  vi.unstubAllGlobals();
});

it('creates one private policy on first parse, even across module instances', async () => {
  const createPolicy = vi.fn((_name: string, rules: { createHTML(s: string): string }) => rules);
  vi.stubGlobal('trustedTypes', { createPolicy });
  vi.resetModules();
  const second = await import('../../src/core/clipboard-input');
  expect(createPolicy).not.toHaveBeenCalled();
  expect(readHtml('<p>one</p>')?.body.textContent).toBe('one');
  expect(second.readHtml('<p>two</p>')?.body.textContent).toBe('two');
  expect(createPolicy.mock.calls.map(([name]) => name)).toEqual(['react-smart-copy']);
  expect(second.forNativeUndo('two')).toBeNull();
  vi.stubGlobal('trustedTypes', undefined);
  expect(second.forNativeUndo('two')).toBe('two');
});

it('caches a denied name and lets a default policy or unenforced sink accept strings', () => {
  const createPolicy = vi.fn(() => { throw new TypeError('denied'); });
  vi.stubGlobal('trustedTypes', { createPolicy });
  expect(readHtml('<b>x</b>')?.body.textContent).toBe('x');
  expect(readHtml('<i>y</i>')?.body.textContent).toBe('y');
  expect(createPolicy).toHaveBeenCalledTimes(1);
});

it('uses an injected policy without coercing its output or creating another policy', () => {
  const createPolicy = vi.fn();
  vi.stubGlobal('trustedTypes', { createPolicy });
  const html = { toString: () => '<p>approved</p>' };
  configureTrustedTypes({ policy: { createHTML: () => html } });
  expect(forNativeUndo('original')).toBe(html);
  expect(readHtml('original')?.body.textContent).toBe('approved');
  expect(createPolicy).not.toHaveBeenCalled();
});

it('reports a blocked sink without exposing HTML-only content in text fallbacks', () => {
  vi.stubGlobal('trustedTypes', { createPolicy: vi.fn() });
  const onDiagnostic = vi.fn();
  configureTrustedTypes({ policy: null, onDiagnostic });
  vi.spyOn(DOMParser.prototype, 'parseFromString').mockImplementation(() => { throw new TypeError('TrustedHTML required'); });
  const source = { html: '<p data-copy-ignore>excluded</p>', text: 'https://example.org/' };
  expect(pasteToMarkdown(source)).toMatchObject({ source: 'text', markdown: source.text });
  expect(pasteToRich(source)).toMatchObject({ source: 'text', text: source.text });
  expect(readLink(source)).toMatchObject({ url: source.text });
  expect(parseTable({ ...source, html: '<table></table>' })?.source).toBe('text');
  expect(pasteToCode({ html: source.html })).toBeNull();
  expect(() => htmlToMarkdown(source.html)).toThrow(expect.objectContaining({ copyError: { type: 'unsupported', message: expect.stringContaining('trusted-types react-smart-copy') } }));
  expect(onDiagnostic.mock.calls).toEqual(Array.from({ length: 6 }, () => [{ reason: 'trusted-types-blocked' }]));
  configureTrustedTypes({ policy: { createHTML: () => { throw Error('rejected by application'); } } });
  expect(pasteToRich(source)?.text).toBe(source.text);
});

it('does not swallow an unrelated DOM failure', () => {
  vi.stubGlobal('trustedTypes', { createPolicy: vi.fn() });
  configureTrustedTypes({ policy: null });
  vi.spyOn(DOMParser.prototype, 'parseFromString').mockImplementation(() => { throw Error('unexpected'); });
  expect(() => readHtml('x')).toThrow('unexpected');
});

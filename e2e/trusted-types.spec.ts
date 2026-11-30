// This suite expects specific CSP reports, unlike the zero-violation docs fixture.
import { test, expect } from '@playwright/test';
import type * as Core from '../src/core';
import type * as Markdown from '../src/markdown';
import type * as Rich from '../src/rich';
import type * as Link from '../src/link';

const scenarios = {
  allowed: 'react-smart-copy',
  denied: "'none'",
  default: 'default',
  injected: 'app',
  duplicate: 'react-smart-copy',
  duplicatesAllowed: "react-smart-copy 'allow-duplicates'",
  report: "'none'",
  absent: '',
};

for (const [scenario, names] of Object.entries(scenarios)) {
  test(`HTML clipboard under Trusted Types: ${scenario}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const header = scenario === 'report' ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy';
    await page.route('**/trusted-fixture', route => route.fulfill({
      contentType: 'text/html',
      headers: names ? { [header]: `require-trusted-types-for 'script'; trusted-types ${names}; report-uri /tt-report` } : {},
      body: '<!doctype html><div contenteditable></div>',
    }));
    await page.route('**/tt-report', route => route.fulfill({ status: 204 }));
    await page.route('**/lib-copy/**', async route => {
      const response = await route.fetch({ url: route.request().url().replace('/lib-copy/', '/lib/') });
      await route.fulfill({ response });
    });
    await page.goto('/trusted-fixture');
    const result = await page.evaluate(async (mode) => {
      const violations: string[] = [];
      document.addEventListener('securitypolicyviolation', e => violations.push(e.effectiveDirective));
      const url = (entry: string) => new URL(entry, location.href).href;
      const core = await import(url('/lib/core.js')) as typeof Core;
      const md = await import(url('/lib/markdown.js')) as typeof Markdown;
      const rich = await import(url('/lib/rich.js')) as typeof Rich;
      const link = await import(url('/lib/link.js')) as typeof Link;
      const tt = (window as Window & { trustedTypes?: { createPolicy(name: string, rules: { createHTML(s: string): string }): Core.HtmlPolicyLike } }).trustedTypes;
      if (tt && (mode === 'default' || mode === 'injected')) {
        const policy = tt.createPolicy(mode === 'default' ? 'default' : 'app', { createHTML: s => s });
        if (mode === 'injected') core.configureTrustedTypes({ policy });
      }
      const source = { html: '<a href="https://html.example/">title</a>', text: 'https://plain.example/' };
      let converted: string;
      try { converted = md.htmlToMarkdown(source.html).markdown; }
      catch (error) {
        if (!core.isCopyFailure(error)) throw error;
        converted = `${error.copyError.type}: ${error.message}`;
      }
      const pasted = md.pasteToMarkdown(source);
      const second = mode.startsWith('duplicate') ? await import(url('/lib-copy/markdown.js')) as typeof Markdown : md;
      const editor = document.querySelector('div') as HTMLElement;
      const handled = rich.pasteAsRich({
        currentTarget: editor, target: editor, defaultPrevented: false, preventDefault() { /* synthetic paste */ },
        clipboardData: { getData: type => type === 'text/html' ? source.html : source.text },
      });
      const values = {
        supported: !!tt, converted, markdown: pasted?.markdown, duplicate: second.pasteToMarkdown(source)?.markdown,
        rich: rich.pasteToRich(source)?.source, link: link.readLink(source)?.url, handled, inserted: editor.textContent,
      };
      await new Promise(resolve => setTimeout(resolve, 50));
      return { ...values, violations };
    }, scenario);
    const blocked = result.supported && scenario === 'denied';
    const markdown = blocked ? 'https://plain.example/' : '[title](https://html.example/)';
    expect(result).toMatchObject({
      converted: blocked ? expect.stringMatching(/^unsupported: .*trusted-types react-smart-copy/) : markdown,
      markdown, duplicate: markdown, rich: blocked ? 'text' : 'html',
      link: blocked ? 'https://plain.example/' : 'https://html.example/', handled: !blocked, inserted: blocked ? '' : 'title',
    });
    if (result.supported && ['denied', 'report', 'default'].includes(scenario)) {
      expect(result.violations).toContain('trusted-types');
      expect(result.violations.every(d => d === 'trusted-types' || d === 'require-trusted-types-for')).toBe(true);
    } else expect(result.violations).toEqual([]);
    expect(errors).toEqual([]);
  });
}

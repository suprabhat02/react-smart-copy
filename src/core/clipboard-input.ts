import { copyFailure } from './errors';

export function suffixStart(text: string, matches: (ch: string) => boolean): number {
  let end = text.length;
  while (end > 0 && matches(text.charAt(end - 1))) end--;
  return end;
}

export const spaceOrTab = (ch: string): boolean => ch === ' ' || ch === '\t';

/** Match adjacent newlines together, but not newlines separated by horizontal space. */
export function collapseNewlineRuns(text: string): string {
  let start = 0;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '\r' && text[i] !== '\n') continue;
    let left = i;
    while (left > start && spaceOrTab(text.charAt(left - 1))) left--;
    out += text.slice(start, left) + ' ';
    while (text[i + 1] === '\r' || text[i + 1] === '\n') i++;
    while (spaceOrTab(text.charAt(i + 1))) i++;
    start = i + 1;
  }
  return out + text.slice(start);
}

/** Structural so applications can supply a native TrustedTypePolicy without global typings. */
export interface HtmlPolicyLike {
  createHTML(input: string): object | string;
}

export interface TrustedTypesOptions {
  readonly policy: HtmlPolicyLike | null;
  readonly onDiagnostic?: (event: { readonly reason: 'trusted-types-blocked' }) => void;
}

const slot = /* @__PURE__ */ Symbol.for('react-smart-copy.tt-policy');
type Parse = (html: string) => Document | null;
const realm = globalThis as typeof globalThis & {
  [slot]?: Parse;
  trustedTypes?: { createPolicy(name: string, rules: { createHTML(input: string): string }): HtmlPolicyLike };
};
let own: Parse;
let localPolicy: HtmlPolicyLike | null = null;

function install({ policy, onDiagnostic }: TrustedTypesOptions): Parse {
  localPolicy = policy;
  // Share the inert parser, NOT a callable pass-through policy, even across independent bundles.
  return realm[slot] = own = (html) => {
    try {
      return new DOMParser().parseFromString(trusted(policy, html), 'text/html');
    } catch (error) {
      if (policy === null && (realm.trustedTypes === undefined || !(error instanceof TypeError))) throw error;
      onDiagnostic?.({ reason: 'trusted-types-blocked' });
      return null;
    }
  };
}

function trusted(policy: HtmlPolicyLike | null, html: string): string {
  // lib.dom types the sink as string. Preserve the native TrustedHTML object at runtime.
  return (policy === null ? html : policy.createHTML(html)) as string;
}

function auto(): Parse {
  let policy: HtmlPolicyLike | null = null;
  try {
    policy = realm.trustedTypes?.createPolicy('react-smart-copy', { createHTML: (html) => html }) ?? null;
  } catch {
    // A name outside the CSP allowlist is rejected. A string still works with an app default policy.
  }
  return install({ policy });
}

/** Set the HTML policy for every copy of the library in this realm; null leaves enforcement to the browser. */
export function configureTrustedTypes(options: TrustedTypesOptions): void {
  install(options);
}

export function readHtml(html: string): Document | null {
  return typeof DOMParser === 'undefined' ? null : (realm[slot] ?? auto())(html);
}

export function unsupportedHtml(): never {
  throw copyFailure('unsupported', typeof DOMParser === 'undefined' ? 'HTML strings need DOMParser; pass a DOM node instead.' : 'Add `trusted-types react-smart-copy` to your CSP.');
}

/** Only for library-sanitized markup. A second bundle uses its sanitized DOM, not another bundle's private policy. */
export function forNativeUndo(html: string): string | null {
  if (realm[slot] === own) return trusted(localPolicy, html);
  return realm.trustedTypes === undefined ? html : null;
}

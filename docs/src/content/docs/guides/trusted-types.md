---
title: Trusted Types
description: Allow inert HTML parsing under Content Security Policy, or choose plain-text paste.
---

If your app enforces Trusted Types and needs HTML clipboard content, include the library's policy name:

```http
Content-Security-Policy: require-trusted-types-for 'script'; trusted-types react-smart-copy
```

The policy is created on the first HTML operation, never at import. It is not a sanitizer: clipboard markup is parsed in a detached document. Rich paste inserts only the cleaner's allowlisted output. The library never creates `default`. Independent bundles in one realm share the inert parser; you do not need `'allow-duplicates'` (which permits repeated policy creation). Each frame has its own realm.

To supply a policy your app already owns, call `configureTrustedTypes({ policy })` from `react-smart-copy/core` before using HTML. Only `createHTML` is required. With `{ policy: null }` the library leaves the decision to the browser: an existing app `default` policy can still accept strings. The optional `onDiagnostic` callback receives `{ reason: 'trusted-types-blocked' }` when parsing is refused; it receives no clipboard content.

When blocked, `pasteToMarkdown`, `pasteToRich` and `readLink` use the other clipboard flavours, or return `null` when nothing usable remains. `htmlToMarkdown(string)` and `prepareRich(string)` throw an `unsupported` `CopyFailure`: pass an already-parsed node to avoid the string sink. The table and code parsers also use the inert parser when reading HTML strings.

Chromium may report `script-src-attr` when it encounters an inline handler while parsing an inert document. The report does not mean the handler executed. In Report-Only mode a violation can be reported even though the operation succeeds.

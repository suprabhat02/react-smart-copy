---
"react-smart-copy": minor
---

HTML paste and conversion support Trusted Types. Allow `react-smart-copy` in your CSP or pass an application policy to `configureTrustedTypes`. If parsing is blocked, Markdown paste, rich paste and link reading use the plain-text flavour. `htmlToMarkdown(string)` throws a typed `unsupported` failure instead of exposing unfiltered content.

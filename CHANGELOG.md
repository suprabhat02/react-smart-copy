# react-smart-copy

## 1.32.0

### Minor Changes

- 05192a6: HTML paste and conversion support Trusted Types. Allow `react-smart-copy` in your CSP or pass an application policy to `configureTrustedTypes`. If parsing is blocked, Markdown paste, rich paste and link reading use the plain-text flavour. `htmlToMarkdown(string)` throws a typed `unsupported` failure instead of exposing unfiltered content.

### Patch Changes

- 05192a6: Long runs of whitespace, dots and zeros no longer stall clipboard text processing. File detection skips leading declarations in one pass. Rich-text and table processing no longer require `Array.prototype.at`, restoring compatibility with Safari 13.1.

## 1.31.3

### Patch Changes

- 779454c: Long numbered lists no longer freeze the page. The plain text written alongside rich HTML (by `pasteToRich`, `prepareRich` and `react-smart-copy/compat`) found each numbered item's place by scanning its whole list again, so a list of n items cost n²: an 8,000-item Word list took 7 seconds in Chrome, and 20,000 items over three minutes in tests. Each list is now numbered once, in linear time (116 ms for those 8,000 items).
  
  The numbers are also the ones a browser shows, checked against Chromium: an item after `<li value="9">` is 10 (it was counted from the list's start), `<ol reversed>` counts down, and a `start` or `value` that is not a number is ignored, where it wrote "NaN.".

## 1.31.2

### Patch Changes

- a21644d: Releases are now published from GitHub Actions through npm trusted publishing, so no long-lived npm token is stored anywhere and every version carries provenance tied to this repository and its release workflow. The package code is unchanged.

## 1.31.1

### Patch Changes

- 8e4b50c: A URL in text becomes a Markdown autolink only when its host is letters, digits, hyphens and dots, as real hosts are. A host such as `x.y=` is valid to the URL standard, but renderers read it differently: markdown-it linked `<http://x.y=:1>` to `http://x.y:1=`, so the link went somewhere other than its text. Such URLs are now kept as text, as other unusual addresses already were. Found by the randomized round-trip tests.

## 1.31.0

### Minor Changes

- e15dbb2: `react-smart-copy/compat`: a drop-in replacement for `react-copy-to-clipboard`. Change the import and keep the JSX: the same props, the same single child cloned with your other props, its own `onClick` kept, and `onCopy(text, result)`, now with a third argument saying why a copy failed. On the way it drops the blocking `window.prompt` on failure, writes plain text through the Clipboard API (no styling carried into the paste), and with `format: "text/html"` writes the HTML and its plain text, where the original wrote only the HTML. `onCopy` runs when the copy is written, still reports after a menu closes and unmounts it, and the whole component works on plain HTTP and in embedded apps. The migration guide lists each difference; the component is checked with a real click in Chromium, Firefox and WebKit.

## 1.30.0

### Minor Changes

- 58a2cf0: Copy a page as Markdown, cleanly. `htmlToMarkdown` leaves out heading permalinks: the `#`, `¶` or "Section titled" link that Starlight, Docusaurus, VitePress, MkDocs, Sphinx and GitHub put inside or beside every heading, so a copied page or a pasted docs section no longer reads `## Options¶`. A heading whose whole text is a link keeps it. A new `ignore` option (a CSS selector) leaves out demos, ads or widgets, and `[data-copy-ignore]` is now always left out, as it is in the rest of the library. The Markdown guide has a tested "Copy a page as Markdown" recipe, and the docs site has the button on every page.

## 1.29.3

### Patch Changes

- df11b47: Line breaks marked `aria-hidden` are kept. Slack marks every line break that way, and pasting a Slack message with `pasteToRich` (or copying one with `prepareRich` or `codeFromElement`) joined its lines: `…/runs/42npm run build`. `aria-hidden` keeps a decoration from screen readers; on a `<br>` it hides nothing on screen, so the lines now stay apart. Other `aria-hidden` content is still left out.

## 1.29.2

### Patch Changes

- 845d335: Markdown: URLs in pasted text no longer turn into broken links on GitHub. GitHub links a bare URL and keeps the backslash escapes inside it, so text such as `https://example.com/my_page` came out as `https://example.com/my\_page`, a link to the wrong address. Plain `http(s)` addresses are now written as autolinks (`<https://example.com/my_page>`), which every renderer follows exactly, and a link whose text is its own address is written the same way. URL-like text that is not a plain address is kept from being linked at all. Escaping is also tighter, matching CommonMark: underscores inside words (`snake_case`), `0.75`, `#hashtag`, `-5 °C` and `= a` stay as written, while a line such as `:-` that GitHub reads as a table delimiter row is now escaped. The property tests now check every output with GitHub's reference parser (micromark with GFM) as well as markdown-it. The `markdown` entry grows by about 0.5 kB.
- d787296: `CopyField` and `PasteField` now use the clipboard of the window they are rendered in. In a pop-out window (`window.open` plus a React portal), they used the opener's clipboard, which only works while the opener's document has focus, and the click happened in the pop-out. An adapter you pass in `copyOptions` or `pasteOptions` still wins. The docs show how to do the same with `useCopy` and `usePaste`. Also tested: drag-to-copy registered on a web component's host works for drags that start inside its shadow root.

## 1.29.1

### Patch Changes

- 2c6e1c5: Copy interceptors now work with web components. A scope registered around a component (Shoelace, Ionic, Lightning and similar build their cards and inputs in shadow DOM) used to miss text selected inside it and, worse, an input inside it: a redaction scope around a component's API-key field silently let the key through. The interceptor now follows the copy event's composed path to the real field, matches scopes through shadow roots, and reads selections that Safari and Chromium fold onto the component's host through `getComposedRanges`, nested components included. Closed shadow roots stay private, and a selection that starts outside a component and ends inside it is left to the browser. `useCopyInterceptor` grows by about 0.25 kB.

## 1.29.0

### Minor Changes

- fc9c4ac: Copy text the server makes after the click. `copy()` (and `CopyField`'s `value`) now accepts an async function, such as one that creates a share link: `copy(async ({ signal }) => (await fetch(url, { signal })).text())`. The write starts during the click with a promise of the text, so it works in Safari, which ends the click at the first `await`; checked in Chromium, Firefox and WebKit. The source receives the copy's `AbortSignal`, so `reset()` or unmounting also cancels the request, and text that arrives after that is never written. It may resolve to text or JSON. A rejected request is an `invalid-payload` error with the thrown value as its `cause`; if the write fails after the text arrived, `retry()` writes it again without asking the server.
  
  Type change: while an async source is still producing its text, `CopyingState.payload` is `null`, so its type is now `CopyPayload | null`. Code that reads `state.payload` during `copying` needs a null check; synchronous sources behave exactly as before. Custom adapters can implement the new optional `writeDeferred(text, context)` to start their write before the text arrives; without it, the machine waits for the text and calls `write`.
  
  `useCopy` grows by about 0.2 kB.

## 1.28.0

### Minor Changes

- 8d10299: Copy works in embedded apps. A Microsoft Teams tab, a SharePoint web part, a Storybook canvas or any app in a cross-origin iframe without `allow="clipboard-write"` has its async clipboard writes refused by Chromium (`NotAllowedError`), so copy buttons there failed with `permission-denied`. When that happens, the default adapter now copies text, HTML and JSON through the browser's `copy` command while the click is still fresh, as it already does on plain HTTP. When the command cannot help (an image, `legacyFallback: false`, an aborted copy), the browser's own error stands, classified as before. No size change for `useCopy`.

## 1.27.1

### Patch Changes

- da9f8db: Faster with large inputs, measured in real browsers. Pasting a 10,000-row table from Google Sheets is about 40% faster (in Chromium, 410 ms to 235 ms): cells holding one text node, nearly all of a spreadsheet's, are read without the general walk, and the table parser no longer strips event handler attributes from a document whose nodes never leave it. Copying on plain HTTP no longer lays out the whole payload: a megabyte goes from about 107 ms to 4 ms. Results are unchanged; a property test checks the fast path against the general one.

## 1.27.0

### Minor Changes

- 771fcd3: Copy now works where the async Clipboard API does not: on plain-HTTP pages (intranet tools, internal dashboards on an IP address) and in webviews without `navigator.clipboard`, text, HTML and JSON are copied through the browser's `copy` command, as `react-copy-to-clipboard` does. The payload is written exactly through the `copy` event: nothing is added to the visible page, the user's selection and focus are restored, and page copy handlers and interceptors do not rewrite it. HTML is copied as HTML where `ClipboardItem` is missing, instead of being reduced to text. Images still need HTTPS. Copies that used to fail with `insecure-context` or `unsupported` now succeed; pass `legacyFallback: false` to `createBrowserClipboardAdapter` to keep the old behaviour. `useCopy` grows by about 0.7 kB.
  
  New docs page: Migrating, from react-copy-to-clipboard, copy-to-clipboard, react-use and `navigator.clipboard`, with every snippet run as a test.

## 1.26.1

### Patch Changes

- 5c6400d: Capture and image: when an image from another site blocks the canvas (the browser's `SecurityError`), the failure now says so (CORS), and it is no longer reported as retryable. Trying again cannot change what the other site's server says, so a "Try again" button for it could never work. The error type is still `blob-generation-failed`, so nothing that switches on it breaks.

## 1.26.0

### Minor Changes

- e781fb7: Clipboard permission: `readClipboardPermission`, `watchClipboardPermission` (in `react-smart-copy/core`) and the `useClipboardPermission` hook tell you whether the browser will let the page read or write the clipboard, so a blocked paste button can say what to do instead of failing. The state is `granted`, `prompt`, `denied` or `unsupported`; Firefox and Safari have no such permission to query and say `unsupported`, which is not a refusal. It never reads the clipboard and never shows a prompt.

## 1.25.1

### Patch Changes

- e53b34f: Native copy: a selection that only reaches the edge of a scope no longer gives that scope the copy. Triple-clicking a paragraph ends at the start of the next block, so a higher-priority scope right below (a redaction zone, say) used to take the copy and the paragraph lost its attribution. A scope now takes a selection only when it selects something of it: text, or an image or other embedded element. Redaction is not weakened: selecting even one character of a scope still gives it the copy.

## 1.25.0

### Minor Changes

- d2725cf: Consistent limits, and a way to test against real clipboards.
  
  - `parseNumber`, `parseAddresses` and `extractOtp` take a `maxLength` option, like the other
    text parsers. Their limits are now named `DEFAULT_NUMBER_MAX_LENGTH`,
    `DEFAULT_ADDRESS_LIST_MAX_LENGTH` and `DEFAULT_OTP_MAX_LENGTH`; `NUMBER_MAX_LENGTH`,
    `ADDRESS_LIST_MAX_LENGTH` and `OTP_SCAN_LENGTH` stay as deprecated aliases until 2.0.
  - `parseAddresses` now accepts `maxAddresses: Infinity`, as every other limit does.
  - New docs: the Clipboard Inspector, which shows every format a paste holds and saves it as a
    capture for bug reports; the API conventions; and the proposal for a future 2.0.
  - The test suite has a corpus harness for real clipboard captures: each capture is run through
    every converter and held to a reviewed result. The corpus starts empty; captures made with
    the Inspector are what fill it.

## 1.24.1

### Patch Changes

- 598f765: Production hardening.
  
  - `extractOtp` is about four times faster on long text: keywords are found once per message instead of once per number. At its 100,000-character limit, hostile input now takes about 15 ms instead of 60 ms. A keyword cut off at the edge of the 60-character window no longer counts as a whole word.
  - Every export's type is written out (`isolatedDeclarations`), so the public API never depends on what TypeScript infers. The published declarations are unchanged apart from naming: `CopyField`, `PasteField` and `FILE_TYPES` have the same types, written explicitly.
  - The npm page shows the whole README again. npm cuts READMEs at 64 KiB, and it had grown past that. The README is now a 15 kB overview that links to the docs.
  - The docs have a new guide, Performance and limits: bundle costs, every parser's input limits, and the linear-time guarantee. Two docs examples that called `useCopyInterceptor` with the wrong arguments are fixed.

## 1.24.0

### Minor Changes

- 0639cda: `react-smart-copy/email`: lists of e-mail recipients, pasted and copied the way mail programs do.
  
  - `parseAddresses(text)` reads the lists people paste from Outlook, Gmail, Apple Mail, contact cards and spreadsheets:
    - entries separated by commas, semicolons, line breaks or tabs;
    - bare addresses, `Name <address>`, quoted names with escapes, Outlook's unquoted `Lima, Ana <ana@example.com>`, `address (Name)`, `mailto:` links, and names in the spreadsheet cells around an address.
  - Each address is checked:
    - its local part, a domain that can exist, and length limits;
    - invisible and direction-changing characters are turned away;
    - domains that mix Latin with Cyrillic or Greek letters are flagged `lookalike`.
  - Duplicates are dropped, without case, and invalid entries come back with a reason. International domains are given in ASCII for storing and in Unicode for showing. `domains` restricts a list to the domains you allow.
  - `pasteAddresses(event, { onAddresses })` is a paste handler for recipient fields; what was not an address stays in the field to be corrected.
  - `parseAddress`, `formatAddress` and `addressesPayload` handle one address and write lists back. Names are quoted as mail needs, and can never end a mail header.

## 1.23.0

### Minor Changes

- 56d72fa: `react-smart-copy/number`: numbers and amounts, pasted and copied exactly in any locale's format.
  
  - `parseNumber(text, { locale })` reads one number from pasted text:
    - group separators `,` `.` `'` and spaces (no-break and narrow ones too), in groups of three or lakh and crore grouping; wrong grouping gives `null`;
    - the decimal separator the text shows is one; only a lone `1,234` or `1.234` is settled by `locale`, and flagged `ambiguous`;
    - `-`, `+`, `−`, a trailing minus and accounting brackets; currency symbols and ISO codes before or after; `%` and `‰`; scientific notation; digits of any script.
    - It gives `value`, and `exact` as a decimal string with every digit as written, for money.
  - `pasteAsNumber(event)` inserts the number the way the field takes it: `exact` in `<input type="number">`, the locale's format in text fields with undo intact. Pastes that are not numbers are turned away.
  - `formatNumber` and `numberPayload` write a number, bigint or exact decimal string for any locale, grouped or not, rounded to `fractionDigits` without float error.
  - `numberSymbols(locale)` gives a locale's separators and grouping.

## 1.22.0

### Minor Changes

- bf9696d: `react-smart-copy/otp` and `useOtpField`: one-time codes, pasted and autofilled the way people expect.
  
  - `useOtpField` (React entry) and `createOtpField` (framework-agnostic) wire a row of single-character boxes:
    - typing moves to the next box; Backspace, Delete, the arrow keys, Home and End work as people expect;
    - pasting a code, or a whole SMS holding one, into any box fills them all;
    - SMS autofill on iOS and Android, through `autocomplete="one-time-code"` on the first box;
    - the WebOTP API with `webOtp: true`, cancelled when the boxes are detached or the code is typed;
    - an accessible name on every box, the numeric keyboard for numeric codes, and no autocorrect.
  - `extractOtp(text)` finds the code in an SMS or an e-mail: a code on its own, an origin-bound line (`@example.com #482913`, refused for another `domain`), or a number next to a word that names it, in twenty languages and with digits of any script. Prices, dates, times, phone numbers, order numbers and anything in a URL or an e-mail address are left alone. Linear time, first 100,000 characters.
  - `normalizeOtpText` reads digits of any script, and full-width characters, as ASCII.

## 1.21.0

### Minor Changes

- d4a643c: `react-smart-copy/secrets`: keep API keys, tokens, private keys, passwords, card numbers and IBANs out of pastes and copies.
  
  - `scanSecrets(text)` finds:
    - keys and tokens of AWS, GitHub, GitLab, Slack, Stripe, Google, npm, PyPI, SendGrid, Twilio and Azure, and JSON Web Tokens, by their documented formats;
    - PEM and OpenSSH private keys;
    - passwords in URLs and connection strings;
    - card numbers (Luhn and brand ranges) and IBANs (mod-97 and country lengths);
    - random-looking values assigned to secret names.
  - Each finding has a kind, a confidence and a masked preview, never the secret. Every pattern runs in linear time.
  - `redactSecrets(text)` replaces each secret, by default with `[redacted <label>]`.
  - `pasteWithoutSecrets(event)` redacts (undo intact) or blocks pastes that hold secrets.
  - `secretRedactor()` is a `useCopyInterceptor` transform that redacts secrets in what people copy from your page.
  - Works on servers too.

## 1.20.0

### Minor Changes

- 07af05f: `react-smart-copy/files`: take pasted and dropped files and folders safely.
  
  - `acceptFiles(source, options)` takes a paste or drop event (DOM or React), a `DataTransfer`, a `FileList` or a list of files. It walks dropped folders within `maxFiles`, `maxFileBytes`, `maxTotalBytes` and `maxDepth`, and accepts or rejects each file with a `reason` and a message that names the file by its safe name. With `digest: true`, each file gets a SHA-256 and repeated files are rejected as `duplicate`.
  - Types come from content, never from names or claimed types: more than 50 formats are recognised by their signatures, including Office and OpenDocument files told apart inside their ZIP. `accept` works like `<input accept>`, judged by content. Each accepted file's `upload` is the same bytes, with the safe name and the detected type.
  - Risky files are rejected by default: programs and scripts, HTML and SVG (active content), Office files with macros, content that contradicts the extension, double extensions (`invoice.pdf.exe`), and hidden characters in names (`photo\u202Egpj.exe`). `block` chooses which risks reject.
  - `inspectFile`, `detectFileType`, `safeFileName` and `matchesAccept` are exported as building blocks. Everything works on servers too (Node 18+).

## 1.19.1

### Patch Changes

- 5f391ed: New documentation site: a page for every feature, each with its live demo, plus search, a Releases page and guides, at https://suprabhat02.github.io/react-smart-copy/. Links to the old single page still work. The README's option tables now name their notes column. No change to the library's code.

## 1.19.0

### Minor Changes

- c5a7fd8: Paste into rich-text editors: `pasteToRich` and `pasteAsRich` in `react-smart-copy/rich`. What Google Docs, Word, Outlook, Gmail and web pages put on the clipboard becomes clean, semantic HTML for TipTap, ProseMirror, Lexical, Quill or a `contenteditable` element.
  
  - Formatting set by CSS becomes `<strong>`, `<em>`, `<u>`, `<s>`, `<code>`, `<sup>` and `<sub>`, and CSS wins over tags, as in the browser (Google Docs' non-bold `<b>` wrapper stays non-bold). Every style, class and id is left out, so the paste takes the editor's look.
  - Word's list paragraphs become nested lists with their numbering. Docs' paragraphs in list items and lists nested beside their items are put right. Mail layout tables become their content; data tables keep their sections, merged cells and captions. Code blocks keep their lines and indentation.
  - The output is canonical: the same content always gives the same HTML, and cleaning it again changes nothing.
  - The same sanitizer as `prepareRich`: allowlisted elements and attributes, absolute, scheme-checked URLs. Google and Outlook Safe Links redirects are unwrapped. Relative links resolve only against `base`. `removed` reports scripts, embeds, and unsafe links and images.
  - `formats` limits the output to what the editor holds, keeping all of the text: a heading becomes a bold paragraph, a list item a paragraph after its marker, a table its cells.
  - `pasteAsRich(event)` inserts into a `contenteditable` element with undo intact, and leaves plain-text pastes to the browser. Plain text through `pasteToRich` becomes paragraphs, without a DOM.
  - Property-tested against generated Docs, Word, mail and hostile HTML: only allowlisted markup, nothing for DOMPurify to remove, every visible character kept with the formats it showed, and a fixpoint.
  
  Also: link and image removal reports read the URL scheme as the URL parser does, so `java&#x09;script:` is reported as `javascript`.
  
  Also, across `markdown`, `code`, `link`, `table` and `rich`, pasted HTML is now parsed by one internal routine that removes event handler attributes as soon as it has parsed them, so no node of the inert document carries one.

## 1.18.0

### Minor Changes

- ec39721: One shared core for every entry point. Before, each entry point (`react-smart-copy`, `/core`, `/rich`, `/markdown`, ...) bundled its own copy of the copy and paste core. Now that code ships once, in `dist/chunks/`, and each entry point imports it.
  
  - **Smaller apps:** an app that uses several entry points loads the core once. An app using five of them is 24.6 kB instead of 25.5 kB (minified and brotlied). The minified JavaScript is 18% smaller, and the npm package shrinks from 4.2 MB to 3.0 MB unpacked.
  - **One `CopyFailure` class:** a failure from any entry point is an `instanceof` the `CopyFailure` exported by `react-smart-copy` and `react-smart-copy/core`. Before, each entry point had its own class, so `instanceof` failed across them (`isCopyFailure()` always worked, and still does).
  - **Nothing to change in your code:** the entry points, their exports and their types are the same, and each entry point alone is the same size as before. Only the React entry is a client module (`"use client"`); the build now checks that no other entry point reaches React, so server code can import them.

## 1.17.2

### Patch Changes

- 32f6427: - A `CopyFailure` thrown by your own `decode` or `encode` hook in `react-smart-copy/image` is passed on as it is, even when it comes from another entry point (such as `react-smart-copy/core`), which bundles its own copy of the class. It was wrapped in a new error before. `react-smart-copy/code` uses the same brand check. A lint rule now keeps `instanceof CopyFailure` out of the library.
  - Support, now checked on every change: TypeScript 5.0 and later (the published types are type-checked on 5.0 and 7), and Node.js 18, 20, 22 and 24 (every entry point of the packed package, through `import` and `require`).
  - Each GitHub release now holds the npm tarball and a Sigstore attestation of it (`gh attestation verify`).
  - Docs: the README states the supported TypeScript and Node.js versions, and the roadmap marks 1.17 shipped and lists 1.18 and 1.19. The docs site has a canonical URL.

## 1.17.1

### Patch Changes

- 5fd4ad3: Fix `formatColor` for greys from other colour spaces in `hsl` and `hwb`: white from `color(display-p3 1 1 1)` was written as `hsl(240 NaN% 100%)`, and greys from Lab or OKLCH came out with a made-up hue and saturation (`lab(100 0 0)` as `hsl(120 50% 100%)`). Greys are now `hsl(0 0% …)` and `hwb(0 …)`; real tints keep their hue, however faint.
  
  Also hardening, with no other change in behaviour:
  
  - Colour conversions are typed end to end: three-component vectors no longer need casts, so the compiler checks every step.
  - 100% test coverage now comes from deterministic tests alone, and the property tests run separately, so coverage never depends on a random seed. Colour property tests now draw edge values (0, 0.5, 1) often, and check that no format ever writes `NaN` and that greys stay grey.
  - Stricter TypeScript settings (`noPropertyAccessFromIndexSignature`, `noUnusedLocals`, `noUnusedParameters`), and type tests for `react-smart-copy/capture`.

## 1.17.0

### Minor Changes

- 86c7069: Add `react-smart-copy/rich`: copy styled content so it pastes as it looks in Gmail, Outlook, Apple Mail, Google Docs, Word, Notion and Slack.
  
  - `richPayload(element)` for a copy button, and `richTransform()` for `useCopyInterceptor`, so Ctrl/⌘+C of a selection is portable too. `prepareRich` returns `{ html, text, removed, truncated }`.
  - Only allowlisted elements and attributes are kept. Scripts, event handlers, embeds, SVG, media, forms and controls are left out, and so are hidden and `data-copy-ignore` content. `removed` lists what was left out and why.
  - Styles are inline, from what the reader sees (computed styles), and only where they change. Layout CSS is never copied.
  - Every colour (`oklch()`, `color()`, translucent `rgb()`) becomes opaque hex. With `colors: "readable"` (the default), light text from a dark theme takes the destination's colour.
  - Links and images get absolute, scheme-checked URLs. Images get their displayed size. `data:` images are opt-in.
  - Table rows sit in table bodies and blocks stay out of paragraphs, so nothing moves when the paste is parsed.
  - Readable plain text: bullets, numbers, tab-separated table cells.
  - Property-tested against hostile HTML: DOMPurify finds nothing to remove, and running the output through again changes nothing. Computed styles are checked end to end in Chromium, Firefox and WebKit.
  
  Also: every property test file now has a 60-second timeout, so heavy runs no longer time out on busy CI runners.

## 1.16.0

### Minor Changes

- c6d3a4b: Add `react-smart-copy/color`: copy and paste colours in every CSS format.
  
  - `colorPayload(color, { format })` copies a colour as hex, `rgb()`, `hsl()`, `hwb()`, `oklch()`, `oklab()`, `lab()`, `lch()` or `color(display-p3 …)`. Docs, Notion, Slack and mail also get a small swatch (`swatch: false` turns it off).
  - `parseColor` reads every CSS Color 4 notation: hex, the 148 named colours, `rgb()` and `hsl()` in both syntaxes, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, and `color()` in `srgb`, `srgb-linear`, `display-p3`, `xyz`, `xyz-d65` and `xyz-d50`. It returns `null` for anything else and never throws.
  - `formatColor` writes any of the formats. The default precision brings every 8-bit colour back exactly; this was checked on 836,056 colours. Colours outside sRGB are gamut-mapped as CSS Color 4 specifies (chroma reduced in OKLCH, hue kept); `gamut: "clip"` clips them instead. `inGamut` and `toGamut` are exported too.
  - `readColor` reads a pasted colour, including declarations copied from developer tools (`color: #3b82f6;`). `pasteAsColor` inserts any pasted colour in a field's format and keeps the browser's undo.
  - `contrastRatio` and `contrastLevel`: WCAG 2 contrast for normal and large text, never rounded up.
  - Accuracy is property-tested against culori, and checked against the browser's own CSS parser in Chromium, Firefox and WebKit.

## 1.15.0

### Minor Changes

- 5890272: Add sharing: one button that opens the share sheet on phones and tablets and copies a titled link everywhere else.
  
  - `useShare` (from `react-smart-copy`) returns `share`, `status` (`idle`, `sharing`, `shared`, `copied` or `error`) and `method`. `method` is `"native"` or `"copy"`, so the button can say "Share…" or "Copy link". It is `"copy"` during server rendering, then follows the device.
  - `react-smart-copy/share` (framework-agnostic): `shareOrCopy(content, options)` never rejects. It resolves to `shared`, `copied` (with its reason: `preferred`, `unsupported` or `fallback`), `cancelled` or `error` with a typed `CopyError`. Closing the share sheet is `cancelled`: never an error, and never a surprise copy. Also `shareMethod` and `describeShareError`.
  - `mode`: `"auto"` (default) uses the share sheet on touch-first devices, `"native"` uses it wherever available, and `"copy"` always copies. When the share sheet fails, the link is copied instead (`fallback: false` reports the error instead).
  - Links are checked like everything in `react-smart-copy/link`: safe schemes only, credentials removed, tracking parameters removed with `clean: true`, titles cleaned. Files go only to a share sheet that accepts them.
  - `react-smart-copy/link` constants are now marked pure, so bundles that don't use them drop them.

## 1.14.1

### Patch Changes

- 313622a: `react-smart-copy/markdown`: inline code in a table cell that holds a backslash before a pipe (such as `a\|b`) no longer breaks the table on GitHub and other GFM renderers. GFM splits table cells before it reads code spans, so a pipe after an odd number of backslashes cannot be written inside one code span. The code is now split around such a pipe, and the cell keeps its exact text. Every other pipe stays inside the code. Table output is now tested against micromark, the reference GFM parser, as well as markdown-it.

## 1.14.0

### Minor Changes

- 6140182: Add `react-smart-copy/link`: copy links that paste well everywhere and link to a passage of a page.
  
  - `linkPayload` copies a titled `<a>` link and the URL, so Slack, Google Docs, Notion, Teams and mail paste the title as a link and editors paste the URL. Plain text can be the URL, the title, both, or Markdown. `{ target: "drag" }` adds `text/uri-list` and `text/x-moz-url` for `useDragCopy`.
  - Every URL is resolved and checked: only `https:`, `http:`, `mailto:` and `tel:` by default (never `javascript:` or `data:`), user names and passwords removed, international domains in punycode. Titles are cleaned of hidden and reordering characters, capped, and escaped.
  - `cleanLinkUrl` and `clean: true` remove tracking parameters (`utm_*`, `fbclid`, `gclid`, `msclkid` and more) and keep everything else.
  - `textFragmentUrl` and `selectionLink` make links that scroll to and highlight a passage (`#:~:text=`), with each term inside one block and context added when the passage repeats.
  - `readLink` reads the one link a paste or drop holds, with its title. `pasteAsLink` turns selected text into a link when a URL is pasted over it, keeping the browser's undo.
  - No dependencies, about 4 kB; `linkPayload` alone is about 1.8 kB. Works on the server with a `base`.
  
  The README's drag-to-copy example now uses `linkPayload`, which escapes the title and checks the URL.

## 1.13.2

### Patch Changes

- 767446b: Documentation only: the README now says the library is tested in Chromium, Firefox and WebKit on every change, and how to run those tests. No code changes.

## 1.13.1

### Patch Changes

- aab62ce: `react-smart-copy/image`: every metadata check now reads only its own segment, chunk or Exif block. Before this, an empty JPEG APP2 segment could be classified from the bytes after it, so a malformed file kept a segment on the first strip and dropped it on the second. Fuzz tests found it. They now run five times as many cases in CI, and the case is a regression test.

## 1.13.0

### Minor Changes

- b99c852: Add `react-smart-copy/image`: get pasted and dropped images ready to upload, private and small.
  
  - `prepareImage(file, options?)`: removes metadata and fits the image to `maxWidth`, `maxHeight`, `maxPixels` and `maxBytes`. It re-encodes only when it has to. When only the metadata goes, every pixel stays the same. For a byte budget it searches for the highest JPEG or WebP quality that fits (down to `minQuality`), then reduces the size. `type: 'auto'` keeps PNG screenshots lossless while they fit, then moves to WebP or JPEG. When a limit can't be met, it is a `too-large` error, never an oversized file. Large reductions are drawn in halving steps.
  - `stripMetadata(file, options?)`: lossless metadata removal for JPEG, PNG, WebP and GIF. It removes Exif (camera, dates, serial numbers), the GPS location, embedded thumbnails, XMP, IPTC, comments, PNG text, multi-picture and depth images (MPF), content credentials (C2PA) and data appended after the image (motion photos). It keeps the colour profile, and the orientation in a 26-byte Exif block, so photos stay upright. Works on the server.
  - `readImageInfo(file)`: format, size, orientation, animation and the metadata a file carries, read from its bytes. This includes AVIF and HEIC, whose Exif and GPS are found through their item tables. It never decodes the picture and never trusts the file name or the claimed type.
  - Safe with hostile files: sizes are checked against `maxInputPixels` before decoding (decompression bombs), every parser read is bounded by its own box or chunk, and fuzz tests feed random and mutated files to every parser. Animations keep every frame by default (`animated: 'keep' | 'first-frame' | 'reject'`). Every failure is a typed error, and `signal` and `timeoutMs` cancel the work.
  - `removed` is read back from the output, not assumed (some encoders add their own colour profile), and an injectable `environment` takes a custom decoder or a test double.
  
  Also: the published `react-smart-copy/code` bundle no longer contains its lookalike table as raw Cyrillic and Greek letters (the build had turned the escapes into characters), so security scanners don't flag the package itself. Every release is now checked by the package's own `inspectCode` for hidden, reordering, control and lookalike characters before it is published.

## 1.12.0

### Minor Changes

- bece0dd: Add `react-smart-copy/code`: copy code the way developers expect, paste it safely.
  
  - `codePayload(source, options?)`: a copy payload for a string or a rendered, highlighted code block. It holds plain text for editors and terminals, plus monospaced HTML with the block's syntax colours for Google Docs, Word, Slack, Teams and mail. Line-number gutters, `user-select: none` and `aria-hidden` parts, hidden parts, buttons and `data-copy-ignore` are left out. `codeFromElement` returns just the text.
  - Terminal and REPL sessions copy as their commands (`prompt: 'auto'`): bash/zsh, PowerShell, cmd, Python, IPython and Node prompts, or your own pattern. Continued commands stay whole (a trailing backslash, a heredoc, an open quote), and output is dropped. `diff: 'after' | 'before'` copies one side of a unified diff, and `lineNumbers: true` removes typed line numbers that count up. Shared indentation and trailing whitespace are removed and line endings normalised. `normalizeCode` exposes all of this, and also works on the server.
  - `pasteAsCode(event, options?)`: a paste handler for code fields. It fixes curly quotes, dashes, no-break spaces and invisible characters, dedents, and indents each line to the cursor. The browser's undo stays intact. `onPaste` sees every finding and can cancel. `pasteToCode(result)` serves `usePaste`, CodeMirror and Monaco.
  - `inspectCode(text)` finds code that runs differently from how it reads, with line, column and Unicode name: Trojan Source bidi overrides (CVE-2021-42574), invisible identifiers (Hangul fillers), hidden tag characters, runs of variation selectors, Cyrillic and Greek lookalikes in Latin words, control characters, unusual spaces and typographic punctuation. Joiners in Arabic, Persian, Indic and emoji, and full-width punctuation in CJK text, are left alone. `cleanCode(text)` applies safe replacements until nothing fixable is left, and never guesses a letter.
  - Pasted code is never cut: past `maxLength` it is a `too-large` error, or a native paste with `pasteAsCode`. HTML is parsed inertly.
  
  `insertText` now lives in one shared module and is exported from both `/markdown` and `/code`.

## 1.11.0

### Minor Changes

- 94358e2: Add `react-smart-copy/markdown`: paste rich content as Markdown.
  
  - `pasteAsMarkdown(event, options?)`: a paste handler for a `<textarea>` or text `<input>` (`onPaste={pasteAsMarkdown}`). Rich pastes from Google Docs, Word, Notion, GitHub, web pages and mail are inserted as Markdown at the cursor. The browser's undo still works, with the paste as its own step, `input` events fire so React state follows, and `maxlength` is respected. Plain-text pastes, which are usually Markdown already, and code from editors are left to the browser.
  - `htmlToMarkdown(source, options?)`: HTML string or DOM node to CommonMark with GFM tables, strikethrough and task lists. Handles Google Docs (CSS-only bold and italic, the non-bold `<b>` wrapper, sibling-nested lists, redirect links), Word (`mso-list` lists), mail layout tables and code editors.
  - `pasteToMarkdown(result, options?)`, `insertText(field, text)` and `escapeMarkdown(text)` for custom flows, including `usePaste` and `PasteField`.
  - Correct by construction: every emphasis delimiter is checked with CommonMark's own pairing algorithm before it is kept, so text always renders as the same text. Property tests with a CommonMark parser check this.
  - Secure by default: inert parsing (no scripts, no requests), no raw HTML in the output, links limited to `http:`, `https:` and `mailto:`, images as alt text unless `images: 'keep'`, and explicit `maxLength`, `maxNodes` and `maxDepth` limits reported through `truncated`.

## 1.10.0

### Minor Changes

- 7a41986: Add `react-smart-copy/structured`: typed, versioned, validated application data on the clipboard.
  
  - `defineClipFormat({ id, version, schema, migrate, encode, text, html })` defines a format. The schema can be any Standard Schema (Zod, Valibot, ArkType, Effect Schema) or a plain validator function, and the value type is inferred from it.
  - `clipPayload(format, value)` builds a payload for `copy()`, a `useCopyInterceptor` transform or a `useDragCopy` source. It carries the data three ways: a web custom format (`web application/vnd.<id>+json`), a custom clipboard type, and a hidden envelope in the HTML, plus readable text and HTML for other apps. Every browser and paste path gets at least one.
  - `readClip(source, format)` / `readClipSync` read the data from a `PasteResult`, a `DataTransfer` or a payload, and return `ok`, `absent`, `invalid` or `unsupported-version`. They never throw for clipboard content. `clipAccept(...formats)` returns the `accept` list for `usePaste` and `PasteField`.
  - Security: carriers are size-checked before they are parsed (`maxBytes`, default 8 MiB), own `__proto__` keys are dropped, migrations run before the schema validates, and copying rejects values `JSON.stringify` would silently change (`NaN`, `BigInt`, `Map`, `Set`, functions).
  
  Core additions, all backward compatible:
  
  - `multi` payload items accept `optional: true`. An optional item is written only when `ClipboardItem.supports()` confirms its type, and is skipped otherwise instead of failing the copy.
  - Copy and drag events skip web custom formats, which only the async Clipboard API can write.
  - `accept` accepts web custom formats (`'web application/vnd.acme+json'`), and `+json` types arrive as strings. Wildcards never match either kind, so they must be listed exactly, as `image/svg+xml` already had to be.
  - New helpers `normalizeClipboardType` and `isWebCustomFormat`.

## 1.9.0

### Minor Changes

- f7eaabe: Add `react-smart-copy/table`: spreadsheet-ready copy and paste for tables.
  
  - **Copy:** `tablePayload(data)` returns an `html` payload, an HTML `<table>` plus tab-separated text, for `copy()`, `useCopyInterceptor` and `useDragCopy`. Rows paste as cells in Excel, Google Sheets, Numbers and LibreOffice, and as a table in Docs, Word and Notion. Numbers, bigints, booleans and dates stay typed; strings stay text, so leading zeros survive (`preserveText`). Text that would run as a formula is neutralised by default, following OWASP's CSV Injection guidance (`formulaGuard`).
  - **Sources:** `fromRows` for your own objects (type-checked column keys), `fromAgGrid` for AG Grid v31+ (Community and Enterprise), `fromTanStackTable` for TanStack Table v8 and v9 in any framework, and `fromTableElement` for any rendered `<table>`. No dependency on any grid library.
  - **Paste:** `parseTable` reads the HTML that Excel, Google Sheets, Word and web pages put on the clipboard (merged cells, line breaks, hidden rows) and falls back to tab-separated text, also on the server. `toRecords` maps a pasted range onto typed records by header, with aliases, and reports missing columns and parse errors. Explicit limits for rows, columns, cells and input length, reported through `truncated`.
  
  Also: a `CopyFailure` thrown inside a `copy()` source, a drag source or a copy transform now keeps its own error type (for example `too-large`) instead of becoming a generic `invalid-payload`.

### Patch Changes

- 06a4afe: Docs: the README roadmap now lists the `react-smart-copy/testing` subpackage under 1.6, the version it shipped in.

## 1.8.1

### Patch Changes

- 9e51b6d: Docs: the npm README now links the GitHub repository for stars and names the package author, and `package.json` carries the author's name and site.

## 1.8.0

### Minor Changes

- 3fdf411: Add `useDragCopy` — a headless React hook that makes any element draggable and populates its `DataTransfer` with structured data on `dragstart`.
  
  **Features:**
  
  - **Structured payloads** — `text`, `html` (with plain-text fallback), `json`, and `multi` (arbitrary MIME types).
  - **Zero Clipboard API** — works in every browser that supports HTML5 drag-and-drop.
  - **Always-fresh source** — the `source` callback reads the latest props/state on every drag, never stale closures.
  - **`enabled` prop** — remove `draggable` and the listener without unmounting; status resets to `idle`.
  - **`effectAllowed`** — controls the browser drag cursor and permitted drop effects.
  - **`onDragStart` prop path** — stable callback for use inside render-prop components or when the native listener alone isn't enough.
  - **SSR-safe** — no DOM access during server rendering; `draggable` is never set on the server.
  - **Framework-agnostic core** — `applyDragCopy` and `registerDragCopy` are also exported from `react-smart-copy/core`.
  
  ```tsx
  const { ref } = useDragCopy({
    source: () => ({ kind: 'html', html: '<b>Hello</b>', text: 'Hello' }),
    effectAllowed: 'copy',
  });
  return <div ref={ref}>Drag me</div>;
  ```

## 1.7.2

### Patch Changes

- 0c3f028: Docs: README footer now reads "Made with ❤️ from 🇮🇳". No code changes.

## 1.7.1

### Patch Changes

- 70d3ace: Copy interception: `selection.text` now matches what the browser itself would copy
  
  `CopySelection.text` was built from `Range#toString()`, which returns raw DOM text. In real
  browsers that meant source indentation, line breaks from your markup and visually hidden text
  leaked into rewritten copies, so an attribution transform produced messier text than a plain
  Ctrl/⌘+C. It is now read from `Selection#toString()`, which follows the rendered layout. `html`
  and `fragment` are unchanged.

## 1.7.0

### Minor Changes

- 5b043cd: Control what native copy puts on the clipboard: `useCopyInterceptor`
  
  Until now every copy the library handled started from a button. The copies people make most
  often are native: select, then Ctrl/⌘+C, Ctrl/⌘+X or the context menu. Those can now be
  rewritten, redacted or blocked inside any element.
  
  ```tsx
  const { ref } = useCopyInterceptor<HTMLElement>({
    transform: ({ text }) => `${text}\n\nSource: ${location.href}`,
  });
  return <article ref={ref}>…</article>;
  ```
  
  The transform receives the selection (`text`, `html`, a detached `fragment` safe to mutate,
  the `field` for inputs, and `kind`) and returns a string or a text/HTML/JSON/multi payload to
  write instead, `false` to block the copy, or nothing to leave it alone.
  
  - **Works everywhere, no prompt.** Writes go through the copy event's `clipboardData`, so
    there is no permission request and no HTTPS requirement. Only strings can be written this
    way: image payloads and `async` transforms are compile errors.
  - **Fails closed.** A transform that throws or returns something unwritable blocks the copy
    and reports `onError`, the safe default for redaction. `failureMode: "native"` lets the
    original copy through instead.
  - **Cuts behave like cuts.** In inputs and `contenteditable`, the selection is still removed
    after your content is written, through the browser's editing path (undo works, React sees
    `input`). A blocked cut deletes nothing.
  - **Deterministic overlap.** One document listener serves every scope. When a selection
    touches several, exactly one handles it: highest `priority`, then innermost, then document
    order. The winner sees the whole selection, so a high-priority redaction scope masks
    content copied across it and its neighbours.
  - **Framework-agnostic core.** `registerCopyInterceptor(element, options)` and
    `interceptCopyEvent(event, options)` in `react-smart-copy/core`; `readCopySelection(event)`
    for custom handlers.
  
  Tree-shaken: `useCopy`, `usePaste`, `CopyField` and `PasteField` are unchanged in size.
  `useCopyInterceptor` on its own is 2.28 kB (min + brotli).
  
  Not a security boundary: users can still screenshot or open dev tools. It guards against
  accidental copying of sensitive values.

## 1.6.0

### Minor Changes

- 2f75705: ## `react-smart-copy/testing` — test utilities subpackage
  
  A new **`react-smart-copy/testing`** entry point ships three utilities that
  make consumer test suites resilient to future API additions:
  
  ### `createPasteResult(init?)`
  
  Builds a complete, self-consistent `PasteResult` from partial input. Every
  field has a sensible default (`null`, `[]`, `'clipboard'`), so adding a
  required field in a future release will not break existing test code.
  
  ```ts
  import { createPasteResult } from 'react-smart-copy/testing';
  
  // Builds items, imageFiles, etc. automatically
  const result = createPasteResult({ text: 'hello', source: 'clipboard' });
  ```
  
  When `items` is omitted it is derived from `text`, `html`, and `images`;
  `imageFiles` is always computed from the intersection of `images` and `files`,
  exactly as the machine does.
  
  ### `createMockPasteAdapter()`
  
  Returns a controllable `PasteAdapter` backed by a result queue. Queue entries
  are consumed in FIFO order; an empty queue rejects with `'no-content'`.
  
  ```ts
  import { createMockPasteAdapter, createPasteResult } from 'react-smart-copy/testing';
  import { createPasteMachine } from 'react-smart-copy/core';
  
  const mock = createMockPasteAdapter();
  mock.queueResult(createPasteResult({ text: 'hello' }));
  mock.queueError(createCopyError('permission-denied', 'blocked'));
  
  const machine = createPasteMachine({ adapter: mock.adapter });
  await machine.paste();                    // → { status: 'read', result: … }
  expect(mock.readCount()).toBe(1);
  ```
  
  Pass `mock.adapter` as `adapter` in `createPasteMachine` options or in
  `usePaste`'s `adapter` prop.
  
  ### `createMockClipboardAdapter()`
  
  Returns a controllable `ClipboardAdapter` backed by a success/error queue.
  Captures the last payload the machine sent so you can assert on it.
  
  ```ts
  import { createMockClipboardAdapter } from 'react-smart-copy/testing';
  import { createCopyMachine } from 'react-smart-copy/core';
  
  const mock = createMockClipboardAdapter();
  mock.queueSuccess();
  
  const machine = createCopyMachine({ adapter: mock.adapter });
  await machine.copy('hello');
  expect(mock.lastPayload()).toEqual({ kind: 'text', value: 'hello' });
  ```
  
  ### Re-exports
  
  `react-smart-copy/testing` also re-exports the types most often needed in
  test files: `CopyFailure`, `CopyError`, `CopyPayload`, `PasteAdapter`,
  `PasteReadResult`, `PasteResult`, `PasteSource`, `PasteItem`, and
  `ClipboardAdapter`, so a single import path covers both the utilities and
  their types.
  
  ### Why now?
  
  v1.3.0 added `imageFiles` and v1.4.0 added `source: 'drop'` to `PasteResult`.
  Both releases required consumers to update hand-written result literals in their
  tests. `createPasteResult` absorbs future additions at the library level so
  that upgrading a minor release never touches test code.
  
  ### Bundle size
  
  683 B brotli (zero browser globals; works in Node, jsdom, and Deno).

## 1.4.0

### Minor Changes

- a7b04e9: **Drag-and-drop through the paste pipeline.**
  
  - **New: drops are pastes.** A dropped file or text selection goes through the same `accept` list, `maxBytes` / `maxItems` limits and image byte-checks as a paste, and resolves with `result.source === 'drop'`. Dropped image files arrive in `result.imageFiles` with their names.
  - **New: `PasteField.Zone` accepts drops by default.** It sets `data-drag-over` while an accepted drag is over it and announces `messages.dropped` ("Dropped content added"). If you override only `pasted`, for example to translate it, that message is used for drops too. Pass `droppable={false}` to keep the 1.3 behaviour. Your own `onDragEnter` / `onDragOver` / `onDragLeave` / `onDrop` handlers run first, and calling `preventDefault()` in one takes over.
  - **New in `usePaste`:**
    - `dropTargetProps`: spread it onto one element.
    - `isDragOver`.
    - `dropEvent`.
  
    Drops are kept separate from `targetProps`, so a textarea that only spreads `targetProps` keeps its native text drop.
  - **New in core:**
    - `machine.dropEvent(event)`.
    - `canAcceptDrag(dataTransfer, options)`: decides from the item kinds and types a browser exposes while dragging. A file whose type is hidden until the drop counts as a maybe.
    - The `PasteDropEventLike`, `DataTransferItemLike` and `PasteDropTargetProps` types.
  - **Safe in real browsers:**
    - Every `dragover` on the target is claimed. Drags the field doesn't accept get `dropEffect: 'none'`, so a rejected file is cancelled instead of being opened in place of your page.
    - Drags aimed at an `<input>`, `<textarea>` or editable region nested inside the target keep their native behaviour. Inside a target that is itself editable, every drop is still checked against `accept` and the limits.
    - The drop effect respects the source's `effectAllowed`.
    - The drag-over state clears on any drop or `dragend`, and when the pointer leaves for an element outside the target, so it can't get stuck.
  - **New: `describePasteError(error, source?)`.** Pass `state.source` to word drop failures as drops ("The dropped content is too large."). `messages.error` receives the source as its second argument.
  - **Changed:** the developer-facing `no-content` message now says "content" instead of "clipboard", since it covers drops too.
  - **Docs:** the README already said `PasteField.Zone` accepts drops, which wasn't true until this release.
  - Tests: 459 at 100% coverage, with drag behaviour also checked in Chromium against the docs site.
  - Size (brotli):
  
    | Bundle | 1.4.0 | 1.3.0 |
    |---|---|---|
    | `usePaste` | 4.29 kB | 3.79 kB |
    | `PasteField` | 7.03 kB | 6.37 kB |
    | core | 6.05 kB | 5.86 kB |
    | `useCopy`, `CopyField` + `CopyGroup`, capture | unchanged | |
  
  **Heads-up for TypeScript users.** Everything is additive, but:
  
  - **Exhaustive switches on the source.** `PasteSource` gains `'drop'`, so an exhaustive `switch` over `result.source` or `state.source` needs the new case.
  - **Hand-built objects.** If you build these types by hand, for example in test mocks, add the new members:
    - `UsePasteResult` (and so `PasteFieldContextValue`) gains `dropEvent`, `dropTargetProps` and `isDragOver`.
    - `PasteMachine` gains `dropEvent`.
  - **Messages.** `PasteFieldMessages` gains an optional `dropped`. `error` may receive a second `source` argument, and existing one-argument functions still fit.

## 1.3.0

### Minor Changes

- e1e010d: **Lifecycle callbacks, consistent `maxBytes`, and `PasteResult.imageFiles`.**
  
  - **New: `onCancel(reason)`.** `useCopy`, `usePaste`, `createCopyMachine` and `createPasteMachine` accept `onCancel`, called once when an in-flight operation is cancelled: `'reset'`, `'disconnect'` (unmount), or for paste `'superseded'` (a paste event replaced a Clipboard API read). It is not called when nothing was in flight, so React Strict Mode's extra mount/unmount is silent. The new `CopyCancelReason` and `PasteCancelReason` types are exported. (The callback is named `onCancel` rather than `onRelease` so it isn't confused with `CopyGroup`'s internal hand-off.)
  - **New: `onReset()`.** Called when `reset()` moves a copy or paste out of a non-idle state. When `reset()` cancels work, `onCancel('reset')` runs first, then `onReset()`. It is not called for the automatic `resetAfterMs` timer or a `CopyGroup` hand-off.
  - **New: `PasteResult.imageFiles`.** These are the entries of `files` that were verified as images. They keep their file names (retyped from their bytes when needed) and can go straight into `FormData`. Clipboard API image blobs, which have no names, stay in `images` only. The paste machine derives `imageFiles` from every adapter's result, so the field is always consistent.
  - **Changed: `maxBytes` counts UTF-8 bytes on every paste path.** Before this release, paste events and `readText()` measured strings in UTF-16 code units, while `navigator.clipboard.read()` charged `Blob.size`. The same text could therefore pass on one path and fail on another. Strings are now measured as they would be encoded, without allocating a copy. Non-ASCII text counts more than before: `'日本'` is 6 bytes, not 2. If you set a tight `maxBytes` for CJK or emoji-heavy content, check your limit.
  - **Changed:** if a custom adapter (typically untyped JavaScript) resolves a result without `images` or `files`, the paste now ends in an `error` state. Before, the incomplete object was stored as a successful read.
  - Tests: 427 at 100% coverage, including type-level tests for the new API.
  - Size (brotli):
  
    | Bundle | 1.3.0 | 1.2.0 |
    |---|---|---|
    | `useCopy` | 3.42 kB | 3.37 kB |
    | `usePaste` | 3.79 kB | 3.59 kB |
    | `PasteField` | 6.37 kB | 6.18 kB |
    | `CopyField` + `CopyGroup` | 5.55 kB | 5.51 kB |
    | core | 5.86 kB | 5.66 kB |
    | capture | 3.54 kB | unchanged |
  
  **Heads-up for TypeScript users.** No runtime behaviour you rely on is removed, but:
  
  - **Building results by hand.** `PasteResult` gains a required `imageFiles`. If you build `PasteResult` objects by hand, for example in test mocks or `onPaste` fixtures, add `imageFiles: []`.
  - **Custom adapters.** `PasteAdapter.read()` now resolves `PasteReadResult`, which is `PasteResult` without `imageFiles`. Existing adapters that return a full `PasteResult` keep compiling.
  - **Reading adapters directly.** If you store `createBrowserPasteAdapter().read()` in a variable typed `PasteResult`, change it to `PasteReadResult`.
  - **Options types.** `UseCopyOptions`, `UsePasteOptions` and the machine options gain the optional `onReset` and `onCancel`.

## 1.2.0

### Minor Changes

- **Paste retry, cancellation and `PasteField.Preview`.**
  
  - **New: paste `retry()`.** `usePaste` and `createPasteMachine` gain `retry()`, `canRetry` and a `maxRetries` option (default 3), matching the copy side. After a retryable failure of the Paste button (permission denied, page not focused, timeout), `retry()` reads the clipboard again; past the cap it fails with `max-retries-exceeded`. Keyboard-paste failures report `not-retryable`, because the event's data is gone once it has been handled. `canRetryPasteState()` is exported for vanilla use, and `PasteField.Trigger` render props now include `canRetry`.
  - **New: cancellation.** Every copy and paste gets an `AbortSignal` that fires on `reset()`, on unmount, or when a newer paste supersedes it, and never after the operation has finished. Late results were already ignored; now the work itself stops. Lazy image sources and custom adapters receive it as an optional last argument (`OperationContext`), `captureSource` / `captureImage` stop rasterising (combined with any `signal` you pass, without leaking listeners on browsers lacking `AbortSignal.any`), and the browser paste adapter stops reading further clipboard items. Existing adapters and sources keep working unchanged.
  - **Changed: cancelled operations resolve `{ status: 'ignored', reason: 'cancelled' }`.** If a copy or paste fails *after* you cancelled it (reset, unmount, superseded), the promise you awaited now resolves `ignored`/`cancelled` instead of `error`, and `onError` is not called. Code that shows a toast for `status === 'error'` no longer reports failures for work the user walked away from.
  - **New: `PasteField.Preview`.** Shows what was pasted: text (truncated at `maxTextLength`), image thumbnails with `imageAlt` text, and non-image file names. It never renders pasted HTML. Object URLs are revoked when the result changes and on unmount. Pass a function child to render `{ result, imageUrls }` yourself, and `placeholder` for the empty state.
  - **Fix:** `useCopy().canRetry` now reads `maxRetries` from the effective options, the same ones the machine uses.
  - **Docs:** the README's `PasteField` example passed `onPaste` to `PasteField.Root`, which has no such prop. It now goes in `pasteOptions`.
  - Tests: 398 at 100% coverage, including StrictMode runs of `CopyGroup` and `PasteField.Preview`, and type-level tests for the paste API.
  - Size (brotli): `PasteField` with `Preview` 6.18 kB (was 5.40), `usePaste` 3.59 kB (was 3.16), `useCopy` 3.37 kB (was 3.22), `CopyField` + `CopyGroup` 5.51 kB (was 5.37), core 5.66 kB (was 5.47), capture 3.54 kB (was 3.41).
  
  **Heads-up for TypeScript users.** All changes are additive, but if you build these types by hand (for example in test mocks), you'll need the new members:
  
  - `PasteErrorState` gains `source` and `retryCount`
  - `PasteMachine` gains `retry`; `UsePasteResult` (and so `PasteFieldContextValue`) gains `retry` and `canRetry`
  - `PasteFieldTriggerRenderProps` gains `canRetry`
  - `PasteIgnoredReason` gains `'nothing-to-retry'`, `'not-retryable'` and `'cancelled'`; `CopyIgnoredReason` gains `'cancelled'`. An exhaustive `switch` over ignored reasons needs the new cases.

## 1.1.1

### Patch Changes

- **Accessibility fixes for `PasteField` and `CopyField`.** No API changes; no bundle growth.
  
  - **Fix: `PasteField.Zone` accessible name.** The zone set both `aria-label` and `aria-labelledby`, and `aria-labelledby` wins, so a custom `zoneLabel` message or `aria-label` prop was silently ignored. The zone is now named by `aria-label` only ("Paste area for Notes"). Pass `aria-labelledby` yourself if you want to name it from another element.
  - **Fix: reduced motion in `PasteField.Trigger`.** The default label crossfade now respects `prefers-reduced-motion`, matching `CopyField.Trigger`. Both triggers now share one label component.
  - **New: `aria-busy` on triggers.** `CopyField.Trigger` and `PasteField.Trigger` set `aria-busy="true"` while a copy or paste is in flight, so screen readers know the action is in progress. The button is still never `disabled`, so focus stays put.
  - **New: `aria-keyshortcuts` on `PasteField.Zone`.** Defaults to `"Control+V Meta+V"` so screen-reader users hear how to paste. Override it with your own `aria-keyshortcuts` prop.
  - **Docs:** `maxRetries` JSDoc now states that `0` disables retry and `Infinity` allows unlimited retries.

## 1.1.0

### Minor Changes

- Add `PasteField` compound component — a headless, fully accessible paste UI that mirrors `CopyField` for the paste side.
  
  **New exports**
  
  - `PasteField` — compound component with `Root`, `Label`, `Status`, `Zone`, `Trigger` sub-components
  - `usePasteField()` — context hook for building custom sub-components inside `PasteField.Root`
  - `defaultPasteFieldMessages` — the default English messages object
  - `usePasteDisplayStatus` — flicker-free presentation hook for paste status (suppresses the `reading` flash on fast pastes)
  - `DEFAULT_PASTE_PENDING_DELAY_MS` / `DEFAULT_PASTE_MIN_PENDING_MS` — exported timing constants
  
  **`PasteField` highlights**
  
  - `PasteField.Zone` — a `<div role="region">` that accepts keyboard `paste` events and drag-and-drop, focusable by default (`tabIndex=0`)
  - `PasteField.Status` — displays a human-readable label per paste status (`idle → "Ready"`, `reading → "Reading…"`, `read → "Pasted"`, `error → "Error"`)
  - `PasteField.Trigger` — button that calls the Clipboard API; supports render-function children for full control
  - All parts carry `data-state` (real), `data-display-state` (flicker-free), and `data-revealed` attributes for CSS styling
  - Built-in `<LiveRegion>` announces success and error messages to screen readers
  - Full SSR support, `alwaysVisible` prop, custom `messages` overrides, `pendingDelayMs` / `minPendingMs` timing controls
  - 44 new tests; 350 tests total, 100% coverage maintained

## 1.0.0

### Major Changes

- v1.0.0 — production-ready release
  
  Full SSR safety audit across every hook and core module, verified with 10 dedicated SSR tests in a Node environment (no `window`). Hardened against prototype pollution in `CopyField` kind labels and clipboard adapter multi-format record creation. Comprehensive WCAG 2.1 AA accessibility audit confirmed compliance across all 10 relevant criteria. Performance and bundle size at peak — zero runtime dependencies, tree-shaking annotations throughout, frozen singletons, proper memoization. 302 tests at 100% coverage across statements, branches, functions, and lines. Package integrity verified with `publint --strict` and `@arethetypeswrong/cli`.

## 0.2.1

### Patch Changes

- **Security & accessibility hardening — all improvements are backwards-compatible.**
  
  ### Security
  - **ReDoS fix**: SVG attribute reading now uses pre-compiled `RegExp` objects instead of runtime-constructed ones — eliminates catastrophic backtracking risk on untrusted SVG markup
  - **Resource leak fix**: `withDeadline` (SVG/DOM capture) now aborts its internal `AbortController` on task completion, stopping downstream cooperative work from running after the result is already settled
  - **Async source guard**: passing an async function (returning a `Promise`) as the copy source now fails immediately with a clear `invalid-payload` error instead of silently breaking the user-gesture window required for clipboard writes
  
  ### Accessibility (WCAG)
  - **Live region role**: `LiveRegion` now uses `role="status"` for all politeness levels instead of `role="alert"` for assertive — `role="alert"` interrupts any sentence currently being spoken, which is inappropriate for copy feedback (WCAG 4.1.3)
  - **Mount-safe announcements**: the live region no longer writes its initial message as React children — it writes imperatively via a ref after mount, preventing spurious announcements on SSR hydration and strict-mode double-mounts in JAWS / NVDA
  - **Non-text payload labels**: `CopyField.Value` now renders a human-readable description for non-text payloads so screen-reader users know what will be copied: `html` → "Rich text", `image` → "Image", `json` → "JSON data", `multi` → "Mixed content"
  - **Accessible name guard**: `CopyField.Trigger` now guarantees a non-empty `aria-label` even if a custom `triggerLabel` message returns an empty string
  
  ### Robustness
  - **Ghost state eliminated**: in `PasteMachine`, option-resolution errors now transition directly to `error` without briefly passing through `reading` — observers no longer see a spurious intermediate state
  
  ### Performance
  - **`useMediaQuery` caching**: the `MediaQueryList` object is now cached in a ref and reused across renders; `matchMedia()` is called only when the query string changes, avoiding repeated parse/layout work on every render

## 0.2.0

### Minor Changes

- a21bd64: **Paste, copy groups and image capture.**
  
  - **`usePaste`**: read the clipboard with the same honest state machine as `useCopy` (`idle → reading → read | error`). Supports a Paste button (`paste()`) and keyboard paste with no permission prompt (`targetProps` or `listenOnDocument`). Strict by default: plain text only unless you `accept` more, images verified from their bytes, SVG never matched by wildcards, `maxBytes` / `maxItems` enforced before decoding. Framework-agnostic `createPasteMachine` and `createBrowserPasteAdapter` in `react-smart-copy/core`.
  - **`<CopyGroup>`**: only one `useCopy` / `CopyField` inside shows "Copied" at a time. Built on `createCopyCoordinator()`, also usable from vanilla `createCopyMachine({ coordinator })`.
  - **`react-smart-copy/capture`** (new, opt-in entry, zero dependencies): `svgToPngBlob`, `captureElement`, `captureSource` and `captureImage` to copy an `<svg>` or any element as a verified PNG, with pixel limits, timeouts and `AbortSignal` support.
  - **Fix (React 18)**: a fast `CopyField` copy could stay on "Copied" instead of auto-resetting, because `useDisplayStatus` updated state during render, which disturbs `useSyncExternalStore` on React 18.
  - **Fix**: an image copy is no longer reported as copied when a lax clipboard implementation resolves without reading an image source that failed.
  - `toCopyError(cause, operation)` now produces read-specific messages and classifies `AbortError` / `TimeoutError`. New `describePasteError()`.
  
  **Heads-up:** `CopyErrorType` gains `no-content`, `too-large`, `timeout` and `aborted`. If you keep an exhaustive `Record<CopyErrorType, string>` of translations, add these four keys.

## 0.1.0

### Initial release

- **`useCopy`**: an honest copy state machine (`idle → copying → copied | error`) with retry, auto-reset and stable function identities. `copy()` never rejects; it resolves to an outcome you can branch on.
- **`CopyField`**: headless compound component (`Root`, `Label`, `Value`, `Trigger`) with reveal on hover, focus and touch, a screen-reader announcement, and a stable-width trigger label.
- **Payloads**: plain text, rich HTML with a required plain-text fallback, JSON, and PNG image blobs, as a typed discriminated union.
- **`useDisplayStatus`**: flicker-free rendering status, so "Copying…" never flashes for a one-frame copy.
- **`useRevealOnInteraction`** and **`LiveRegion`** for building your own accessible copy rows.
- **`react-smart-copy/core`**: framework-agnostic `createCopyMachine` and the browser clipboard adapter.
- Typed errors with `describeCopyError()`. SSR-safe, zero runtime dependencies, dual ESM and CommonJS builds.

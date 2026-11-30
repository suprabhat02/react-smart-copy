---
"react-smart-copy": patch
---

Long runs of whitespace, dots and zeros no longer stall clipboard text processing. File detection skips leading declarations in one pass. Rich-text and table processing no longer require `Array.prototype.at`, restoring compatibility with Safari 13.1.

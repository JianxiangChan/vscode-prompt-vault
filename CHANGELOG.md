# Change Log

## 0.2.1

- Moved the extension from the generic `Other` Marketplace category to `AI` for better discovery among prompt and AI workflow tools.
- Marketplace metadata and release version update only; UI, runtime behavior, localization, and data format are unchanged from 0.2.0.

## 0.2.0

- Added automatic UI localization that follows VS Code's display language: Simplified Chinese (`zh-cn` / `zh-Hans`) shows Chinese, while English and unsupported languages fall back to English.
- Localized manifest labels (display name, description, view, commands) through `package.nls.json` and `package.nls.zh-cn.json`, plus the complete sidebar UI, native Quick Pick, notifications, form validation, backup/store errors, and accessibility labels.
- Built-in category names now have English display labels without changing their stored names or backup compatibility. Built-in prompt titles and bodies remain in their original Chinese.
- Added locale detection, catalog parity, localized error, and manifest tests (18 total) and real English VS Code integration assertions for language propagation. Added authentic English-interface screenshots and an English-first project homepage with `README.zh-CN.md` preserved for Chinese readers.
- Runtime data format and editing behavior are unchanged from 0.1.3.

## 0.1.3

- Served README icons, hero artwork, and all three UI screenshots from the immutable jsDelivr mirror pinned to `v0.1.2`, after raw GitHub intermittently returned HTTP 503 for screenshot requests on the Marketplace listing.
- Republished the Marketplace README so the gallery loads from a stable HTTPS image host. No code, data format, or UI behavior changed from 0.1.2.

## 0.1.2

- Added three genuine UI screenshots to the GitHub homepage and Marketplace README: browse the template library, read a complete preview, and insert a prompt at the editor caret.
- Documented that screenshots were captured from an isolated VS Code profile using only the default built-in templates and a temporary demo draft; no personal library or workspace data is included.
- Added the isolated showcase staging harness and kept documentation screenshots and developer tooling out of the VSIX. No runtime behavior changed from 0.1.1.

## 0.1.1

- Added the official Prompt Vault icon for VS Code, the Extensions view, and the Marketplace listing, with a scalable vector source and reproducible raster artwork.
- Redesigned the GitHub project homepage with branded artwork, installation choices, feature overview, privacy details, and clearer boundaries.
- Retained the Marketplace-compatible `Other` category and synchronized release metadata. No runtime behavior changed from 0.1.0.

## 0.1.0

- Initial standalone VS Code extension with a Prompt Vault sidebar Webview.
- Includes 38 built-in prompts across 8 categories, native quick-insert command, local CRUD, favorites and custom categories.
- Adds validated compatibility import/export for `dsh-prompt-vault-backup` version 1 with merge/replace previews.
- Inserts plain text at the active editor caret or replaces the current selection in one undoable edit.

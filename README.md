<p align="center"><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a></p>

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/JianxiangChan/vscode-prompt-vault@v0.1.2/media/icon.png" width="132" height="132" alt="Prompt Vault icon — a blue tile with stacked prompt cards">
</p>

<h1 align="center">Prompt Vault</h1>

<p align="center"><strong>Put your best prompts to work, right inside VS Code.</strong></p>

<p align="center">Local-first · 38 built-in templates · Insert at the caret · JSON backups shared with the DSH edition</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=JianxiangChan.prompt-vault-vscode"><img src="https://img.shields.io/badge/VS%20Code%20Marketplace-v0.2.0-007ACC?style=flat-square" alt="VS Code Marketplace v0.2.0"></a>
  <a href="https://github.com/JianxiangChan/vscode-prompt-vault/releases/tag/v0.2.0"><img src="https://img.shields.io/badge/GitHub%20Release-Download%20VSIX-2B6AE8?style=flat-square" alt="Download the VSIX from GitHub Releases"></a>
  <img src="https://img.shields.io/badge/license-MIT-10B5C9?style=flat-square" alt="MIT License">
  <img src="https://img.shields.io/badge/VS%20Code-%E2%89%A51.100-162B72?style=flat-square" alt="Requires VS Code 1.100 or newer">
  <a href="https://github.com/JianxiangChan/vscode-prompt-vault/actions/workflows/ci.yml"><img src="https://github.com/JianxiangChan/vscode-prompt-vault/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=JianxiangChan.prompt-vault-vscode"><img src="https://cdn.jsdelivr.net/gh/JianxiangChan/vscode-prompt-vault@v0.1.2/media/social-preview.png" alt="Prompt Vault — a local-first prompt template library for VS Code" width="100%"></a>
</p>

## Interface tour

> These are real screenshots of the extension running in VS Code with the English display language. They use an isolated test profile, only the default built-in library, and a temporary sample draft. No personal templates, workspaces, or chat data are included. Built-in prompt titles and bodies are still in their original Chinese in this release.

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/JianxiangChan/vscode-prompt-vault@v0.2.0/docs/screenshots/en/01-browse-templates.png" alt="Prompt Vault in the VS Code sidebar: English UI with category filters, template cards, favorite stars, and a sample draft in the editor" width="100%">
</p>

<p align="center"><strong>1 · Your prompt library, right in the sidebar</strong><br><sub>38 built-in templates ready to go · filter by category or favorites · titles, tags, excerpts, and character counts at a glance</sub></p>

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/JianxiangChan/vscode-prompt-vault@v0.2.0/docs/screenshots/en/02-template-preview.png" alt="Prompt Vault template preview in English: category and Built-in template badges, tags, character count, full prompt, and Insert into editor, Copy, Edit, Duplicate as new, and Delete actions" width="100%">
</p>

<p align="center"><strong>2 · Read the whole prompt before you use it</strong><br><sub>Category, tags, character count, and complete text in one place · insert, copy, edit, duplicate as new, or delete without leaving the sidebar</sub></p>

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/JianxiangChan/vscode-prompt-vault@v0.2.0/docs/screenshots/en/03-insert-at-caret.png" alt="Prompt Vault one-click insertion in English UI: the code review prompt is appended to review-notes.md at the caret, the editor becomes dirty, and a success toast confirms insertion" width="100%">
</p>

<p align="center"><strong>3 · Insert into the active editor in one click</strong><br><sub>Keep your existing draft, place the prompt at the caret, preserve its original formatting · every insertion is one undoable edit</sub></p>

## Interface language

Prompt Vault follows VS Code's display language automatically. The manifest labels (extension title, view, commands), sidebar Webview, native Quick Pick, notifications, validation messages, and storage/import errors are localized together.

| VS Code display language | Prompt Vault interface | Built-in prompt titles and bodies |
|---|---|---|
| Simplified Chinese (`zh-cn`, `zh-Hans`) | Simplified Chinese | Original Chinese prompt content |
| English and all other languages | English (fallback for unsupported languages) | Original Chinese prompt content; edit any built-in template or add your own in any language |

- Change the language with **Command Palette → Developer: Configure Display Language**, then restart or reload VS Code. VS Code applies the new display language when it reloads the extension host/window.
- Built-in category names are translated **for display only** in English (for example, `编程开发` appears as `Development`). Stored library names and exported backups remain unchanged for compatibility with the DSH edition.
- Custom template names, descriptions, tags, categories, and prompt bodies are always shown exactly as authored. The built-in prompt text is product content and is not machine-translated.
- Backup format identifiers (`dsh-prompt-vault-backup`, version `1`) are language-neutral and never translated.

## Why Prompt Vault?

Great prompts tend to get buried in chat history, random notes, and scratch documents. When it is time to write code, edit an article, or analyze a problem, hunting for the right wording and switching windows breaks your flow.

**Prompt Vault keeps reusable prompts one click away in the VS Code Activity Bar.** Search, preview, pick, and insert into your active editor. Edit, favorite, and group templates as your collection grows, then move them between machines with a validated JSON backup.

It does not call a model for you or silently rewrite your files. It simply delivers the right prompt to your caret.

## Highlights

| | Feature | What you can do |
|---|---|---|
| 📚 | **Ready out of the box** | **38 built-in templates across 8 categories**, covering development, writing, analysis, learning, productivity, ideation, and general assistance. Includes **16 Poteto prompts**. |
| 🔍 | **Find the right prompt fast** | Search titles, descriptions, tags, and full prompt text in real time. Narrow results by category or favorites. |
| 🌗 | **Preview and organize** | The sidebar shows list and detail panes side by side when wide, and switches between them when narrow. Create, edit, duplicate, favorite, and delete in one place. |
| ⌨️ | **Insert where you type** | With text selected, replace the selection; otherwise insert at the caret. The caret lands after the inserted text, and one Undo reverts the whole insertion. |
| 📋 | **Copy in a click** | Not writing into the current file? Copy the prompt text to the clipboard for any other app or chat. |
| 🗂️ | **Your own categories** | Add custom categories and delete empty ones you no longer need. Built-in templates can be edited into your own local versions. |
| 🎒 | **Portable, validated backups** | Export and import JSON with strict validation and merge or replace previews. Read backups from the DSH edition of Prompt Vault and take them back again. |
| 🌐 | **Follows VS Code** | Simplified Chinese and English interfaces are bundled; other display languages fall back to English. No separate extension setting needed. |
| 🛡️ | **Local-first** | Templates live only in VS Code's local global storage. No telemetry, no network access, no prompt execution, and no automatic saving or sending of editor contents. |

## Install

### From the VS Code Marketplace (recommended)

Open the Extensions view (`Ctrl+Shift+X`), search for **Prompt Vault**, and select **Install**. Or run this in the Command Palette:

```text
ext install JianxiangChan.prompt-vault-vscode
```

You can also use the command line:

```powershell
code --install-extension JianxiangChan.prompt-vault-vscode
```

[**View the Marketplace listing →**](https://marketplace.visualstudio.com/items?itemName=JianxiangChan.prompt-vault-vscode)

### Offline VSIX

Download `prompt-vault-vscode-0.2.0.vsix` from [GitHub Releases](https://github.com/JianxiangChan/vscode-prompt-vault/releases/latest), then run:

```powershell
code --install-extension prompt-vault-vscode-0.2.0.vsix
```

Alternatively, use **… → Install from VSIX…** in the Extensions view.

> Minimum VS Code version: `1.100.0`. Development and real Extension Host integration tests use VS Code `1.151.1` on Windows.

## Three steps to use it

1. Open a text file and put the caret where the prompt should go. Select existing text first if you want to replace it.
2. Select the **Prompt Vault** icon in the Activity Bar, find a template, and read its full preview.
3. Select **Insert into editor**. The prompt is written into the active editor and the caret lands after it.

**Prefer the keyboard?** Run `Prompt Vault: Quick Insert Template` from the Command Palette (`Ctrl+Shift+P`), type a keyword, and press Enter to insert into the active editor.

> Insertion is plain text rather than a snippet. Placeholders such as `{{variable}}`, Markdown, and code fences are inserted exactly as written so you remain in control.

## Local data and privacy

- Templates, categories, and favorites are stored in VS Code's own per-user extension storage. In a standard Windows installation this is typically:
  `%APPDATA%\Code\User\globalStorage\jianxiangchan.prompt-vault-vscode\library.json`
- Saves use a temporary file, `fsync`, and atomic replacement, with revision conflict checks and a cross-window directory lock. A damaged library file is never silently overwritten.
- **No network requests, no telemetry, and no model calls.** The `0.1.x` and `0.2.x` lines do not include AI polishing or automatic categorization.
- Prompt Vault does not read or modify DSH's `~/.dsh/data/prompt-vault/library.json`. Each product has its own data file and neither overwrites the other's edits.
- The only network activity comes from VS Code itself or links you explicitly open. The extension runtime has no cloud sync.

## Backup and migration

Prompt Vault for VS Code reads and writes the versioned JSON backup format used by the [DSH edition of Prompt Vault](https://github.com/JianxiangChan/dsh-prompt-vault):

```json
{
  "format": "dsh-prompt-vault-backup",
  "formatVersion": 1,
  "exportedAt": "2026-12-28T00:00:00.000Z",
  "categories": [],
  "templates": []
}
```

| Action | Behavior |
|---|---|
| **Export** | Download button at the top of the sidebar → native Save dialog. Runtime-only revision data is not included. |
| **Merge import** | Keep existing local content and add only missing template IDs and categories. Local edits are never overwritten and deleted built-in IDs are not resurrected. |
| **Replace library** | Restore the backup as a whole, including templates, favorites, custom categories, and category names edited in the other product. |

Imports never write immediately. Prompt Vault first validates the format, version, timestamps, fields, category references, ID conflicts, item limits, and the 32 MiB size limit, then shows a merge or replace preview. Confirmation is bound to the library revision that produced the preview; if another window writes in the meantime, the stale confirmation is rejected and you preview again. Export a backup before using Replace.

## Development and verification

```powershell
npm install
npm run typecheck
npm test
npm run package
```

- **Runtime:** VS Code Extension Host plus a React 19 sidebar Webview. No unbundled runtime dependencies need installing.
- **Build:** esbuild bundles the host and Webview. The Webview uses a nonce CSP, restricted `localResourceRoots`, and typed messages to the host. The host accepts only a template ID and reads prompt text from its own library.
- **Core and localization tests:** 18 automated tests cover seed data and independence, validation, backup round trips, merge/replace, atomic persistence, cross-window locks, idempotent replay, conflicts, damaged-file protection, busy locks, locale detection, complete English/Chinese message catalogs, manifest NLS, localized errors, and unchanged stored category names.
- **Real VS Code integration:** `npm run test:integration` starts an isolated English VS Code Extension Host and verifies activation, that `vscode.env.language` drives the HTML language and host errors, sidebar Webview resolution and CSP, caret insertion after an emoji prefix, selection replacement, exact caret placement, and single-step Undo. Automated tests also cover Simplified Chinese locale selection, its complete catalog, and localized errors; the original Chinese interface screenshots are preserved in `docs/screenshots/`.
- **Continuous integration:** GitHub Actions builds, type-checks, and runs the test suite on Ubuntu and Windows with Node.js 22 and 24.

### Brand and screenshot assets

- Extension icon: [`media/icon.png`](media/icon.png) (256×256, included in the VSIX) and scalable [`media/icon.svg`](media/icon.svg).
- Publisher avatar: [`media/icon-128.png`](media/icon-128.png) (128×128, used as the Visual Studio Marketplace Publisher Logo).
- Hero artwork: [`media/social-preview.png`](media/social-preview.png) (1280×640).
- Authentic English interface screenshots: [`docs/screenshots/en/`](docs/screenshots/en) — browse, preview, and insert at the caret (1610×975).
- Authentic Simplified Chinese interface screenshots: [`docs/screenshots/`](docs/screenshots) — the original captures used in the Chinese README. Screenshots and homepage artwork are served through an immutable jsDelivr tag mirror and are not included in the VSIX.
- Raster artwork is reproducibly generated by [`scripts/generate-brand-assets.py`](scripts/generate-brand-assets.py) with Pillow and NumPy (development only, not a runtime dependency).
- Screenshots are staged by [`scripts/showcase-host.cjs`](scripts/showcase-host.cjs) and [`test/showcase/index.cjs`](test/showcase/index.cjs) in an isolated VS Code profile with a temporary demo workspace. They never read the templates from your everyday profile.

## Known boundaries

- Operates only on the active VS Code text editor. It does not inject text into Copilot Chat or another extension's chat input; copy the prompt to the clipboard when you need it elsewhere.
- Without an active text editor, insertion stops and asks you to open a file and place the caret.
- The `0.1.x` and `0.2.x` lines do not include AI polishing, automatic title/category generation, or real-time sync across devices. A backup is a portable snapshot, not a sync protocol.
- The library is shared across the current VS Code user profile rather than isolated per workspace.
- UI localization currently covers Simplified Chinese and English. Other display languages fall back to English. Built-in titles, descriptions, tags, and prompt bodies remain in their original Chinese and can be edited locally.
- Current distribution channels are the **VS Code Marketplace** and **GitHub Releases**. Other extension marketplaces are not yet available.

## License

[MIT](LICENSE) © JianxiangChan

---

<p align="center"><sub>Prompt Vault · Your best prompts, always within reach.</sub></p>

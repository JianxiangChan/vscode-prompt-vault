<p align="center"><a href="README.md">English</a> · <strong>简体中文</strong></p>

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/JianxiangChan/vscode-prompt-vault@v0.1.2/media/icon.png" width="132" height="132" alt="Prompt Vault 扩展图标">
</p>

<h1 align="center">Prompt Vault</h1>

<p align="center"><strong>把常用提示词，变成随手可用的 VS Code 内置能力。</strong></p>

<p align="center">本地优先 · 38 条内置模板 · 在光标处一键插入 · 与 DSH 版 JSON 备份互通</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=JianxiangChan.prompt-vault-vscode"><img src="https://img.shields.io/badge/VS%20Code%20Marketplace-v0.2.1-007ACC?style=flat-square" alt="VS Code Marketplace v0.2.1"></a>
  <a href="https://github.com/JianxiangChan/vscode-prompt-vault/releases/tag/v0.2.1"><img src="https://img.shields.io/badge/GitHub%20Release-Download%20VSIX-2B6AE8?style=flat-square" alt="GitHub Release 下载 VSIX"></a>
  <img src="https://img.shields.io/badge/license-MIT-10B5C9?style=flat-square" alt="MIT License">
  <img src="https://img.shields.io/badge/VS%20Code-%E2%89%A51.100-162B72?style=flat-square" alt="VS Code 1.100 及以上">
  <a href="https://github.com/JianxiangChan/vscode-prompt-vault/actions/workflows/ci.yml"><img src="https://github.com/JianxiangChan/vscode-prompt-vault/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=JianxiangChan.prompt-vault-vscode"><img src="https://cdn.jsdelivr.net/gh/JianxiangChan/vscode-prompt-vault@v0.1.2/media/social-preview.png" alt="Prompt Vault — 本地优先的 VS Code 提示词模板库" width="100%"></a>
</p>

## 界面一览

> 以下均为扩展在真实 VS Code 中的界面截图。拍摄使用隔离的测试环境、默认内置模板和示例草稿，不包含任何个人模板或工作区数据。

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/JianxiangChan/vscode-prompt-vault@v0.1.2/docs/screenshots/01-browse-templates.png" alt="Prompt Vault 侧边栏：分类筛选、模板卡片、收藏星标与编辑器中的设计草稿" width="100%">
</p>

<p align="center"><strong>① 模板库就在侧边栏</strong><br><sub>38 条内置模板开箱即用 · 按分类或收藏筛选 · 标题、标签、正文摘要与字数清晰可见</sub></p>

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/JianxiangChan/vscode-prompt-vault@v0.1.2/docs/screenshots/02-template-preview.png" alt="Prompt Vault 模板预览：代码审查模板的标签、完整正文、插入、复制、编辑与收藏操作" width="100%">
</p>

<p align="center"><strong>② 先读完整正文，再决定怎么用</strong><br><sub>内置标记、分类、标签、字符数与正文一屏掌握 · 插入、复制、编辑、复制为新模板、删除都在手边</sub></p>

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/JianxiangChan/vscode-prompt-vault@v0.1.2/docs/screenshots/03-insert-at-caret.png" alt="Prompt Vault 一键插入：代码审查提示词被写入 review-notes.md 的当前光标处，状态栏显示未保存圆点与确认提示" width="100%">
</p>

<p align="center"><strong>③ 一键插入当前编辑器</strong><br><sub>保留已有文稿，把提示词写到光标处 · 模板格式原样保留 · 一次插入就是一次可撤销的编辑</sub></p>

## 界面语言：跟随 VS Code

Prompt Vault 0.2.0 起会读取 `vscode.env.language`，自动跟随 VS Code 的显示语言。扩展标题、视图名、命令面板、侧边栏 Webview、原生快速插入 Quick Pick、通知、校验错误、存储和导入错误一起切换。

| VS Code 显示语言 | Prompt Vault 界面 | 内置模板标题和正文 |
|---|---|---|
| 简体中文（`zh-cn`、`zh-Hans`） | 简体中文 | 原始中文内容 |
| 英文及其他语言 | 英文（不支持的语言回退英文） | 原始中文内容；可编辑内置模板或添加任意语言的自定义模板 |

- 通过 **命令面板 → Developer: Configure Display Language／开发人员: 配置显示语言** 切换，然后重启或重新加载 VS Code；扩展宿主／窗口重新加载后生效。
- 英文界面下，内置分类名仅在显示时翻译（例如 `编程开发` 显示为 `Development`）；本机存储和导出的备份仍保留稳定原名，以兼容 DSH 版。
- 自定义模板的标题、描述、标签、分类、正文始终按你的原文显示。内置提示词属于内容数据，本版不做机器翻译。
- 备份格式标识和字段名（`dsh-prompt-vault-backup`、`formatVersion` 等）与语言无关，不会翻译。

---

## 为什么是 Prompt Vault？

好提示词常常散落在聊天记录、笔记和临时文档里。真正要写代码、改文章或做分析时，再去找、复制、切换窗口、整理格式，思路已经断了。

**Prompt Vault 把常用的提示词收进 VS Code 活动栏。** 搜索、预览、选中，一键放进当前编辑器。需要时还能重写、收藏、分组，或者用一份可校验的 JSON 备份带到另一台设备。

它不替你调用模型，也不在后台悄悄改写文稿，只把提示词交付到你的光标处。

## 亮点

| | 能力 | 你可以做什么 |
|---|---|---|
| 📚 | **开箱即用** | 内置 **38 条模板、8 个分类**，涵盖编程开发、写作表达、分析研究、学习成长、效率、创意与通用助手；包含 **16 条土豆姐提示词**。 |
| 🔍 | **快速找到** | 实时搜索标题、描述、标签和完整正文；按分类或收藏筛选。 |
| 🌗 | **预览与整理** | 侧边栏宽时列表、正文双栏；窄时在列表和正文间自然切换。新建、编辑、复制为副本、收藏或删除，全在同一个面板。 |
| ⌨️ | **原地插入** | 把模板放到位；有选区就替换，没选区就在光标处插入。插入后光标停在正文末尾，一次撤销即可还原。 |
| 📋 | **随手复制** | 不适合直接写入当前文件？点一下复制正文，粘贴到任何应用。 |
| 🗂️ | **自己的分类** | 新建自定义分类，删除不再使用的空分类。内置模板也可以改成自己的版本。 |
| 🎒 | **备份可迁移** | 严格校验的 JSON 导出/导入，带合并或替换预览；可读取 DSH 版 Prompt Vault 的备份，也能把备份交还给 DSH 版。 |
| 🌐 | **跟随 VS Code 语言** | 内置简体中文与英文界面，其他显示语言回退英文，无需单独设置；详情见上方「界面语言」。 |
| 🛡️ | **本地优先** | 模板只保存在本机 VS Code 全局存储；无遥测、不联网、不执行提示词、不自动保存或发送编辑器内容。 |

## 安装

### 从 VS Code Marketplace 安装（推荐）

打开 VS Code 的扩展视图（`Ctrl+Shift+X`），搜索 **Prompt Vault — 本地提示词模板库**，点击安装；或在命令面板执行：

```text
ext install JianxiangChan.prompt-vault-vscode
```

也可以使用命令行：

```powershell
code --install-extension JianxiangChan.prompt-vault-vscode
```

[**查看 Marketplace 商品页 →**](https://marketplace.visualstudio.com/items?itemName=JianxiangChan.prompt-vault-vscode)

### 离线安装 VSIX

从 [GitHub Releases](https://github.com/JianxiangChan/vscode-prompt-vault/releases/latest) 下载 `prompt-vault-vscode-0.2.1.vsix`，然后：

```powershell
code --install-extension prompt-vault-vscode-0.2.1.vsix
```

或者在扩展视图右上角选择 **… → Install from VSIX…**。

> 最低 VS Code 版本：`1.100.0`。开发与真实扩展宿主测试环境：Windows 上的 VS Code `1.151.1`。

## 三步用起来

1. 打开一个文本文件，把光标放到目标位置；如果要改写已有文字，先选中它。
2. 点击活动栏的 **Prompt Vault** 图标打开模板库，找到合适的模板，阅读右侧完整预览。
3. 点击 **插入到编辑器**。模板正文会写入当前活动编辑器，光标落在其后。

**不想打开面板？** 按 `Ctrl+Shift+P`，执行 `Prompt Vault: 快速插入模板`，输入关键词后回车，模板会直接插入当前编辑器。

> 插入的是纯文本，不是 snippet。提示词中的 `{{变量}}`、Markdown 或代码围栏都会原样保留，由你决定如何填写。

## 本地数据与隐私

- 模板、分类和收藏保存在 VS Code 自己的扩展全局存储。Windows 本地环境通常位于：
  `%APPDATA%\Code\User\globalStorage\jianxiangchan.prompt-vault-vscode\library.json`
- 写入使用临时文件、`fsync` 与原子替换，并带修订号冲突检查与跨窗口目录锁；检测到损坏文件时不会静默覆盖。
- **不访问网络、不包含遥测、不调用模型。** 当前 `0.1.x`、`0.2.x` 不包含 AI 润色或自动分类。
- 不直接读写 DSH 的 `~/.dsh/data/prompt-vault/library.json`。两套产品各有自己的数据文件，不会争抢状态或自动覆盖编辑。
- 唯一的网络行为来自你使用的 VS Code 本身或在你要求下打开的链接；扩展运行时没有远程同步。

## 备份与迁移

Prompt Vault for VS Code 兼容 [DSH 版 Prompt Vault](https://github.com/JianxiangChan/dsh-prompt-vault) 使用的版本化 JSON 备份：

```json
{
  "format": "dsh-prompt-vault-backup",
  "formatVersion": 1,
  "exportedAt": "2026-12-28T00:00:00.000Z",
  "categories": [],
  "templates": []
}
```

| 操作 | 行为 |
|---|---|
| **导出** | 侧边栏顶部下载按钮 → 系统保存对话框。导出的备份不包含运行时内部修订号。 |
| **合并导入** | 保留本地已有内容，只新增缺少的模板 ID 与分类；不会覆盖同 ID 的本地编辑，也不复活已删除的内置模板。 |
| **替换模板库** | 用备份整体恢复模板、收藏、自定义分类及分类名称，包括在另一套产品里的改动。 |

导入不会直接写入：先校验格式、版本、时间戳、字段、分类引用、ID 冲突、数量上限与 32 MiB 容量，再显示合并或替换预览。确认与预览绑定同一个库修订号；若另一个窗口在预览后写入，会拒绝过期确认并要求重新预览。使用替换前建议先导出自己的备份。

## 开发与验证

```powershell
npm install
npm run typecheck
npm test
npm run package
```

- **运行时**：VS Code Extension Host + React 19 侧边栏 Webview，运行时无第三方依赖需要另外安装。
- **构建**：esbuild 打包宿主入口与 Webview；Webview 使用 nonce CSP、受限 `localResourceRoots` 和类型化消息与宿主通信。宿主只接受模板 ID，正文始终从宿主自己的库读取。
- **核心与本地化测试**：18 项自动化测试，覆盖默认模板与独立性、校验、备份往返、合并/替换、原子持久化、跨窗口锁、幂等重放、冲突、损坏文件保护、忙锁、语言识别、完整中英文消息目录、清单 NLS、本地化错误以及存储分类名不变。
- **真实集成测试**：`npm run test:integration` 在隔离的英文 VS Code 扩展宿主中验证激活、`vscode.env.language` 驱动 HTML 语言与宿主错误、侧边栏 Webview 解析与 CSP、含 emoji 前缀的光标插入、选区替换、正确光标落点以及单步撤销。自动化测试同时覆盖简体中文语言识别、完整目录和本地化错误；`docs/screenshots/` 保留了原始中文界面截图。
- **持续集成**：GitHub Actions 在 Ubuntu / Windows × Node.js 22 / 24 上构建、类型检查并运行核心测试。

### 品牌资产

- 扩展图标：[`media/icon.png`](media/icon.png)（256×256，随 VSIX 分发）与可缩放矢量原稿 [`media/icon.svg`](media/icon.svg)。
- 发布者头像：[`media/icon-128.png`](media/icon-128.png)（128×128，用于 Visual Studio Marketplace Publisher Logo）。
- 项目主页横幅：[`media/social-preview.png`](media/social-preview.png)（1280×640）。
- 真实界面截图：中文环境在 [`docs/screenshots/`](docs/screenshots/)，英文环境在 [`docs/screenshots/en/`](docs/screenshots/en)，各有模板浏览、正文预览、插入编辑器三张图片（1610×975，取自隔离 VS Code 的默认内置模板与示例草稿，不随 VSIX 分发）。
- 栅格资产由 [`scripts/generate-brand-assets.py`](scripts/generate-brand-assets.py) 用 Pillow + NumPy 可复现生成（仅开发时需要，不属于扩展运行时）。
- 截图布景由 [`scripts/showcase-host.cjs`](scripts/showcase-host.cjs) 与 [`test/showcase/index.cjs`](test/showcase/index.cjs) 启动独立用户配置和临时工作区，随后在真实 VS Code 窗口中捕获；不会读取日常配置的模板库。

## 已知边界

- 只操作当前活动的 VS Code 文本编辑器；不会向 Copilot Chat 或其他扩展的聊天输入框注入文字。需要时可复制正文到剪贴板。
- 没有活动文本编辑器时不会插入，会提示先打开文件并定位光标。
- `0.1.x`、`0.2.x` 不包含 AI 润色、自动标题/分类或跨设备实时同步；备份是可迁移快照，不是同步协议。
- 界面本地化目前支持简体中文与英文，其他显示语言回退英文；内置模板标题、描述、标签与正文仍保持原始中文，可在本机编辑覆盖。
- 模板库在当前 VS Code 用户配置内全局可见，不按 workspace 隔离。
- 当前发布渠道为 **VS Code Marketplace** 与 **GitHub Releases**；其他扩展市场尚未上架。

## License

[MIT](LICENSE) © JianxiangChan

---

<p align="center"><sub>Prompt Vault · 让好提示词留在手边。</sub></p>

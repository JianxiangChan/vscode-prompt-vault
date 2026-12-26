# Prompt Vault for VS Code

[![CI](https://github.com/JianxiangChan/vscode-prompt-vault/actions/workflows/ci.yml/badge.svg)](https://github.com/JianxiangChan/vscode-prompt-vault/actions/workflows/ci.yml)

一个本地优先、隐私友好的提示词模板库，以 VS Code 侧边栏 Webview 呈现。它可以独立使用，不依赖 DeepSeek Harness。

## 功能

- 活动栏 **Prompt Vault** 图标，点击后在侧边栏浏览模板库。
- 开箱即用 **38 条内置模板、8 个分类**：
  - 编程开发、写作表达、分析研究、学习成长、工作效率、创意策划、通用助手共 22 条；
  - 「土豆姐提示词」16 条。
- 搜索标题、描述、标签与完整正文；按分类或收藏筛选。
- 卡片列表 + 完整正文预览；宽面板自动双栏，窄侧边栏为列表/预览单栏切换。
- 新建、编辑、复制为副本、删除（二次确认）、收藏。
- 新建自定义分类；可删除空的自定义分类。内置模板允许编辑，修改保存在本机安装中。
- 一键插入当前编辑器光标处，或替换当前选区。纯文本原样插入，变量占位符不会被改写为编辑器 snippet；一次插入是一次独立撤销步骤。
- 插入后光标位于插入内容之后，并滚动到可见位置；文档已有选区时用模板正文替换选区。
- 复制模板正文到剪贴板。
- 命令面板快速入口：`Prompt Vault: 快速插入模板`，无需打开侧边栏。

## 安装（本地 VSIX）

从本项目的 Release/构建产物取得 `prompt-vault-vscode-0.1.0.vsix`，然后任选其一：

```powershell
code --install-extension prompt-vault-vscode-0.1.0.vsix
```

或在 VS Code 扩展面板右上角选择 **Install from VSIX…**。

最低 VS Code 版本：`1.100.0`。已在本机 VS Code `1.151.1` 上开发与验证。

GitHub Releases 提供同一版本的可下载 `.vsix`。源码、问题反馈与开发说明见 [GitHub 仓库](https://github.com/JianxiangChan/vscode-prompt-vault)。

## 使用

1. 点击活动栏 **Prompt Vault**，或执行命令 `Prompt Vault: 打开模板库`。
2. 打开一个文本文件，将光标放到目标位置，或选中要替换的文字。
3. 在模板卡片右侧预览正文，点击 **插入到编辑器**。

也支持 `Ctrl+Shift+P` → `Prompt Vault: 快速插入模板`：输入关键词，选择模板后回车插入当前编辑器。

### 数据与隐私

- 模板与分类保存在本机 VS Code 扩展全局存储中，Windows 通常位于：
  `%APPDATA%\Code\User\globalStorage\jianxiangchan.prompt-vault-vscode\library.json`
- 不执行提示词中的任何内容，不自动发送、不自动保存编辑器文件。
- 不包含遥测，不访问网络；0.1.0 不含 AI 润色。
- 写入使用临时文件 + fsync + 原子替换，带修订号冲突检查与跨窗口目录锁。
- 不直接读写 DSH 的 `~/.dsh/data/prompt-vault/library.json`，避免两套产品互相争用状态。

### JSON 备份

扩展兼容 Prompt Vault / DSH 的版本化备份格式：

```json
{
  "format": "dsh-prompt-vault-backup",
  "formatVersion": 1,
  "exportedAt": "2026-12-26T06:00:00.000Z",
  "categories": [],
  "templates": []
}
```

- **导出**：顶部下载按钮 → 系统保存对话框；运行时不带内部 revision。
- **导入**：顶部上传按钮 → 选择 JSON → 严格校验格式、版本、时间戳、字段、未知分类引用与容量 → 显示合并或替换预览 → 二次确认后才写入。
- **合并**保留本地已修改的模板，不覆盖同 ID 条目，也不复活用户删除的内置 ID；分类名称相同映射到本地分类，容量/ID 冲突有提示。
- **替换**整体恢复备份；预览会显示将被覆盖的当前数量并给出警告，建议先导出备份。
- 备份上限 32 MiB；导入预览绑定模板库 revision，预览后若有别的窗口写入，确认会被拒绝并要求重新预览。

## 开发

```powershell
npm install
npm run typecheck
npm test
npm run package
```

- 运行时：VS Code Extension Host + React 19 侧边栏。
- 构建：esbuild 打包 `src/extension.ts`（Node）与 `src/webview/main.tsx`（browser）；无运行时第三方依赖发布，React 已打入 webview bundle。
- 核心逻辑：`src/core`（校验、种子、备份、合并）与 `src/store.ts`（文件持久化）。
- Webview 使用 nonce CSP、受限 `localResourceRoots`，仅通过带相关 ID 的消息与扩展宿主通信。宿主只接受模板 ID，正文由宿主从自己的库读取后插入。

## 已知边界

- 只能操作当前活动的 VS Code 文本编辑器；不会向 Copilot Chat 或其他扩展的聊天输入框注入文字。可复制到剪贴板。
- 无活动文本编辑器时插入会提示先打开文件并定位光标。
- 未上架 VS Code Marketplace / Open VSX；当前交付 `.vsix` 本地安装。
- AI 润色/自动分类不在 0.1.0 范围。
- 可见的模板库为全局共享，不按 workspace 隔离。

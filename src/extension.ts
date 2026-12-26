import { randomBytes, randomUUID } from 'node:crypto'
import { readFile, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import * as vscode from 'vscode'
import {
  applyImportedLibrary,
  createBackupDocument,
  validateBackupDocument,
  LibraryValidationError,
  type ImportMetadata,
  type ImportMode,
  type ImportPreviewSummary,
  type Library,
  type LibrarySkeleton,
  type Template,
} from './core'
import type {
  ConfirmImportResponse,
  ExportResponse,
  HostResponse,
  InsertResponse,
  PickImportResponse,
  SaveResponse,
  StateResponse,
  WebviewRequest,
} from './protocol'
import { LibraryBusyError, LibraryConflictError, LibraryStore } from './store'

const MAX_BACKUP_BYTES = 32 * 1024 * 1024

interface PendingImport {
  fileName: string
  imported: LibrarySkeleton
  metadata: ImportMetadata
  baseRevision: number
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

class PromptVaultViewProvider implements vscode.WebviewViewProvider {
  private view: vscode.WebviewView | undefined
  private readonly pendingImports = new Map<string, PendingImport>()
  private readonly output = vscode.window.createOutputChannel('Prompt Vault')

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly store: LibraryStore,
  ) {}

  resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view
    const dist = vscode.Uri.joinPath(this.context.extensionUri, 'dist')
    view.webview.options = {
      enableScripts: true,
      enableForms: true,
      localResourceRoots: [dist],
    }
    view.webview.html = this.renderHtml(view.webview, dist)
    const subscriptions: vscode.Disposable[] = []
    subscriptions.push(view.webview.onDidReceiveMessage((message: unknown) => {
      void this.handleMessage(view.webview, message)
    }))
    view.onDidDispose(() => {
      for (const subscription of subscriptions) subscription.dispose()
      this.pendingImports.clear()
      if (this.view === view) this.view = undefined
    })
  }

  private renderHtml(webview: vscode.Webview, dist: vscode.Uri): string {
    const nonce = randomBytes(18).toString('base64')
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(dist, 'webview.js'))
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(dist, 'webview.css'))
    const csp = [
      "default-src 'none'",
      `img-src ${webview.cspSource} data:`,
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `font-src ${webview.cspSource}`,
      `script-src 'nonce-${nonce}'`,
    ].join('; ')
    return [
      '<!doctype html>',
      '<html lang="zh-CN">',
      '<head>',
      '  <meta charset="UTF-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1.0">',
      `  <meta http-equiv="Content-Security-Policy" content="${csp}">`,
      '  <meta name="color-scheme" content="light dark">',
      '  <title>Prompt Vault</title>',
      `  <link rel="stylesheet" href="${styleUri.toString()}">`,
      '</head>',
      '<body>',
      '  <div id="root"></div>',
      `  <script nonce="${nonce}" src="${scriptUri.toString()}"></script>`,
      '</body>',
      '</html>',
    ].join('\n')
  }

  private isRequest(value: unknown): value is WebviewRequest {
    if (typeof value !== 'object' || value === null) return false
    const record = value as Record<string, unknown>
    return Number.isInteger(record.id) && typeof record.type === 'string'
  }

  private async handleMessage(webview: vscode.Webview, raw: unknown): Promise<void> {
    if (!this.isRequest(raw)) return
    const request = raw
    try {
      let data: unknown
      switch (request.type) {
        case 'getState':
          data = { library: await this.store.read(), storagePath: this.store.file } satisfies StateResponse
          break
        case 'saveLibrary': {
          if (typeof request.payload !== 'object' || request.payload === null) {
            throw new Error('保存请求缺少模板库数据。')
          }
          try {
            const library = await this.store.save(request.payload.expectedRevision, request.payload.library)
            data = { status: 'saved', library } satisfies SaveResponse
          } catch (error) {
            if (error instanceof LibraryConflictError) {
              data = { status: 'conflict', library: error.current } satisfies SaveResponse
            } else {
              throw error
            }
          }
          break
        }
        case 'insertTemplate':
          data = await this.insertTemplate(request.payload.templateId)
          break
        case 'copyTemplate':
          data = await this.copyTemplate(request.payload.templateId)
          break
        case 'exportBackup':
          data = await this.exportBackup()
          break
        case 'pickImport':
          data = await this.pickImport()
          break
        case 'confirmImport':
          data = await this.confirmImport(request.payload.token, request.payload.mode)
          break
        default: {
          const exhaustive: never = request
          throw new Error(`不支持的请求：${JSON.stringify(exhaustive)}`)
        }
      }
      await webview.postMessage({ id: request.id, ok: true, data } satisfies HostResponse)
    } catch (error) {
      const code = (error as { code?: unknown })?.code
      const message = error instanceof LibraryBusyError
        ? error.message
        : error instanceof LibraryValidationError
          ? `模板内容不合法：${error.message}`
          : errorMessage(error)
      if (!(error instanceof LibraryValidationError) && !(error instanceof LibraryBusyError)) {
        this.output.appendLine(`[${new Date().toISOString()}] ${message}`)
      }
      await webview.postMessage({
        id: request.id,
        ok: false,
        error: { message, ...(typeof code === 'string' ? { code } : {}) },
      } satisfies HostResponse)
    }
  }

  private async templateById(templateId: unknown): Promise<Template> {
    if (typeof templateId !== 'string') throw new Error('模板 ID 无效。')
    const library = await this.store.read()
    const template = library.templates.find((item) => item.id === templateId)
    if (!template) throw new Error('找不到该模板，可能已在其他窗口删除。')
    return template
  }

  private async insertTemplate(templateId: string): Promise<InsertResponse> {
    const template = await this.templateById(templateId)
    const editor = vscode.window.activeTextEditor
    if (!editor) throw new Error('请先打开一个文本文件并把光标放到要插入的位置。')
    if (editor.document.isClosed) throw new Error('当前编辑器已关闭，请重新定位光标。')
    const selection = editor.selection
    const mode = selection.isEmpty ? 'inserted' : 'replaced'
    const startOffset = editor.document.offsetAt(selection.start)
    const applied = await editor.edit((builder) => {
      if (selection.isEmpty) builder.insert(selection.active, template.content)
      else builder.replace(selection, template.content)
    }, { undoStopBefore: true, undoStopAfter: true })
    if (!applied) throw new Error('编辑器拒绝了本次插入，文档可能是只读的。')

    const eolText = editor.document.eol === vscode.EndOfLine.CRLF
      ? template.content.replace(/\n/g, '\r\n')
      : template.content
    const desired = Math.min(startOffset + eolText.length, editor.document.getText().length)
    const caret = editor.document.positionAt(desired)
    editor.selection = new vscode.Selection(caret, caret)
    editor.revealRange(new vscode.Range(caret, caret), vscode.TextEditorRevealType.InCenterIfOutsideViewport)
    return { title: template.title, mode }
  }

  private async copyTemplate(templateId: string): Promise<{ title: string }> {
    const template = await this.templateById(templateId)
    await vscode.env.clipboard.writeText(template.content)
    return { title: template.title }
  }

  private async exportBackup(): Promise<ExportResponse> {
    const library = await this.store.read()
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
    const fileName = `prompt-vault-backup-${stamp}.json`
    const workspace = vscode.workspace.workspaceFolders?.[0]?.uri
    const defaultUri = workspace
      ? vscode.Uri.joinPath(workspace, fileName)
      : vscode.Uri.file(join(homedir(), 'Documents', fileName))
    const target = await vscode.window.showSaveDialog({
      title: '导出 Prompt Vault 备份',
      saveLabel: '导出备份',
      defaultUri,
      filters: { 'Prompt Vault JSON 备份': ['json'] },
    })
    if (!target) return { canceled: true }
    const targetPath = target.fsPath.toLowerCase().endsWith('.json') ? target.fsPath : `${target.fsPath}.json`
    const document = createBackupDocument(library)
    await writeFile(targetPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8')
    return {
      canceled: false,
      fileName: targetPath.split(/[\\/]/).pop(),
      templates: library.templates.length,
      categories: library.categories.length,
    }
  }

  private async pickImport(): Promise<PickImportResponse> {
    const picked = await vscode.window.showOpenDialog({
      title: '选择要校验的 Prompt Vault 备份',
      openLabel: '校验并预览',
      canSelectMany: false,
      canSelectFolders: false,
      filters: { 'Prompt Vault JSON 备份': ['json'] },
    })
    if (!picked || picked.length === 0) return { canceled: true }
    const uri = picked[0]
    const info = await stat(uri.fsPath)
    if (info.size > MAX_BACKUP_BYTES) throw new Error('备份文件超过 32 MiB，无法导入。')
    const text = await readFile(uri.fsPath, 'utf8')
    if (Buffer.byteLength(text, 'utf8') > MAX_BACKUP_BYTES) throw new Error('备份文件超过 32 MiB，无法导入。')
    let parsed: unknown
    try {
      parsed = JSON.parse(text.replace(/^\uFEFF/u, ''))
    } catch {
      throw new Error('备份不是有效的 JSON；模板库没有被改动。')
    }
    const { library: imported, metadata } = validateBackupDocument(parsed)
    const current = await this.store.read()
    const merge = applyImportedLibrary(current, imported, 'merge').report
    const replace = applyImportedLibrary(current, imported, 'replace').report
    const summary: ImportPreviewSummary = {
      ...metadata,
      baseRevision: current.revision,
      current: { templates: current.templates.length, categories: current.categories.length },
      source: {
        templates: imported.templates.length,
        categories: imported.categories.length,
        customTemplates: imported.templates.filter((template) => !template.builtin).length,
        favoriteTemplates: imported.templates.filter((template) => template.favorite).length,
      },
      merge,
      replace,
    }
    const token = randomUUID()
    this.pendingImports.clear()
    this.pendingImports.set(token, {
      fileName: uri.fsPath.split(/[\\/]/).pop() || uri.fsPath,
      imported,
      metadata,
      baseRevision: current.revision,
    })
    return { token, fileName: this.pendingImports.get(token)!.fileName, summary }
  }

  private async confirmImport(token: unknown, mode: unknown): Promise<ConfirmImportResponse> {
    if (typeof token !== 'string' || (mode !== 'merge' && mode !== 'replace')) {
      throw new Error('导入确认参数无效。')
    }
    const pending = this.pendingImports.get(token)
    if (!pending) throw new Error('导入预览已失效，请重新选择备份文件。')
    this.pendingImports.delete(token)
    const current = await this.store.read()
    if (pending.baseRevision !== current.revision) return { status: 'stale', library: current }
    const applied = applyImportedLibrary(current, pending.imported, mode as ImportMode)
    try {
      const library = await this.store.save(current.revision, applied.library)
      return { status: 'imported', library, mode, report: applied.report }
    } catch (error) {
      if (error instanceof LibraryConflictError) return { status: 'conflict', library: error.current }
      throw error
    }
  }

  async quickInsert(): Promise<void> {
    try {
      const library = await this.store.read()
      if (library.templates.length === 0) {
        void vscode.window.showInformationMessage('Prompt Vault：模板库还是空的，请添加模板。')
        return
      }
      const categoryName = new Map(library.categories.map((category) => [category.id, category.name]))
      interface PromptPick extends vscode.QuickPickItem {
        templateId: string
      }
      const items: PromptPick[] = library.templates.map((template) => ({
        label: template.favorite ? `★ ${template.title}` : template.title,
        description: `${categoryName.get(template.categoryId) || '未分类'} · ${template.tags.map((tag) => `#${tag}`).join(' ')}`.trim(),
        detail: template.content.replace(/\s+/gu, ' ').slice(0, 240),
        templateId: template.id,
      }))
      const picked = await vscode.window.showQuickPick(items, {
        title: 'Prompt Vault · 快速插入模板',
        placeHolder: '搜索标题、分类、标签或正文摘要，回车插入当前编辑器',
        matchOnDescription: true,
        matchOnDetail: true,
      })
      if (!picked) return
      const result = await this.insertTemplate(picked.templateId)
      void vscode.window.showInformationMessage(
        result.mode === 'replaced' ? `已用「${result.title}」替换选区。` : `已插入「${result.title}」到编辑器。`,
      )
    } catch (error) {
      this.output.appendLine(`[${new Date().toISOString()}] ${errorMessage(error)}`)
      void vscode.window.showErrorMessage(`Prompt Vault：${errorMessage(error)}`)
    }
  }

  dispose(): void {
    this.output.dispose()
  }
}

export function activate(context: vscode.ExtensionContext): { store: LibraryStore; provider: PromptVaultViewProvider } {
  const store = new LibraryStore(join(context.globalStorageUri.fsPath, 'library.json'))
  const provider = new PromptVaultViewProvider(context, store)
  context.subscriptions.push(
    provider,
    vscode.window.registerWebviewViewProvider('promptVault.sidebar', provider, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
    vscode.commands.registerCommand('promptVault.openSidebar', async () => {
      await vscode.commands.executeCommand('workbench.view.extension.promptVault')
    }),
    vscode.commands.registerCommand('promptVault.quickInsert', () => provider.quickInsert()),
  )
  return { store, provider }
}

export function deactivate(): void {
  // VS Code disposes registered subscriptions and view resources.
}

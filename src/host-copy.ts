import type { AppLocale } from './i18n'

export interface HostCopy {
  invalidTemplateContent(detail: string): string
  invalidSavePayload: string
  unsupportedRequest(detail: string): string
  invalidTemplateId: string
  templateNotFound: string
  noActiveTextEditor: string
  editorClosed: string
  editorRejected: string
  exportDialogTitle: string
  exportSaveLabel: string
  backupFileFilter: string
  importDialogTitle: string
  importOpenLabel: string
  backupTooLarge: string
  invalidBackupJson: string
  invalidImportConfirmation: string
  importPreviewExpired: string
  quickPickEmpty: string
  quickPickTitle: string
  quickPickPlaceholder: string
  uncategorized: string
  quickPickInserted(title: string): string
  quickPickReplaced(title: string): string
  errorMessage(detail: string): string
}

const zhCN: HostCopy = {
  invalidTemplateContent: (detail) => `模板内容不合法：${detail}`,
  invalidSavePayload: '保存请求缺少模板库数据。',
  unsupportedRequest: (detail) => `不支持的请求：${detail}`,
  invalidTemplateId: '模板 ID 无效。',
  templateNotFound: '找不到该模板，可能已在其他窗口删除。',
  noActiveTextEditor: '请先打开一个文本文件并把光标放到要插入的位置。',
  editorClosed: '当前编辑器已关闭，请重新定位光标。',
  editorRejected: '编辑器拒绝了本次插入，文档可能是只读的。',
  exportDialogTitle: '导出 Prompt Vault 备份',
  exportSaveLabel: '导出备份',
  backupFileFilter: 'Prompt Vault JSON 备份',
  importDialogTitle: '选择要校验的 Prompt Vault 备份',
  importOpenLabel: '校验并预览',
  backupTooLarge: '备份文件超过 32 MiB，无法导入。',
  invalidBackupJson: '备份不是有效的 JSON；模板库没有被改动。',
  invalidImportConfirmation: '导入确认参数无效。',
  importPreviewExpired: '导入预览已失效，请重新选择备份文件。',
  quickPickEmpty: 'Prompt Vault：模板库还是空的，请添加模板。',
  quickPickTitle: 'Prompt Vault · 快速插入模板',
  quickPickPlaceholder: '搜索标题、分类、标签或正文摘要，回车插入当前编辑器',
  uncategorized: '未分类',
  quickPickInserted: (title) => `已插入「${title}」到编辑器。`,
  quickPickReplaced: (title) => `已用「${title}」替换选区。`,
  errorMessage: (detail) => `Prompt Vault：${detail}`,
}

const en: HostCopy = {
  invalidTemplateContent: (detail) => `Invalid template content: ${detail}`,
  invalidSavePayload: 'The save request is missing library data.',
  unsupportedRequest: (detail) => `Unsupported request: ${detail}`,
  invalidTemplateId: 'The template ID is invalid.',
  templateNotFound: 'That template could not be found. It may have been deleted in another window.',
  noActiveTextEditor: 'Open a text file and place the caret where you want to insert the prompt first.',
  editorClosed: 'The active editor was closed. Place the caret again and retry.',
  editorRejected: 'The editor rejected this insertion. The document may be read-only.',
  exportDialogTitle: 'Export Prompt Vault Backup',
  exportSaveLabel: 'Export Backup',
  backupFileFilter: 'Prompt Vault JSON Backup',
  importDialogTitle: 'Select a Prompt Vault Backup to Validate',
  importOpenLabel: 'Validate & Preview',
  backupTooLarge: 'The backup exceeds 32 MiB and cannot be imported.',
  invalidBackupJson: 'The backup is not valid JSON. Your library was not changed.',
  invalidImportConfirmation: 'The import confirmation is invalid.',
  importPreviewExpired: 'This import preview has expired. Select the backup file again.',
  quickPickEmpty: 'Prompt Vault: Your library is empty. Add a template first.',
  quickPickTitle: 'Prompt Vault · Quick Insert Template',
  quickPickPlaceholder: 'Search title, category, tags, or prompt text. Press Enter to insert into the active editor.',
  uncategorized: 'Uncategorized',
  quickPickInserted: (title) => `Inserted “${title}” into the editor.`,
  quickPickReplaced: (title) => `Replaced the selection with “${title}”.`,
  errorMessage: (detail) => `Prompt Vault: ${detail}`,
}

export function getHostCopy(locale: AppLocale): HostCopy {
  return locale === 'zh-CN' ? zhCN : en
}

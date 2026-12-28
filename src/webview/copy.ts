import { localeFromLanguage, type AppLocale } from '../i18n'

export interface WebviewCopy {
  genericError: string
  conflictReloadedNotice: string
  saveFailed: string
  titleRequired: string
  titleTooLong(max: number): string
  descriptionTooLong(max: number): string
  contentRequired: string
  contentTooLong(max: number): string
  tooManyTags(max: number): string
  tagTooLong(max: number): string
  templateDeleted: string
  formConflict: string
  created(title: string): string
  saved(title: string): string
  unfavorited(title: string): string
  favorited(title: string): string
  duplicateSuffix: string
  duplicated(title: string): string
  deleted(title: string): string
  inserted(title: string): string
  replaced(title: string): string
  insertFailed: string
  copiedToClipboard(title: string): string
  copyFailed: string
  exported(fileName: string, templates: number, categories: number): string
  exportFailed: string
  backupFileFallback: string
  backupReadFailed: string
  stalePreview: string
  importConflict: string
  restoredBackup(templates: number, categories: number): string
  mergedBackup(addedTemplates: number, addedCategories: number, kept: number): string
  importFailed: string
  categoryRequired: string
  categoryTooLong(max: number): string
  categoryLimitReached(max: number): string
  categoryExists: string
  categoryAdded(name: string): string
  onlyEmptyCategory: string
  categoryRemoved(name: string): string
  localOnlyNote: string
  exportTooltip: string
  importTooltip: string
  newButton: string
  loadingLibrary: string
  loadFailedTitle: string
  reload: string
  loadFailedNote: string
  closeToast: string
  templateListAria: string
  filterGroupAria: string
  previewTemplateAria(title: string): string
  searchPlaceholder: string
  clearSearch: string
  allFilter: string
  favoritesFilter: string
  uncategorized: string
  newCategory: string
  newCategoryPlaceholder: string
  add: string
  cancel: string
  deleteEmptyCategory: string
  nonEmptyCategoryTooltip: string
  deleteEmptyCategoryTooltip: string
  builtinBadge: string
  charactersCount(count: number): string
  addFavoriteFor(title: string): string
  removeFavoriteFor(title: string): string
  favoriteTemplateAria: string
  unfavoriteTemplateAria: string
  emptySearchTitle: string
  emptyFavoritesTitle: string
  emptyCategoryTitle: string
  emptySearchBody: string
  emptyFavoritesBody: string
  emptyCategoryBody: string
  createInThisCategory: string
  createFirstTemplate: string
  templateCount(count: number): string
  showingCount(count: number): string
  detailEmptyTitle: string
  detailEmptyBody: string
  backToList: string
  builtinTemplateBadge: string
  customTemplateBadge: string
  fullPromptLabel: string
  insertIntoEditor: string
  copy: string
  copyToClipboardTitle: string
  edit: string
  duplicateAsNew: string
  delete: string
  confirmDelete: string
  confirmDeleteAria: string
  insertHint: string
  cancelAndBack: string
  newTemplateHeading: string
  editTemplateHeading: string
  newTemplateIntro: string
  editingNamed(title: string): string
  editingTemplate: string
  fieldTitle: string
  required: string
  titlePlaceholder: string
  fieldShortDescription: string
  optional: string
  descriptionPlaceholder: string
  fieldCategory: string
  fieldTags: string
  tagsHelp: string
  tagsPlaceholder: string
  tagsCounter(count: number, max: number): string
  fieldPromptContent: string
  contentPlaceholder: string
  builtinEditNote: string
  saving: string
  createTemplate: string
  saveChanges: string
  cancelImport: string
  importHeading: string
  importIntro: string
  formatLine(format: string, version: number, exportedAt: string): string
  verified: string
  backupTemplates: string
  backupCustomTemplates: string
  backupCategories: string
  backupFavorites: string
  importModeAria: string
  mergeImport: string
  recommended: string
  mergeDescription: string
  replaceLibrary: string
  replaceDescription: string
  mergePreviewHeading: string
  replacePreviewHeading: string
  mergeCounts(added: number, present: number, limitSkipped: number): string
  mergeCategoryCounts(added: number, present: number, conflictSkipped: number): string
  replaceWarning: string
  replaceCounts(writeTemplates: number, writeCategories: number, currentTemplates: number, currentCategories: number): string
  newCategoriesLabel: string
  templatesToAddLabel(count: number): string
  templatesToWriteLabel(count: number): string
  limitSkippedLabel: string
  mappingNotes(collisions: number): string
  mappingLine(source: string, target: string, affected: string): string
  listSeparator: string
  importing: string
  confirmMerge(added: number): string
  confirmReplace(total: number): string
}

const zhCN: WebviewCopy = {
  genericError: '操作失败，请重试。',
  conflictReloadedNotice: '模板库已在其他窗口更新，已载入最新版本；请检查后重试。',
  saveFailed: '保存失败，请重试。',
  titleRequired: '请填写模板标题。',
  titleTooLong: (max) => `标题最多 ${max} 个字符。`,
  descriptionTooLong: (max) => `简短描述最多 ${max} 个字符。`,
  contentRequired: '请填写提示词正文。',
  contentTooLong: (max) => `正文最多 ${max} 个字符。`,
  tooManyTags: (max) => `最多添加 ${max} 个标签。`,
  tagTooLong: (max) => `每个标签最多 ${max} 个字符。`,
  templateDeleted: '这条模板已在其他窗口被删除；请取消后重新创建。',
  formConflict: '模板库已在其他窗口更新，已载入最新版本。请确认内容后再次保存。',
  created: (title) => `已创建模板「${title}」。`,
  saved: (title) => `已保存模板「${title}」。`,
  unfavorited: (title) => `已取消收藏「${title}」。`,
  favorited: (title) => `已收藏「${title}」。`,
  duplicateSuffix: '（副本）',
  duplicated: (title) => `已复制为「${title}」。`,
  deleted: (title) => `已删除模板「${title}」。`,
  inserted: (title) => `已插入「${title}」到当前编辑器。`,
  replaced: (title) => `已用「${title}」替换当前选区。`,
  insertFailed: '插入失败。',
  copiedToClipboard: (title) => `已复制「${title}」到剪贴板。`,
  copyFailed: '复制失败。',
  exported: (fileName, templates, categories) => `已导出备份 ${fileName}（${templates} 条模板、${categories} 个分类）。`,
  exportFailed: '导出失败。',
  backupFileFallback: '备份文件',
  backupReadFailed: '无法读取备份。',
  stalePreview: '预览已过时：模板库在预览后发生变化，请重新选择备份并预览。',
  importConflict: '模板库已在其他窗口更新，导入已取消，请重新预览。',
  restoredBackup: (templates, categories) => `已从备份恢复 ${templates} 条模板、${categories} 个分类。`,
  mergedBackup: (addedTemplates, addedCategories, kept) => `已合并导入：新增 ${addedTemplates} 条模板、${addedCategories} 个分类；保留 ${kept} 条已有模板。`,
  importFailed: '导入失败。',
  categoryRequired: '分类名称不能为空。',
  categoryTooLong: (max) => `分类名称最多 ${max} 个字符。`,
  categoryLimitReached: (max) => `分类数量已达上限（${max} 个）。`,
  categoryExists: '已存在同名分类。',
  categoryAdded: (name) => `已添加分类「${name}」。`,
  onlyEmptyCategory: '只能删除空分类；请先移动该分类下的模板。',
  categoryRemoved: (name) => `已删除空分类「${name}」。`,
  localOnlyNote: '本地 · 仅保存在此设备',
  exportTooltip: '导出 JSON 备份',
  importTooltip: '导入 JSON 备份',
  newButton: '新建',
  loadingLibrary: '正在读取本地模板库…',
  loadFailedTitle: '无法读取模板库',
  reload: '重新加载',
  loadFailedNote: '原文件不会被覆盖。可在扩展日志「Prompt Vault」中查看详情。',
  closeToast: '关闭提示',
  templateListAria: '模板列表',
  filterGroupAria: '分类筛选',
  previewTemplateAria: (title) => `预览模板：${title}`,
  searchPlaceholder: '搜索标题、标签或正文…',
  clearSearch: '清除搜索',
  allFilter: '全部',
  favoritesFilter: '收藏',
  uncategorized: '未分类',
  newCategory: '新建分类',
  newCategoryPlaceholder: '新分类名称（最多 20 字符）',
  add: '添加',
  cancel: '取消',
  deleteEmptyCategory: '删除空分类',
  nonEmptyCategoryTooltip: '该分类非空，只能删除空分类',
  deleteEmptyCategoryTooltip: '删除这个空分类',
  builtinBadge: '内置',
  charactersCount: (count) => `${count} 字符`,
  addFavoriteFor: (title) => `收藏：${title}`,
  removeFavoriteFor: (title) => `取消收藏：${title}`,
  favoriteTemplateAria: '收藏模板',
  unfavoriteTemplateAria: '取消收藏',
  emptySearchTitle: '没有找到匹配的模板',
  emptyFavoritesTitle: '还没有收藏',
  emptyCategoryTitle: '这个分类还没有模板',
  emptySearchBody: '换个关键词，或切换分类看看。',
  emptyFavoritesBody: '点击模板右侧的星标，把常用提示词放在这里。',
  emptyCategoryBody: '新建一条模板，或把模板加入这个分类。',
  createInThisCategory: '新建到此分类',
  createFirstTemplate: '新建第一条模板',
  templateCount: (count) => `${count} 条模板`,
  showingCount: (count) => `当前显示 ${count} 条`,
  detailEmptyTitle: '选择一条模板查看完整内容',
  detailEmptyBody: '在这里预览正文，然后一键插入到当前编辑器。',
  backToList: '返回列表',
  builtinTemplateBadge: '内置模板',
  customTemplateBadge: '自定义模板',
  fullPromptLabel: '完整提示词',
  insertIntoEditor: '插入到编辑器',
  copy: '复制',
  copyToClipboardTitle: '复制正文到剪贴板',
  edit: '编辑',
  duplicateAsNew: '复制为新模板',
  delete: '删除',
  confirmDelete: '确认删除',
  confirmDeleteAria: '确认删除模板',
  insertHint: '插入到当前光标或替换选区；保留原始格式，不自动保存或发送。',
  cancelAndBack: '取消并返回',
  newTemplateHeading: '新建模板',
  editTemplateHeading: '编辑模板',
  newTemplateIntro: '写一条可复用的提示词，之后在任意项目里一键插入。',
  editingNamed: (title) => `正在编辑「${title}」`,
  editingTemplate: '正在编辑模板',
  fieldTitle: '标题',
  required: '必填',
  titlePlaceholder: '例如：代码审查、需求拆解、周报润色',
  fieldShortDescription: '简短描述',
  optional: '选填',
  descriptionPlaceholder: '这条模板适合什么场景？显示在列表卡片上。',
  fieldCategory: '分类',
  fieldTags: '标签',
  tagsHelp: '选填，用逗号分隔',
  tagsPlaceholder: '例如：代码审查, 质量',
  tagsCounter: (count, max) => `${count} / ${max} 个标签`,
  fieldPromptContent: '提示词正文',
  contentPlaceholder: '写下完整的提示词内容，可以留空行分段…',
  builtinEditNote: '这是内置模板。修改会保存在本机，不会改扩展安装包或其他设备上的版本。',
  saving: '正在保存…',
  createTemplate: '创建模板',
  saveChanges: '保存修改',
  cancelImport: '取消导入',
  importHeading: '导入 JSON 备份',
  importIntro: '先校验、预览，只有点击确认后才会写入本机模板库。',
  formatLine: (format, version, exportedAt) => `格式 ${format} · v${version} · 导出于 ${exportedAt}`,
  verified: '校验通过',
  backupTemplates: '备份模板',
  backupCustomTemplates: '备份自定义模板',
  backupCategories: '备份分类',
  backupFavorites: '备份收藏',
  importModeAria: '导入方式',
  mergeImport: '合并导入',
  recommended: '推荐',
  mergeDescription: '保留当前模板和分类，只新增本地没有的 ID；不会覆盖本地已修改的模板。',
  replaceLibrary: '替换模板库',
  replaceDescription: '用备份内容整体覆盖当前库。适合迁移或恢复，操作前建议先导出备份。',
  mergePreviewHeading: '合并预览',
  replacePreviewHeading: '替换预览',
  mergeCounts: (added, present, limitSkipped) => `将新增 ${added} 条模板，已存在并保留 ${present} 条${limitSkipped > 0 ? `，达到上限跳过 ${limitSkipped} 条` : ''}。`,
  mergeCategoryCounts: (added, present, conflictSkipped) => `分类：新增 ${added} 个，已存在 ${present} 个${conflictSkipped > 0 ? `，因 ID 冲突或容量跳过 ${conflictSkipped} 个` : ''}。`,
  replaceWarning: '将用备份整体替换当前模板库，不可自动撤销。',
  replaceCounts: (writeTemplates, writeCategories, currentTemplates, currentCategories) => `将写入 ${writeTemplates} 条模板、${writeCategories} 个分类；当前库的 ${currentTemplates} 条模板、${currentCategories} 个分类将被覆盖。`,
  newCategoriesLabel: '将新增分类：',
  templatesToAddLabel: (count) => `将新增的模板（${count}）`,
  templatesToWriteLabel: (count) => `将写入的模板（${count}）`,
  limitSkippedLabel: '因达到 500 条上限而跳过：',
  mappingNotes: (collisions) => `分类映射提示${collisions > 0 ? `（${collisions} 个冲突已安全映射）` : ''}`,
  mappingLine: (source, target, affected) => `备份分类「${source}」→ 使用现有分类「${target}」${affected ? `；受影响新增模板：${affected}` : ''}`,
  listSeparator: '、',
  importing: '正在导入…',
  confirmMerge: (added) => `确认合并（新增 ${added} 条）`,
  confirmReplace: (total) => `确认替换为 ${total} 条`,
}

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

const en: WebviewCopy = {
  genericError: 'Something went wrong. Please try again.',
  conflictReloadedNotice: 'The library was updated in another window. The latest version has been loaded; review it and try again.',
  saveFailed: 'Could not save. Please try again.',
  titleRequired: 'Enter a template title.',
  titleTooLong: (max) => `Title can contain at most ${max} characters.`,
  descriptionTooLong: (max) => `Short description can contain at most ${max} characters.`,
  contentRequired: 'Enter the prompt text.',
  contentTooLong: (max) => `Prompt text can contain at most ${max} characters.`,
  tooManyTags: (max) => `You can add up to ${max} tags.`,
  tagTooLong: (max) => `Each tag can contain at most ${max} characters.`,
  templateDeleted: 'This template was deleted in another window. Cancel and create it again.',
  formConflict: 'The library was updated in another window. The latest version has been loaded; review the content and save again.',
  created: (title) => `Created template “${title}”.`,
  saved: (title) => `Saved template “${title}”.`,
  unfavorited: (title) => `Removed “${title}” from favorites.`,
  favorited: (title) => `Added “${title}” to favorites.`,
  duplicateSuffix: ' (copy)',
  duplicated: (title) => `Duplicated as “${title}”.`,
  deleted: (title) => `Deleted template “${title}”.`,
  inserted: (title) => `Inserted “${title}” into the active editor.`,
  replaced: (title) => `Replaced the selection with “${title}”.`,
  insertFailed: 'Could not insert the template.',
  copiedToClipboard: (title) => `Copied “${title}” to the clipboard.`,
  copyFailed: 'Could not copy the template.',
  exported: (fileName, templates, categories) => `Exported ${fileName} (${plural(templates, 'template')}, ${plural(categories, 'category', 'categories')}).`,
  exportFailed: 'Could not export the backup.',
  backupFileFallback: 'backup file',
  backupReadFailed: 'Could not read the backup.',
  stalePreview: 'This preview is stale: the library changed after the preview. Select the backup and preview it again.',
  importConflict: 'The library was updated in another window. The import was cancelled; preview it again.',
  restoredBackup: (templates, categories) => `Restored ${plural(templates, 'template')} and ${plural(categories, 'category', 'categories')} from the backup.`,
  mergedBackup: (addedTemplates, addedCategories, kept) => `Merged backup: added ${plural(addedTemplates, 'template')} and ${plural(addedCategories, 'category', 'categories')}; kept ${plural(kept, 'existing template')}.`,
  importFailed: 'Could not import the backup.',
  categoryRequired: 'Enter a category name.',
  categoryTooLong: (max) => `Category names can contain at most ${max} characters.`,
  categoryLimitReached: (max) => `The category limit (${max}) has been reached.`,
  categoryExists: 'A category with that name already exists.',
  categoryAdded: (name) => `Added category “${name}”.`,
  onlyEmptyCategory: 'Only empty categories can be deleted. Move the templates in this category first.',
  categoryRemoved: (name) => `Deleted empty category “${name}”.`,
  localOnlyNote: 'Local · Stored only on this device',
  exportTooltip: 'Export JSON backup',
  importTooltip: 'Import JSON backup',
  newButton: 'New',
  loadingLibrary: 'Loading your local template library…',
  loadFailedTitle: 'Could not load the library',
  reload: 'Reload',
  loadFailedNote: 'The original file will not be overwritten. See the “Prompt Vault” output log for details.',
  closeToast: 'Dismiss notification',
  templateListAria: 'Template list',
  filterGroupAria: 'Filter by category',
  previewTemplateAria: (title) => `Preview template: ${title}`,
  searchPlaceholder: 'Search title, tag, or prompt text…',
  clearSearch: 'Clear search',
  allFilter: 'All',
  favoritesFilter: 'Favorites',
  uncategorized: 'Uncategorized',
  newCategory: 'New category',
  newCategoryPlaceholder: 'New category name (max 20 characters)',
  add: 'Add',
  cancel: 'Cancel',
  deleteEmptyCategory: 'Delete empty category',
  nonEmptyCategoryTooltip: 'This category is not empty; only empty categories can be deleted',
  deleteEmptyCategoryTooltip: 'Delete this empty category',
  builtinBadge: 'Built-in',
  charactersCount: (count) => plural(count, 'character'),
  addFavoriteFor: (title) => `Add to favorites: ${title}`,
  removeFavoriteFor: (title) => `Remove from favorites: ${title}`,
  favoriteTemplateAria: 'Add template to favorites',
  unfavoriteTemplateAria: 'Remove template from favorites',
  emptySearchTitle: 'No matching templates',
  emptyFavoritesTitle: 'No favorites yet',
  emptyCategoryTitle: 'No templates in this category yet',
  emptySearchBody: 'Try another keyword or switch categories.',
  emptyFavoritesBody: 'Select the star on a template to keep it handy here.',
  emptyCategoryBody: 'Create a template or move one into this category.',
  createInThisCategory: 'New template in this category',
  createFirstTemplate: 'Create your first template',
  templateCount: (count) => `${count} ${count === 1 ? 'template' : 'templates'}`,
  showingCount: (count) => `Showing ${count}`,
  detailEmptyTitle: 'Select a template to read the full prompt',
  detailEmptyBody: 'Preview the prompt here, then insert it into the active editor in one click.',
  backToList: 'Back to list',
  builtinTemplateBadge: 'Built-in template',
  customTemplateBadge: 'Custom template',
  fullPromptLabel: 'Full prompt',
  insertIntoEditor: 'Insert into editor',
  copy: 'Copy',
  copyToClipboardTitle: 'Copy prompt text to clipboard',
  edit: 'Edit',
  duplicateAsNew: 'Duplicate as new',
  delete: 'Delete',
  confirmDelete: 'Confirm delete',
  confirmDeleteAria: 'Confirm template deletion',
  insertHint: 'Inserts at the caret or replaces the selection. Formatting is preserved; your file is not saved or sent automatically.',
  cancelAndBack: 'Cancel and go back',
  newTemplateHeading: 'New template',
  editTemplateHeading: 'Edit template',
  newTemplateIntro: 'Write a reusable prompt to insert in any project in one click.',
  editingNamed: (title) => `Editing “${title}”`,
  editingTemplate: 'Editing template',
  fieldTitle: 'Title',
  required: 'Required',
  titlePlaceholder: 'e.g. Code review, requirement breakdown, weekly report polish',
  fieldShortDescription: 'Short description',
  optional: 'Optional',
  descriptionPlaceholder: 'When is this template useful? Shown on the list card.',
  fieldCategory: 'Category',
  fieldTags: 'Tags',
  tagsHelp: 'Optional, comma-separated',
  tagsPlaceholder: 'e.g. code review, quality',
  tagsCounter: (count, max) => `${count} / ${max} tags`,
  fieldPromptContent: 'Prompt text',
  contentPlaceholder: 'Write the complete reusable prompt. Blank lines are welcome…',
  builtinEditNote: 'This is a built-in template. Your edits stay on this device and do not change the extension package or other devices.',
  saving: 'Saving…',
  createTemplate: 'Create template',
  saveChanges: 'Save changes',
  cancelImport: 'Cancel import',
  importHeading: 'Import JSON backup',
  importIntro: 'Validate and preview first. Nothing is written to your local library until you confirm.',
  formatLine: (format, version, exportedAt) => `Format ${format} · v${version} · Exported ${exportedAt}`,
  verified: 'Validated',
  backupTemplates: 'Backup templates',
  backupCustomTemplates: 'Custom templates in backup',
  backupCategories: 'Backup categories',
  backupFavorites: 'Backup favorites',
  importModeAria: 'Import mode',
  mergeImport: 'Merge import',
  recommended: 'Recommended',
  mergeDescription: 'Keep current templates and categories and add only IDs that are not present locally. Locally edited templates are never overwritten.',
  replaceLibrary: 'Replace library',
  replaceDescription: 'Overwrite the entire library with the backup. Useful for migration or recovery; export a backup first.',
  mergePreviewHeading: 'Merge preview',
  replacePreviewHeading: 'Replace preview',
  mergeCounts: (added, present, limitSkipped) => `Will add ${plural(added, 'template')} and keep ${plural(present, 'existing template')}${limitSkipped > 0 ? `; ${limitSkipped} skipped at the template limit` : ''}.`,
  mergeCategoryCounts: (added, present, conflictSkipped) => `Categories: add ${added}, keep ${present}${conflictSkipped > 0 ? `; ${conflictSkipped} skipped due to ID conflicts or capacity` : ''}.`,
  replaceWarning: 'This will replace the entire library with the backup. It cannot be undone automatically.',
  replaceCounts: (writeTemplates, writeCategories, currentTemplates, currentCategories) => `This will write ${plural(writeTemplates, 'template')} and ${plural(writeCategories, 'category', 'categories')}. The current ${plural(currentTemplates, 'template')} and ${plural(currentCategories, 'category', 'categories')} will be overwritten.`,
  newCategoriesLabel: 'New categories:',
  templatesToAddLabel: (count) => `Templates to add (${count})`,
  templatesToWriteLabel: (count) => `Templates to write (${count})`,
  limitSkippedLabel: 'Skipped because the template limit was reached:',
  mappingNotes: (collisions) => `Category mapping notes${collisions > 0 ? ` (${collisions} conflicts safely remapped)` : ''}`,
  mappingLine: (source, target, affected) => `Backup category “${source}” → use existing category “${target}”${affected ? `; affected new templates: ${affected}` : ''}`,
  listSeparator: ', ',
  importing: 'Importing…',
  confirmMerge: (added) => `Confirm merge (${added} new)`,
  confirmReplace: (total) => `Replace with ${plural(total, 'template')}`,
}

export function getWebviewLocale(): AppLocale {
  return localeFromLanguage(document.documentElement.lang)
}

export function getWebviewCopy(locale: AppLocale = getWebviewLocale()): WebviewCopy {
  return locale === 'zh-CN' ? zhCN : en
}

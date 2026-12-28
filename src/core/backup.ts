import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  GENERAL_CATEGORY_ID,
  LIBRARY_VERSION,
  MAX_CATEGORIES,
  MAX_TEMPLATES,
  type BackupDocument,
  type Category,
  type ImportMetadata,
  type ImportMode,
  type ImportReport,
  type Library,
  type LibrarySkeleton,
  type Template,
} from './types'
import { LibraryValidationError, normalizeLibrary } from './validation'
import type { AppLocale } from '../i18n'

const BACKUP_COPY = {
  'zh-CN': {
    notObject: '备份必须是一个 JSON 对象。',
    badFormat: '不是 Prompt Vault 备份：缺少正确的 format 标识。',
    badVersion: '备份的 formatVersion 必须是正整数。',
    unsupported: (version: string, supported: number) => `不支持的备份版本 ${version}；当前仅支持 formatVersion ${supported}。`,
    badExportedAt: '备份的 exportedAt 不是有效的严格 ISO 时间戳。',
    missingCategory: (label: string) => `模板「${label}」引用了备份中不存在的分类。`,
    invalidContent: (detail: string) => `备份内容无效：${detail}`,
    invalidMode: '导入模式必须是 merge 或 replace。',
  },
  en: {
    notObject: 'The backup must be a JSON object.',
    badFormat: 'This is not a Prompt Vault backup: the format identifier is missing or incorrect.',
    badVersion: 'The backup formatVersion must be a positive integer.',
    unsupported: (version: string, supported: number) => `Unsupported backup version ${version}. Only formatVersion ${supported} is supported.`,
    badExportedAt: 'The backup exportedAt value is not a valid strict ISO timestamp.',
    missingCategory: (label: string) => `Template “${label}” references a category that is not declared in the backup.`,
    invalidContent: (detail: string) => `Invalid backup contents: ${detail}`,
    invalidMode: 'Import mode must be merge or replace.',
  },
} as const

export class ImportValidationError extends Error {
  code: string
  status: number
  details?: unknown
  constructor(code: string, message: string, status = 422, details?: unknown) {
    super(message)
    this.name = 'ImportValidationError'
    this.code = code
    this.status = status
    this.details = details
  }
}

function clone<T>(value: T): T {
  return structuredClone(value)
}

export function createBackupDocument(library: LibrarySkeleton, now = new Date()): BackupDocument {
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    categories: clone(library.categories),
    templates: clone(library.templates),
  }
}

/** Validate a portable Prompt Vault backup. Format and version precede content checks. */
export function validateBackupDocument(input: unknown, locale: AppLocale = 'zh-CN'): { library: LibrarySkeleton; metadata: ImportMetadata } {
  const copy = BACKUP_COPY[locale]
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new ImportValidationError('import-invalid-format', copy.notObject)
  }
  const doc = input as Record<string, unknown>
  if (doc.format !== BACKUP_FORMAT) {
    throw new ImportValidationError('import-invalid-format', copy.badFormat)
  }
  const version = doc.formatVersion
  if (!Number.isInteger(version) || (version as number) < 1) {
    throw new ImportValidationError('import-invalid-version', copy.badVersion)
  }
  if (version !== BACKUP_FORMAT_VERSION) {
    throw new ImportValidationError(
      'import-unsupported-version',
      copy.unsupported(String(version), BACKUP_FORMAT_VERSION),
      422,
      { found: version, supported: BACKUP_FORMAT_VERSION },
    )
  }
  const exportedAt = doc.exportedAt
  if (
    typeof exportedAt !== 'string'
    || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(exportedAt)
    || Number.isNaN(Date.parse(exportedAt))
    || new Date(exportedAt).toISOString() !== exportedAt
  ) {
    throw new ImportValidationError('import-invalid-format', copy.badExportedAt)
  }
  if (Array.isArray(doc.categories) && Array.isArray(doc.templates)) {
    const declared = new Set(doc.categories
      .filter((category): category is Record<string, unknown> => typeof category === 'object' && category !== null)
      .map((category) => category.id)
      .filter((id): id is string => typeof id === 'string'))
    for (const value of doc.templates) {
      if (typeof value !== 'object' || value === null) continue
      const template = value as Record<string, unknown>
      if (typeof template.categoryId !== 'string') continue
      if (template.categoryId !== GENERAL_CATEGORY_ID && !declared.has(template.categoryId)) {
        const label = typeof template.title === 'string' ? template.title : String(template.id)
        throw new ImportValidationError('import-invalid-content', copy.missingCategory(label))
      }
    }
  }
  try {
    const library = normalizeLibrary({ categories: doc.categories, templates: doc.templates })
    return { library, metadata: { format: BACKUP_FORMAT, formatVersion: version as number, exportedAt } }
  } catch (error) {
    if (error instanceof LibraryValidationError) {
      throw new ImportValidationError('import-invalid-content', copy.invalidContent(error.message))
    }
    throw error
  }
}

/**
 * Add missing items without overwriting local templates or resurrecting deleted IDs.
 * Category name matches are mapped to the local category; capacity is reported.
 */
export function mergeImportedLibrary(current: LibrarySkeleton, imported: LibrarySkeleton): { library: Library; report: ImportReport } {
  const base = normalizeLibrary(current)
  const incoming = normalizeLibrary(imported)
  const categories = clone(base.categories)
  const templates = clone(base.templates)
  const categoriesById = new Map(categories.map((category) => [category.id, category]))
  const categoriesByName = new Map(categories.map((category) => [category.name.toLocaleLowerCase(), category]))
  const categoryMap = new Map<string, string>()
  const remapReasons = new Map<string, { reason: 'conflict' | 'matched-name' | 'capacity'; name: string; targetId: string }>()
  const addedCategoryNames: string[] = []
  let categoriesAlreadyPresent = 0
  let categoriesConflictSkipped = 0

  for (const category of incoming.categories) {
    const sameId = categoriesById.get(category.id)
    const foldedName = category.name.toLocaleLowerCase()
    if (sameId) {
      if (sameId.name.toLocaleLowerCase() === foldedName) {
        categoryMap.set(category.id, sameId.id)
        categoriesAlreadyPresent += 1
      } else {
        const sameName = categoriesByName.get(foldedName)
        const targetId = sameName?.id || GENERAL_CATEGORY_ID
        categoryMap.set(category.id, targetId)
        remapReasons.set(category.id, { reason: 'conflict', name: category.name, targetId })
        categoriesConflictSkipped += 1
      }
      continue
    }
    const sameName = categoriesByName.get(foldedName)
    if (sameName) {
      categoryMap.set(category.id, sameName.id)
      remapReasons.set(category.id, { reason: 'matched-name', name: category.name, targetId: sameName.id })
      categoriesAlreadyPresent += 1
      continue
    }
    if (categories.length >= MAX_CATEGORIES) {
      categoryMap.set(category.id, GENERAL_CATEGORY_ID)
      remapReasons.set(category.id, { reason: 'capacity', name: category.name, targetId: GENERAL_CATEGORY_ID })
      categoriesConflictSkipped += 1
      continue
    }
    const added: Category = { ...clone(category), builtin: category.builtin === true }
    categories.push(added)
    categoriesById.set(added.id, added)
    categoriesByName.set(added.name.toLocaleLowerCase(), added)
    categoryMap.set(category.id, added.id)
    addedCategoryNames.push(added.name)
  }

  const templateIds = new Set(templates.map((template) => template.id))
  const addedTemplateTitles: string[] = []
  const presentTemplateTitles: string[] = []
  const limitSkippedTemplateTitles: string[] = []
  const remappedTitles = new Map<string, string[]>()
  let firstAddedId: string | null = null
  for (const template of incoming.templates) {
    if (templateIds.has(template.id)) {
      presentTemplateTitles.push(template.title)
      continue
    }
    if (templates.length >= MAX_TEMPLATES) {
      limitSkippedTemplateTitles.push(template.title)
      continue
    }
    const sourceCategoryId = template.categoryId
    const added: Template = {
      ...clone(template),
      categoryId: categoryMap.get(sourceCategoryId) || GENERAL_CATEGORY_ID,
    }
    templates.push(added)
    templateIds.add(added.id)
    addedTemplateTitles.push(added.title)
    if (remapReasons.has(sourceCategoryId)) {
      const affected = remappedTitles.get(sourceCategoryId) || []
      affected.push(added.title)
      remappedTitles.set(sourceCategoryId, affected)
    }
    if (firstAddedId === null) firstAddedId = added.id
  }

  const categoryRemaps = Array.from(remapReasons.entries()).map(([sourceId, remap]) => {
    const target = categoriesById.get(remap.targetId) || categoriesById.get(GENERAL_CATEGORY_ID)!
    return {
      sourceId,
      name: remap.name,
      targetId: target.id,
      targetName: target.name,
      reason: remap.reason,
      templates: remappedTitles.get(sourceId) || [],
    }
  })

  return {
    library: { version: LIBRARY_VERSION, revision: base.revision, categories, templates },
    report: {
      mode: 'merge',
      templatesAdded: addedTemplateTitles.length,
      templatesAlreadyPresent: presentTemplateTitles.length,
      templatesLimitSkipped: limitSkippedTemplateTitles.length,
      categoriesAdded: addedCategoryNames.length,
      categoriesAlreadyPresent,
      categoriesConflictSkipped,
      addedTemplateTitles,
      presentTemplateTitles,
      limitSkippedTemplateTitles,
      addedCategoryNames,
      categoryRemaps,
      firstAddedId,
      totalTemplates: templates.length,
      totalCategories: categories.length,
    },
  }
}

export function applyImportedLibrary(current: LibrarySkeleton, imported: LibrarySkeleton, mode: ImportMode, locale: AppLocale = 'zh-CN'): { library: Library; report: ImportReport } {
  if (mode === 'merge') return mergeImportedLibrary(current, imported)
  if (mode !== 'replace') {
    throw new ImportValidationError('import-invalid-mode', BACKUP_COPY[locale].invalidMode, 400)
  }
  const incoming = normalizeLibrary(imported)
  const templates = clone(incoming.templates)
  const categories = clone(incoming.categories)
  return {
    library: { version: LIBRARY_VERSION, revision: 0, categories, templates },
    report: {
      mode: 'replace',
      templatesAdded: templates.length,
      templatesAlreadyPresent: 0,
      templatesLimitSkipped: 0,
      categoriesAdded: categories.length,
      categoriesAlreadyPresent: 0,
      categoriesConflictSkipped: 0,
      addedTemplateTitles: templates.map((template) => template.title),
      presentTemplateTitles: [],
      limitSkippedTemplateTitles: [],
      addedCategoryNames: categories.map((category) => category.name),
      categoryRemaps: [],
      firstAddedId: templates[0]?.id || null,
      totalTemplates: templates.length,
      totalCategories: categories.length,
    },
  }
}

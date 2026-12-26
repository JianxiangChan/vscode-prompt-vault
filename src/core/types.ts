export const LIBRARY_VERSION = 1
export const BACKUP_FORMAT = 'dsh-prompt-vault-backup'
export const BACKUP_FORMAT_VERSION = 1
export const GENERAL_CATEGORY_ID = 'general'
export const MAX_TITLE = 80
export const MAX_DESCRIPTION = 240
export const MAX_CATEGORY_NAME = 20
export const MAX_TAGS = 12
export const MAX_TAG_LENGTH = 30
export const MAX_CONTENT = 20000
export const MAX_CATEGORIES = 50
export const MAX_TEMPLATES = 500

export interface Category {
  id: string
  name: string
  builtin: boolean
}

export interface Template {
  id: string
  title: string
  description: string
  categoryId: string
  tags: string[]
  favorite: boolean
  builtin: boolean
  content: string
}

export interface Library {
  version: number
  revision: number
  categories: Category[]
  templates: Template[]
}

export interface LibrarySkeleton {
  categories: Category[]
  templates: Template[]
}

export interface BackupDocument extends LibrarySkeleton {
  format: typeof BACKUP_FORMAT
  formatVersion: number
  exportedAt: string
}

export interface ImportMetadata {
  format: string
  formatVersion: number
  exportedAt: string
}

export type ImportMode = 'merge' | 'replace'

export interface CategoryRemap {
  sourceId: string
  name: string
  targetId: string
  targetName: string
  reason: 'conflict' | 'matched-name' | 'capacity'
  templates: string[]
}

export interface ImportReport {
  mode: ImportMode
  templatesAdded: number
  templatesAlreadyPresent: number
  templatesLimitSkipped: number
  categoriesAdded: number
  categoriesAlreadyPresent: number
  categoriesConflictSkipped: number
  addedTemplateTitles: string[]
  presentTemplateTitles: string[]
  limitSkippedTemplateTitles: string[]
  addedCategoryNames: string[]
  categoryRemaps: CategoryRemap[]
  firstAddedId: string | null
  totalTemplates: number
  totalCategories: number
}

export interface ImportPreviewSummary {
  format: string
  formatVersion: number
  exportedAt: string
  baseRevision: number
  current: { templates: number; categories: number }
  source: {
    templates: number
    categories: number
    customTemplates: number
    favoriteTemplates: number
  }
  merge: ImportReport
  replace: ImportReport
}

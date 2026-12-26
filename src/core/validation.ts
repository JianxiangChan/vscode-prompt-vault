import {
  GENERAL_CATEGORY_ID,
  LIBRARY_VERSION,
  MAX_CATEGORIES,
  MAX_CATEGORY_NAME,
  MAX_CONTENT,
  MAX_DESCRIPTION,
  MAX_TAG_LENGTH,
  MAX_TAGS,
  MAX_TEMPLATES,
  MAX_TITLE,
  type Category,
  type Library,
  type LibrarySkeleton,
  type Template,
} from './types'
import { builtinCategoryIds, builtinTemplateIds, createDefaultLibrary } from './seed'

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/

export class LibraryValidationError extends Error {
  code = 'invalid-library'
  constructor(message: string) {
    super(message)
    this.name = 'LibraryValidationError'
  }
}

function invalid(message: string): never {
  throw new LibraryValidationError(message)
}

function charLength(value: string): number {
  return Array.from(value).length
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) invalid(`${label} must be an object`)
  return value as Record<string, unknown>
}

function asString(
  value: unknown,
  label: string,
  options: { max?: number; trim?: boolean; allowEmpty?: boolean } = {},
): string {
  const { max, trim = true, allowEmpty = false } = options
  if (typeof value !== 'string') invalid(`${label} must be a string`)
  const text = trim ? value.trim() : value
  if (!allowEmpty && text.trim() === '') invalid(`${label} must not be empty`)
  if (max !== undefined && charLength(text) > max) invalid(`${label} exceeds ${max} characters`)
  return text
}

/** Validate, normalize and detach a library supplied by the webview or disk. */
export function normalizeLibrary(input: unknown): Library {
  const raw = asRecord(input, 'library')
  if (!Array.isArray(raw.categories) || !Array.isArray(raw.templates)) {
    invalid('library.categories and library.templates must be arrays')
  }
  if (raw.categories.length > MAX_CATEGORIES) invalid(`at most ${MAX_CATEGORIES} categories are allowed`)
  if (raw.templates.length > MAX_TEMPLATES) invalid(`at most ${MAX_TEMPLATES} templates are allowed`)

  const defaults = createDefaultLibrary()
  const builtinCategorySet = builtinCategoryIds()
  const builtinTemplateSet = builtinTemplateIds()
  const categories: Category[] = []
  const categoryIds = new Set<string>()
  const categoryNames = new Set<string>()

  for (const entry of raw.categories) {
    const item = asRecord(entry, 'category')
    const id = asString(item.id, 'category.id', { max: 80, trim: false })
    if (!ID_RE.test(id)) invalid(`category id "${id}" has an unsupported format`)
    if (categoryIds.has(id)) invalid(`duplicate category id "${id}"`)
    let name = asString(item.name, 'category.name', { max: MAX_CATEGORY_NAME })
    if (builtinCategorySet.has(id)) {
      name = defaults.categories.find((category) => category.id === id)!.name
    }
    const folded = name.toLocaleLowerCase()
    if (categoryNames.has(folded)) invalid(`duplicate category name "${name}"`)
    categoryIds.add(id)
    categoryNames.add(folded)
    categories.push({ id, name, builtin: builtinCategorySet.has(id) })
  }

  if (!categoryIds.has(GENERAL_CATEGORY_ID)) {
    const fallback = defaults.categories.find((category) => category.id === GENERAL_CATEGORY_ID)!
    categoryIds.add(fallback.id)
    categories.push({ ...fallback })
    if (categories.length > MAX_CATEGORIES) {
      invalid(`at most ${MAX_CATEGORIES} categories are allowed including the required "${GENERAL_CATEGORY_ID}" fallback`)
    }
  }

  const templates: Template[] = []
  const templateIds = new Set<string>()
  for (const entry of raw.templates) {
    const item = asRecord(entry, 'template')
    const id = asString(item.id, 'template.id', { max: 80, trim: false })
    if (!ID_RE.test(id)) invalid(`template id "${id}" has an unsupported format`)
    if (templateIds.has(id)) invalid(`duplicate template id "${id}"`)
    templateIds.add(id)

    const title = asString(item.title, 'template.title', { max: MAX_TITLE })
    const description = item.description === undefined
      ? ''
      : asString(item.description, 'template.description', { max: MAX_DESCRIPTION, allowEmpty: true })
    const content = asString(item.content, 'template.content', {
      max: MAX_CONTENT,
      trim: false,
      allowEmpty: false,
    }).replace(/\r\n?/gu, '\n')

    if (item.categoryId !== undefined && typeof item.categoryId !== 'string') {
      invalid('template.categoryId must be a string')
    }
    const categoryId = typeof item.categoryId === 'string' && categoryIds.has(item.categoryId)
      ? item.categoryId
      : GENERAL_CATEGORY_ID

    const rawTags = item.tags === undefined ? [] : item.tags
    if (!Array.isArray(rawTags)) invalid('template.tags must be an array')
    if (rawTags.length > MAX_TAGS) invalid(`template "${title}" has too many tags`)
    const tags: string[] = []
    const tagKeys = new Set<string>()
    for (const rawTag of rawTags) {
      const tag = asString(rawTag, 'template tag', { max: MAX_TAG_LENGTH })
      const key = tag.toLocaleLowerCase()
      if (tagKeys.has(key)) continue
      tagKeys.add(key)
      tags.push(tag)
    }
    if (tags.length > MAX_TAGS) invalid(`template "${title}" has too many tags`)
    if (item.favorite !== undefined && typeof item.favorite !== 'boolean') invalid('template.favorite must be a boolean')
    if (item.builtin !== undefined && typeof item.builtin !== 'boolean') invalid('template.builtin must be a boolean')

    templates.push({
      id,
      title,
      description,
      categoryId,
      tags,
      favorite: item.favorite === true,
      builtin: builtinTemplateSet.has(id),
      content,
    })
  }

  return { version: LIBRARY_VERSION, revision: 0, categories, templates }
}

export type AppLocale = 'zh-CN' | 'en'

/** Simplified Chinese locales are supported; all other display languages fall back to English. */
export function localeFromLanguage(language: string | undefined): AppLocale {
  return /^zh[-_](?:cn|hans|sg)(?:[-_]|$)/iu.test(language || '') ? 'zh-CN' : 'en'
}

const BUILTIN_CATEGORY_NAMES_EN: Readonly<Record<string, string>> = {
  dev: 'Development',
  writing: 'Writing',
  analysis: 'Analysis',
  learning: 'Learning',
  productivity: 'Productivity',
  creative: 'Creative',
  general: 'General',
  poteto: 'Poteto Prompts',
}

/**
 * Built-in categories keep stable stored names for backup compatibility.
 * English UI localizes only their display labels; user-created names never change.
 */
export function localizeCategoryName(
  category: { id: string; name: string; builtin: boolean },
  locale: AppLocale,
): string {
  if (locale === 'en' && category.builtin) return BUILTIN_CATEGORY_NAMES_EN[category.id] || category.name
  return category.name
}

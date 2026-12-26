import seedData from './seed-data.json'
import { LIBRARY_VERSION, type LibrarySkeleton } from './types'

const seed = seedData as LibrarySkeleton

/** Return an independent copy so editing one library cannot mutate the seed. */
export function createDefaultLibrary(): LibrarySkeleton & { version: number; revision: number } {
  return {
    version: LIBRARY_VERSION,
    revision: 0,
    categories: structuredClone(seed.categories),
    templates: structuredClone(seed.templates),
  }
}

export function builtinCategoryIds(): Set<string> {
  return new Set(seed.categories.map((category) => category.id))
}

export function builtinTemplateIds(): Set<string> {
  return new Set(seed.templates.map((template) => template.id))
}

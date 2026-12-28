import { randomUUID } from 'node:crypto'
import { mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createDefaultLibrary } from './core/seed'
import { normalizeLibrary } from './core/validation'
import { LIBRARY_VERSION, type Library, type LibrarySkeleton } from './core/types'
import type { AppLocale } from './i18n'

const LOCK_WAIT_MS = 10_000
const STALE_LOCK_MS = 30_000
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const STORE_COPY = {
  'zh-CN': {
    conflict: '模板库已在其他窗口更新。',
    busy: '模板库正在写入，请稍后重试。',
    invalidJson: '模板库不是有效的 JSON；原文件未被改动。',
    invalidTopLevel: '模板库文件顶层必须是 JSON 对象；原文件未被改动。',
    invalidRevision: 'expectedRevision 必须是非负整数。',
  },
  en: {
    conflict: 'The template library was updated in another window.',
    busy: 'The template library is being saved. Please try again shortly.',
    invalidJson: 'The template library is not valid JSON. The original file was left untouched.',
    invalidTopLevel: 'The template library file must contain a JSON object. The original file was left untouched.',
    invalidRevision: 'expectedRevision must be a non-negative integer.',
  },
} as const

export class LibraryConflictError extends Error {
  code = 'conflict'
  current: Library
  constructor(current: Library, locale: AppLocale = 'zh-CN') {
    super(STORE_COPY[locale].conflict)
    this.name = 'LibraryConflictError'
    this.current = current
  }
}

export class LibraryBusyError extends Error {
  code = 'library-busy'
  retryable = true
  constructor(locale: AppLocale = 'zh-CN') {
    super(STORE_COPY[locale].busy)
    this.name = 'LibraryBusyError'
  }
}

function sameContent(left: LibrarySkeleton, right: LibrarySkeleton): boolean {
  return JSON.stringify({ categories: left.categories, templates: left.templates })
    === JSON.stringify({ categories: right.categories, templates: right.templates })
}

async function readLibraryFile(file: string, locale: AppLocale): Promise<Library> {
  let text: string
  try {
    text = await readFile(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return createDefaultLibrary()
    throw error
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error(STORE_COPY[locale].invalidJson)
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(STORE_COPY[locale].invalidTopLevel)
  }
  const normalized = normalizeLibrary(parsed)
  const rawRevision = (parsed as Record<string, unknown>).revision
  const revision = Number.isSafeInteger(rawRevision) && (rawRevision as number) >= 0 ? rawRevision as number : 0
  return { ...normalized, version: LIBRARY_VERSION, revision }
}

interface LockOwner {
  token: string
  pid: number
  createdAt: number
}

/**
 * Small local library with atomic replacement, optimistic revisions and a
 * cross-window directory lock. One lock protects a very short disk write only.
 */
export class LibraryStore {
  readonly file: string
  readonly lockDir: string
  private tail: Promise<void> = Promise.resolve()
  private readonly lockWaitMs: number
  private readonly staleLockMs: number
  private readonly locale: AppLocale

  constructor(file: string, options: { lockWaitMs?: number; staleLockMs?: number; locale?: AppLocale } = {}) {
    this.file = file
    this.lockDir = `${file}.lock`
    this.lockWaitMs = options.lockWaitMs ?? LOCK_WAIT_MS
    this.staleLockMs = options.staleLockMs ?? STALE_LOCK_MS
    this.locale = options.locale ?? 'zh-CN'
  }

  private async readOwner(): Promise<LockOwner | undefined> {
    try {
      const value = JSON.parse(await readFile(join(this.lockDir, 'owner.json'), 'utf8')) as Partial<LockOwner>
      if (typeof value.token === 'string' && typeof value.pid === 'number' && typeof value.createdAt === 'number') {
        return value as LockOwner
      }
    } catch {
      // The directory may have been created a moment ago; age decides staleness.
    }
    return undefined
  }

  private async acquire(): Promise<LockOwner> {
    const deadline = Date.now() + this.lockWaitMs
    let wait = 10
    await mkdir(dirname(this.file), { recursive: true })
    for (;;) {
      const owner: LockOwner = { token: randomUUID(), pid: process.pid, createdAt: Date.now() }
      try {
        await mkdir(this.lockDir)
        await writeFile(join(this.lockDir, 'owner.json'), JSON.stringify(owner), { encoding: 'utf8', flag: 'wx' })
        return owner
      } catch (error) {
        if ((error as NodeJS.ErrnoException)?.code !== 'EEXIST') {
          await rm(this.lockDir, { recursive: true, force: true }).catch(() => {})
          throw error
        }
      }
      try {
        const info = await stat(this.lockDir)
        const existing = await this.readOwner()
        const age = Date.now() - (existing?.createdAt ?? info.mtimeMs)
        // Only a lock that has outlived a generously sized short write is stale.
        if (age > this.staleLockMs) {
          await rm(this.lockDir, { recursive: true, force: true })
          continue
        }
      } catch (error) {
        if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') continue
      }
      if (Date.now() >= deadline) throw new LibraryBusyError(this.locale)
      await sleep(wait)
      wait = Math.min(Math.ceil(wait * 1.6), 80)
    }
  }

  private async release(owner: LockOwner): Promise<void> {
    try {
      const current = await this.readOwner()
      if (current?.token === owner.token) await rm(this.lockDir, { recursive: true, force: true })
    } catch {
      // Never delete a lock we cannot prove is ours.
    }
  }

  private async persist(next: Library): Promise<void> {
    const directory = dirname(this.file)
    const temporary = join(directory, `.${process.pid}.${randomUUID()}.tmp`)
    let handle
    try {
      handle = await open(temporary, 'wx', 0o600)
      await handle.writeFile(`${JSON.stringify(next, null, 2)}\n`, 'utf8')
      await handle.sync()
      await handle.close()
      handle = undefined
      await rename(temporary, this.file)
    } catch (error) {
      if (handle !== undefined) await handle.close().catch(() => {})
      await rm(temporary, { force: true }).catch(() => {})
      throw error
    }
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.tail.then(task, task)
    this.tail = run.then(() => undefined, () => undefined)
    return run
  }

  /** Read the current on-disk snapshot, creating the in-memory seed on first use. */
  async read(): Promise<Library> {
    return structuredClone(await readLibraryFile(this.file, this.locale))
  }

  async save(expectedRevision: number, library: unknown): Promise<Library> {
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      throw new Error(STORE_COPY[this.locale].invalidRevision)
    }
    const normalized = normalizeLibrary(library)
    return this.enqueue(async () => {
      const owner = await this.acquire()
      try {
        const current = await readLibraryFile(this.file, this.locale)
        if (current.revision !== expectedRevision) {
          if (sameContent(current, normalized)) return structuredClone(current)
          throw new LibraryConflictError(structuredClone(current), this.locale)
        }
        const next: Library = {
          ...normalized,
          version: LIBRARY_VERSION,
          revision: current.revision + 1,
        }
        await this.persist(next)
        return structuredClone(next)
      } finally {
        await this.release(owner)
      }
    })
  }
}

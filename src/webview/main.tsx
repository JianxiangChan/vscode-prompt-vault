import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import {
  GENERAL_CATEGORY_ID,
  MAX_CATEGORY_NAME,
  MAX_CONTENT,
  MAX_DESCRIPTION,
  MAX_TAG_LENGTH,
  MAX_TAGS,
  MAX_TITLE,
  type ImportMode,
  type ImportPreviewSummary,
  type Library,
  type Template,
} from '../core/types'
import type {
  ConfirmImportResponse,
  ExportResponse,
  HostResponse,
  InsertResponse,
  PickImportResponse,
  SaveResponse,
  StateResponse,
} from '../protocol'
import { localizeCategoryName } from '../i18n'
import { getWebviewCopy, getWebviewLocale } from './copy'

const ALL = '__all__'
const FAVORITES = '__favorites__'
const locale = getWebviewLocale()
const m = getWebviewCopy(locale)

interface VsCodeApi {
  postMessage(message: unknown): void
  getState(): unknown
  setState(state: unknown): void
}

declare function acquireVsCodeApi(): VsCodeApi

const api = acquireVsCodeApi()
let nextRequestId = 1
const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>()

window.addEventListener('message', (event: MessageEvent<HostResponse>) => {
  const message = event.data
  if (!message || typeof message.id !== 'number') return
  const waiter = pending.get(message.id)
  if (!waiter) return
  pending.delete(message.id)
  if (message.ok) waiter.resolve(message.data)
  else waiter.reject(Object.assign(new Error(message.error.message), { code: message.error.code }))
})

function request<T>(type: string, payload?: unknown): Promise<T> {
  const id = nextRequestId++
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (value: unknown) => void, reject })
    api.postMessage({ id, type, ...(payload === undefined ? {} : { payload }) })
  })
}

function charLength(value: string): number {
  return Array.from(value).length
}

function parseTags(text: string): string[] {
  const result: string[] = []
  const seen = new Set<string>()
  for (const raw of text.split(/[,，、\n]/u)) {
    const tag = raw.trim()
    if (!tag) continue
    const key = tag.toLocaleLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(tag)
  }
  return result
}

function makeId(prefix: string): string {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function clean(message: unknown, fallback = m.genericError): string {
  return message instanceof Error && message.message ? message.message : fallback
}

type IconName =
  | 'book' | 'search' | 'star' | 'plus' | 'upload' | 'download' | 'back'
  | 'copy' | 'edit' | 'trash' | 'close' | 'check' | 'folder' | 'chevron'
  | 'page' | 'warning' | 'sparkle'

function Icon({ name, size = 16, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  let content: ReactNode
  switch (name) {
    case 'book':
      content = <><path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v15H7a2.5 2.5 0 0 0-2.5 2.5v-15Z"/><path d="M4.5 20.5A2.5 2.5 0 0 1 7 18h12.5v3H7a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M8.5 7.5h6M8.5 11h4"/></>
      break
    case 'search':
      content = <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.2 4.2"/></>
      break
    case 'star':
      content = <path d="m12 3 2.75 5.57 6.15.9-4.45 4.33 1.05 6.12L12 17.03l-5.5 2.89 1.05-6.12L3.1 9.47l6.15-.9L12 3Z" {...(filled ? { fill: 'currentColor' } : {})}/>
      break
    case 'plus':
      content = <><path d="M12 5v14M5 12h14"/></>
      break
    case 'upload':
      content = <><path d="M12 16V3m0 0L7.5 7.5M12 3l4.5 4.5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></>
      break
    case 'download':
      content = <><path d="M12 3v13m0 0 4.5-4.5M12 16l-4.5-4.5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></>
      break
    case 'back':
      content = <path d="m14.5 5-7 7 7 7"/>
      break
    case 'copy':
      content = <><rect x="8" y="8" width="11" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/></>
      break
    case 'edit':
      content = <><path d="M4 20h4l11-11-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></>
      break
    case 'trash':
      content = <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></>
      break
    case 'close':
      content = <><path d="m6 6 12 12M18 6 6 18"/></>
      break
    case 'check':
      content = <path d="m5 12.5 4.5 4.5L19 7.5"/>
      break
    case 'folder':
      content = <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>
      break
    case 'chevron':
      content = <path d="m9 5 7 7-7 7"/>
      break
    case 'page':
      content = <><path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v4h4M9 11h6M9 15h6"/></>
      break
    case 'warning':
      content = <><path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5M12 17.3v.2"/></>
      break
    case 'sparkle':
      content = <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z"/></>
      break
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{content}</svg>
}

interface FormState {
  title: string
  description: string
  categoryId: string
  tags: string
  content: string
}

type Mode =
  | { kind: 'browse' }
  | { kind: 'create'; draftId: string }
  | { kind: 'edit'; templateId: string }
  | { kind: 'import' }

interface ToastState {
  kind: 'success' | 'error' | 'info'
  text: string
}

interface ImportUi {
  fileName: string
  token: string
  summary: ImportPreviewSummary
}

function App() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState(ALL)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>({ kind: 'browse' })
  const [form, setForm] = useState<FormState | null>(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [exporting, setExporting] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [addingCategory, setAddingCategory] = useState(false)
  const [categoryDraft, setCategoryDraft] = useState('')
  const [categoryError, setCategoryError] = useState('')
  const [importUi, setImportUi] = useState<ImportUi | null>(null)
  const [importMode, setImportMode] = useState<ImportMode>('merge')
  const [importError, setImportError] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void request<StateResponse>('getState').then((state) => {
      setLibrary(state.library)
    }).catch((error) => setLoadError(clean(error)))
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), toast.kind === 'error' ? 6000 : 3500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const categoryMap = useMemo(() => new Map((library?.categories || []).map((category) => [category.id, category])), [library])
  const normalizedQuery = query.trim().toLocaleLowerCase()
  const searchMatched = useMemo(() => {
    const templates = library?.templates || []
    if (!normalizedQuery) return templates
    return templates.filter((template) => [template.title, template.description, template.content, ...template.tags]
      .join('\n').toLocaleLowerCase().includes(normalizedQuery))
  }, [library, normalizedQuery])

  const counts = useMemo(() => {
    const result: Record<string, number> = { [ALL]: searchMatched.length, [FAVORITES]: 0 }
    for (const category of library?.categories || []) result[category.id] = 0
    for (const template of searchMatched) {
      if (template.favorite) result[FAVORITES] += 1
      if (result[template.categoryId] !== undefined) result[template.categoryId] += 1
    }
    return result
  }, [library, searchMatched])

  const visible = useMemo(() => {
    if (activeFilter === ALL) return searchMatched
    if (activeFilter === FAVORITES) return searchMatched.filter((template) => template.favorite)
    return searchMatched.filter((template) => template.categoryId === activeFilter)
  }, [activeFilter, searchMatched])

  const selected = library && selectedId ? library.templates.find((template) => template.id === selectedId) || null : null

  useEffect(() => {
    if (selectedId && !visible.some((template) => template.id === selectedId) && mode.kind === 'browse') {
      setSelectedId(null)
      setConfirmDelete(false)
    }
  }, [visible, selectedId, mode.kind])

  function notify(kind: ToastState['kind'], text: string) {
    setToast({ kind, text })
  }

  async function saveLibrary(draft: Library): Promise<{ status: 'saved' | 'conflict'; library: Library } | null> {
    if (!library || busyRef.current) return null
    busyRef.current = true
    setBusy(true)
    try {
      const result = await request<SaveResponse>('saveLibrary', {
        expectedRevision: library.revision,
        library: { categories: draft.categories, templates: draft.templates },
      })
      setLibrary(result.library)
      if (result.status === 'conflict') {
        notify('error', m.conflictReloadedNotice)
      }
      return result
    } catch (error) {
      notify('error', clean(error, m.saveFailed))
      return null
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  function beginCreate() {
    if (busyRef.current) return
    const target = activeFilter !== ALL && activeFilter !== FAVORITES && categoryMap.has(activeFilter)
      ? activeFilter
      : GENERAL_CATEGORY_ID
    setForm({ title: '', description: '', categoryId: target, tags: '', content: '' })
    setFormError('')
    setMode({ kind: 'create', draftId: makeId('tpl') })
    setConfirmDelete(false)
    window.requestAnimationFrame(() => titleRef.current?.focus())
  }

  function beginEdit(template: Template) {
    if (busyRef.current) return
    setForm({
      title: template.title,
      description: template.description,
      categoryId: library?.categories.some((category) => category.id === template.categoryId) ? template.categoryId : GENERAL_CATEGORY_ID,
      tags: template.tags.join(', '),
      content: template.content,
    })
    setFormError('')
    setConfirmDelete(false)
    setMode({ kind: 'edit', templateId: template.id })
    window.requestAnimationFrame(() => titleRef.current?.focus())
  }

  function cancelForm() {
    if (busyRef.current) return
    setMode({ kind: 'browse' })
    setForm(null)
    setFormError('')
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!form || !library || busyRef.current) return
    const title = form.title.trim()
    const description = form.description.trim()
    const tags = parseTags(form.tags)
    if (!title) return setFormError(m.titleRequired)
    if (charLength(title) > MAX_TITLE) return setFormError(m.titleTooLong(MAX_TITLE))
    if (charLength(description) > MAX_DESCRIPTION) return setFormError(m.descriptionTooLong(MAX_DESCRIPTION))
    if (!form.content.trim()) return setFormError(m.contentRequired)
    if (charLength(form.content) > MAX_CONTENT) return setFormError(m.contentTooLong(MAX_CONTENT))
    if (tags.length > MAX_TAGS) return setFormError(m.tooManyTags(MAX_TAGS))
    if (tags.some((tag) => charLength(tag) > MAX_TAG_LENGTH)) return setFormError(m.tagTooLong(MAX_TAG_LENGTH))
    const categoryId = categoryMap.has(form.categoryId) ? form.categoryId : GENERAL_CATEGORY_ID
    const fields = { title, description, categoryId, tags, content: form.content }
    let draft: Library
    let savedId: string
    if (mode.kind === 'create') {
      savedId = mode.draftId
      draft = { ...library, templates: [...library.templates, { ...fields, id: savedId, favorite: false, builtin: false }] }
    } else if (mode.kind === 'edit') {
      savedId = mode.templateId
      if (!library.templates.some((template) => template.id === savedId)) {
        return setFormError(m.templateDeleted)
      }
      draft = {
        ...library,
        templates: library.templates.map((template) => template.id === savedId ? { ...template, ...fields } : template),
      }
    } else return
    const result = await saveLibrary(draft)
    if (!result) return
    if (result.status === 'conflict') {
      return setFormError(m.formConflict)
    }
    setLibrary(result.library)
    setMode({ kind: 'browse' })
    setForm(null)
    setFormError('')
    setQuery('')
    setActiveFilter(ALL)
    setSelectedId(savedId)
    notify('success', mode.kind === 'create' ? m.created(title) : m.saved(title))
  }

  async function toggleFavorite(template: Template) {
    if (!library || busyRef.current) return
    const draft = {
      ...library,
      templates: library.templates.map((item) => item.id === template.id ? { ...item, favorite: !item.favorite } : item),
    }
    const result = await saveLibrary(draft)
    if (result?.status === 'saved') {
      notify('success', template.favorite ? m.unfavorited(template.title) : m.favorited(template.title))
    }
  }

  async function duplicateTemplate(template: Template) {
    if (!library || busyRef.current) return
    const suffix = m.duplicateSuffix
    const chars = Array.from(template.title)
    const title = (chars.length + charLength(suffix) > MAX_TITLE
      ? chars.slice(0, Math.max(1, MAX_TITLE - charLength(suffix))).join('') + suffix
      : template.title + suffix)
    const id = makeId('tpl')
    const copy: Template = { ...template, id, title, favorite: false, builtin: false, tags: [...template.tags] }
    const index = library.templates.findIndex((item) => item.id === template.id)
    const templates = library.templates.slice()
    templates.splice(index + 1, 0, copy)
    const result = await saveLibrary({ ...library, templates })
    if (result?.status === 'saved') {
      setQuery('')
      setActiveFilter((previous) => previous === ALL || previous === copy.categoryId ? previous : ALL)
      setSelectedId(id)
      setConfirmDelete(false)
      notify('success', m.duplicated(title))
    }
  }

  async function deleteTemplate(template: Template) {
    if (!library || busyRef.current) return
    const draft = { ...library, templates: library.templates.filter((item) => item.id !== template.id) }
    const result = await saveLibrary(draft)
    if (result?.status === 'saved') {
      setSelectedId(null)
      setConfirmDelete(false)
      notify('success', m.deleted(template.title))
    }
  }

  async function insertTemplate(template: Template) {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      const result = await request<InsertResponse>('insertTemplate', { templateId: template.id })
      notify('success', result.mode === 'replaced' ? m.replaced(result.title) : m.inserted(result.title))
    } catch (error) {
      notify('error', clean(error, m.insertFailed))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function copyTemplate(template: Template) {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      await request<{ title: string }>('copyTemplate', { templateId: template.id })
      notify('success', m.copiedToClipboard(template.title))
    } catch (error) {
      notify('error', clean(error, m.copyFailed))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function exportBackup() {
    if (busyRef.current || exporting) return
    setExporting(true)
    try {
      const result = await request<ExportResponse>('exportBackup')
      if (!result.canceled) notify('success', m.exported(result.fileName || '', result.templates || 0, result.categories || 0))
    } catch (error) {
      notify('error', clean(error, m.exportFailed))
    } finally {
      setExporting(false)
    }
  }

  async function pickImport() {
    if (busyRef.current || exporting) return
    busyRef.current = true
    setBusy(true)
    try {
      const result = await request<PickImportResponse>('pickImport')
      if (result.canceled || !result.token || !result.summary) return
      setImportUi({ fileName: result.fileName || m.backupFileFallback, token: result.token, summary: result.summary })
      setImportMode('merge')
      setImportError('')
      setMode({ kind: 'import' })
      setConfirmDelete(false)
    } catch (error) {
      notify('error', clean(error, m.backupReadFailed))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function confirmImport() {
    if (!library || !importUi || busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setImportError('')
    try {
      const result = await request<ConfirmImportResponse>('confirmImport', { token: importUi.token, mode: importMode })
      setLibrary(result.library)
      if (result.status !== 'imported' || !result.report) {
        notify('error', result.status === 'stale'
          ? m.stalePreview
          : m.importConflict)
        setMode({ kind: 'browse' })
        setImportUi(null)
        return
      }
      const report = result.report
      setMode({ kind: 'browse' })
      setImportUi(null)
      setQuery('')
      setActiveFilter(ALL)
      setSelectedId(report.firstAddedId)
      notify('success', importMode === 'replace'
        ? m.restoredBackup(report.templatesAdded, report.categoriesAdded)
        : m.mergedBackup(report.templatesAdded, report.categoriesAdded, report.templatesAlreadyPresent))
    } catch (error) {
      setImportError(clean(error, m.importFailed))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault()
    if (!library || busyRef.current) return
    const name = categoryDraft.trim()
    if (!name) return setCategoryError(m.categoryRequired)
    if (charLength(name) > MAX_CATEGORY_NAME) return setCategoryError(m.categoryTooLong(MAX_CATEGORY_NAME))
    if (library.categories.length >= 50) return setCategoryError(m.categoryLimitReached(50))
    const folded = name.toLocaleLowerCase()
    if (library.categories.some((category) => category.name.toLocaleLowerCase() === folded)) {
      return setCategoryError(m.categoryExists)
    }
    const id = makeId('custom')
    const result = await saveLibrary({ ...library, categories: [...library.categories, { id, name, builtin: false }] })
    if (result?.status === 'saved') {
      setAddingCategory(false)
      setCategoryDraft('')
      setCategoryError('')
      setActiveFilter(id)
      setSelectedId(null)
      notify('success', m.categoryAdded(name))
    }
  }

  async function removeCategory() {
    if (!library || busyRef.current || activeFilter === ALL || activeFilter === FAVORITES) return
    const category = categoryMap.get(activeFilter)
    if (!category || category.builtin) return
    const count = library.templates.filter((template) => template.categoryId === category.id).length
    if (count > 0) return notify('error', m.onlyEmptyCategory)
    const result = await saveLibrary({ ...library, categories: library.categories.filter((item) => item.id !== category.id) })
    if (result?.status === 'saved') {
      setActiveFilter(ALL)
      setSelectedId(null)
      notify('success', m.categoryRemoved(category.name))
    }
  }

  function renderHeader() {
    const browsing = mode.kind === 'browse'
    return (
      <header className="pv-header">
        <div className="pv-brand">
          <span className="pv-brand-mark"><Icon name="book" size={19}/></span>
          <span className="pv-brand-text">
            <strong>Prompt Vault</strong>
            <small>{m.localOnlyNote}</small>
          </span>
        </div>
        {browsing && library && (
          <div className="pv-header-actions">
            <button type="button" className="pv-icon-btn" onClick={() => void exportBackup()} disabled={busy || exporting} title={m.exportTooltip} aria-label={m.exportTooltip}>
              <Icon name="download" size={16}/>
            </button>
            <button type="button" className="pv-icon-btn" onClick={() => void pickImport()} disabled={busy || exporting} title={m.importTooltip} aria-label={m.importTooltip}>
              <Icon name="upload" size={16}/>
            </button>
            <button type="button" className="pv-btn pv-btn-primary pv-new-btn" onClick={beginCreate} disabled={busy}>
              <Icon name="plus" size={14}/><span>{m.newButton}</span>
            </button>
          </div>
        )}
      </header>
    )
  }

  function renderListPane() {
    return (
      <section className="pv-list-pane" aria-label={m.templateListAria}>
        <div className="pv-controls">
          <div className="pv-search">
            <Icon name="search" size={15}/>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setConfirmDelete(false) }}
              placeholder={m.searchPlaceholder}
              aria-label={m.searchPlaceholder}
              spellCheck={false}
              autoComplete="off"
            />
            {query && <button type="button" className="pv-search-clear" onClick={() => { setQuery(''); searchRef.current?.focus() }} aria-label={m.clearSearch}><Icon name="close" size={12}/></button>}
          </div>
          <div className="pv-filters" role="group" aria-label={m.filterGroupAria}>
            <button type="button" className={`pv-chip ${activeFilter === ALL ? 'is-active' : ''}`} aria-pressed={activeFilter === ALL} onClick={() => { setActiveFilter(ALL); setConfirmDelete(false) }}>
              <span>{m.allFilter}</span><span className="pv-chip-count">{counts[ALL] || 0}</span>
            </button>
            <button type="button" className={`pv-chip pv-chip-fav ${activeFilter === FAVORITES ? 'is-active' : ''}`} aria-pressed={activeFilter === FAVORITES} onClick={() => { setActiveFilter(FAVORITES); setConfirmDelete(false) }}>
              <Icon name="star" size={12} filled={activeFilter === FAVORITES}/><span>{m.favoritesFilter}</span><span className="pv-chip-count">{counts[FAVORITES] || 0}</span>
            </button>
            {(library?.categories || []).map((category) => (
              <button key={category.id} type="button" className={`pv-chip ${activeFilter === category.id ? 'is-active' : ''}`} aria-pressed={activeFilter === category.id} onClick={() => { setActiveFilter(category.id); setConfirmDelete(false) }}>
                <span>{localizeCategoryName(category, locale)}</span><span className="pv-chip-count">{counts[category.id] || 0}</span>
              </button>
            ))}
          </div>
          {addingCategory && (
            <form className="pv-category-form" onSubmit={(event) => void addCategory(event)}>
              <input
                type="text"
                value={categoryDraft}
                onChange={(event) => { setCategoryDraft(event.target.value); setCategoryError('') }}
                placeholder={m.newCategoryPlaceholder}
                aria-label={m.newCategory}
                maxLength={MAX_CATEGORY_NAME}
                autoFocus
                disabled={busy}
              />
              <button type="submit" className="pv-btn pv-btn-primary pv-btn-tiny" disabled={busy}>{m.add}</button>
              <button type="button" className="pv-btn pv-btn-secondary pv-btn-tiny" disabled={busy} onClick={() => { setAddingCategory(false); setCategoryDraft(''); setCategoryError('') }}>{m.cancel}</button>
            </form>
          )}
          {categoryError && <p className="pv-inline-error" role="alert">{categoryError}</p>}
          <div className="pv-category-tools">
            <button type="button" className="pv-link-btn" onClick={() => { setAddingCategory((value) => !value); setCategoryDraft(''); setCategoryError('') }}>
              <Icon name="folder" size={13}/> {m.newCategory}
            </button>
            {activeFilter !== ALL && activeFilter !== FAVORITES && categoryMap.get(activeFilter)?.builtin === false && (
              <button type="button" className="pv-link-btn pv-link-danger" onClick={() => void removeCategory()} disabled={busy || (counts[activeFilter] || 0) > 0} title={(counts[activeFilter] || 0) > 0 ? m.nonEmptyCategoryTooltip : m.deleteEmptyCategoryTooltip}>
                <Icon name="trash" size={12}/> {m.deleteEmptyCategory}
              </button>
            )}
          </div>
        </div>
        <div className="pv-cards" role="list">
          {visible.map((template) => {
            const category = categoryMap.get(template.categoryId)
            return (
              <article key={template.id} className={`pv-card ${selectedId === template.id ? 'is-selected' : ''}`} role="listitem">
                <button type="button" className="pv-card-main" onClick={() => { setSelectedId(template.id); setConfirmDelete(false) }} aria-label={m.previewTemplateAria(template.title)}>
                  <span className="pv-card-heading">
                    <span className="pv-card-title">{template.title}</span>
                    {template.builtin && <span className="pv-mini-badge">{m.builtinBadge}</span>}
                  </span>
                  <span className="pv-card-desc">{template.description || template.content.replace(/\s+/gu, ' ').trim()}</span>
                  <span className="pv-card-meta">
                    <span className="pv-card-category">{category ? localizeCategoryName(category, locale) : m.uncategorized}</span>
                    <span aria-hidden="true">·</span>
                    <span>{m.charactersCount(charLength(template.content))}</span>
                    {template.tags.length > 0 && <span className="pv-card-tags">{template.tags.slice(0, 3).map((tag) => `#${tag}`).join(' ')}</span>}
                  </span>
                </button>
                <button type="button" className={`pv-star-btn ${template.favorite ? 'is-active' : ''}`} onClick={() => void toggleFavorite(template)} disabled={busy} aria-label={template.favorite ? m.removeFavoriteFor(template.title) : m.addFavoriteFor(template.title)} aria-pressed={template.favorite} title={template.favorite ? m.unfavoriteTemplateAria : m.favoriteTemplateAria}>
                  <Icon name="star" size={17} filled={template.favorite}/>
                </button>
              </article>
            )
          })}
        </div>
        {visible.length === 0 && (
          <div className="pv-empty pv-empty-list">
            <span className="pv-empty-icon"><Icon name={normalizedQuery ? 'search' : 'book'} size={25}/></span>
            <strong>{normalizedQuery ? m.emptySearchTitle : activeFilter === FAVORITES ? m.emptyFavoritesTitle : m.emptyCategoryTitle}</strong>
            <p>{normalizedQuery ? m.emptySearchBody : activeFilter === FAVORITES ? m.emptyFavoritesBody : m.emptyCategoryBody}</p>
            {normalizedQuery ? (
              <button type="button" className="pv-btn pv-btn-secondary pv-btn-small" onClick={() => { setQuery(''); searchRef.current?.focus() }}>{m.clearSearch}</button>
            ) : activeFilter !== ALL && activeFilter !== FAVORITES && library?.templates.length ? (
              <button type="button" className="pv-btn pv-btn-primary pv-btn-small" onClick={beginCreate}><Icon name="plus" size={13}/> {m.createInThisCategory}</button>
            ) : (
              <button type="button" className="pv-btn pv-btn-primary pv-btn-small" onClick={beginCreate}><Icon name="plus" size={13}/> {m.createFirstTemplate}</button>
            )}
          </div>
        )}
        <footer className="pv-list-footer">
          <span>{m.templateCount(library?.templates.length || 0)}</span>
          <span className="pv-footer-dot">·</span>
          <span>{m.showingCount(visible.length)}</span>
        </footer>
      </section>
    )
  }

  function renderDetailPane() {
    if (!selected) {
      return (
        <section className="pv-detail-pane pv-detail-empty" aria-label={m.fullPromptLabel}>
          <span className="pv-empty-icon"><Icon name="page" size={28}/></span>
          <strong>{m.detailEmptyTitle}</strong>
          <p>{m.detailEmptyBody}</p>
        </section>
      )
    }
    const template = selected
    const category = categoryMap.get(template.categoryId)
    return (
      <section className="pv-detail-pane" aria-label={m.fullPromptLabel}>
        <div className="pv-detail-scroll">
          <button type="button" className="pv-back-btn" onClick={() => { setSelectedId(null); setConfirmDelete(false) }}><Icon name="back" size={15}/> {m.backToList}</button>
          <div className="pv-detail-top">
            <div className="pv-badges">
              <span className="pv-badge pv-badge-category">{category ? localizeCategoryName(category, locale) : m.uncategorized}</span>
              <span className="pv-badge">{template.builtin ? m.builtinTemplateBadge : m.customTemplateBadge}</span>
            </div>
            <button type="button" className={`pv-icon-btn pv-detail-star ${template.favorite ? 'is-active' : ''}`} onClick={() => void toggleFavorite(template)} disabled={busy} aria-label={template.favorite ? m.unfavoriteTemplateAria : m.favoriteTemplateAria} aria-pressed={template.favorite} title={template.favorite ? m.unfavoriteTemplateAria : m.favoriteTemplateAria}>
              <Icon name="star" size={19} filled={template.favorite}/>
            </button>
          </div>
          <h2 className="pv-detail-title">{template.title}</h2>
          {template.description && <p className="pv-detail-desc">{template.description}</p>}
          <div className="pv-detail-meta">
            {template.tags.map((tag) => <span key={tag} className="pv-tag">#{tag}</span>)}
            <span className="pv-detail-chars">{m.charactersCount(charLength(template.content))}</span>
          </div>
          <div className="pv-content-heading">{m.fullPromptLabel}</div>
          <div className="pv-content-box" tabIndex={0} aria-label={m.fullPromptLabel}>{template.content}</div>
        </div>
        <div className="pv-detail-footer">
          <div className="pv-primary-actions">
            <button type="button" className="pv-btn pv-btn-primary pv-insert-btn" disabled={busy} onClick={() => void insertTemplate(template)}>
              <Icon name="sparkle" size={16}/> {m.insertIntoEditor}
            </button>
            <button type="button" className="pv-btn pv-btn-secondary" disabled={busy} onClick={() => void copyTemplate(template)} title={m.copyToClipboardTitle}>
              <Icon name="copy" size={14}/> {m.copy}
            </button>
          </div>
          <div className="pv-secondary-actions">
            <button type="button" className="pv-btn pv-btn-ghost" disabled={busy} onClick={() => beginEdit(template)}><Icon name="edit" size={14}/> {m.edit}</button>
            <button type="button" className="pv-btn pv-btn-ghost" disabled={busy} onClick={() => void duplicateTemplate(template)}><Icon name="copy" size={14}/> {m.duplicateAsNew}</button>
            {!confirmDelete ? (
              <button type="button" className="pv-btn pv-btn-ghost pv-danger-text" disabled={busy} onClick={() => setConfirmDelete(true)}><Icon name="trash" size={14}/> {m.delete}</button>
            ) : (
              <span className="pv-delete-confirm" role="group" aria-label={m.confirmDeleteAria}>
                <button type="button" className="pv-btn pv-btn-danger pv-btn-small" disabled={busy} onClick={() => void deleteTemplate(template)}>{m.confirmDelete}</button>
                <button type="button" className="pv-btn pv-btn-ghost pv-btn-small" disabled={busy} onClick={() => setConfirmDelete(false)}>{m.cancel}</button>
              </span>
            )}
          </div>
          <p className="pv-insert-hint">{m.insertHint}</p>
        </div>
      </section>
    )
  }

  function renderBrowse() {
    return <div className={`pv-browser ${selected ? 'has-selection' : ''}`}>{renderListPane()}{renderDetailPane()}</div>
  }

  function renderEditor() {
    if (!form || !library) return null
    const isCreate = mode.kind === 'create'
    const update = (field: keyof FormState, value: string) => { setForm({ ...form, [field]: value }); setFormError('') }
    return (
      <form className="pv-editor" onSubmit={(event) => void handleSave(event)} noValidate>
        <div className="pv-editor-header">
          <button type="button" className="pv-back-btn" onClick={cancelForm} disabled={busy}><Icon name="back" size={15}/> {m.cancelAndBack}</button>
          <h2>{isCreate ? m.newTemplateHeading : m.editTemplateHeading}</h2>
          <p>{isCreate ? m.newTemplateIntro : form.title ? m.editingNamed(form.title) : m.editingTemplate}</p>
        </div>
        <div className="pv-editor-scroll">
          <label className="pv-field">
            <span className="pv-field-label">{m.fieldTitle} <em>{m.required}</em></span>
            <input ref={titleRef} type="text" value={form.title} onChange={(event) => update('title', event.target.value)} maxLength={MAX_TITLE} placeholder={m.titlePlaceholder} required disabled={busy} autoComplete="off"/>
            <span className="pv-counter">{charLength(form.title)} / {MAX_TITLE}</span>
          </label>
          <label className="pv-field">
            <span className="pv-field-label">{m.fieldShortDescription} <em>{m.optional}</em></span>
            <textarea value={form.description} onChange={(event) => update('description', event.target.value)} maxLength={MAX_DESCRIPTION} placeholder={m.descriptionPlaceholder} rows={2} disabled={busy}/>
            <span className="pv-counter">{charLength(form.description)} / {MAX_DESCRIPTION}</span>
          </label>
          <div className="pv-field-grid">
            <label className="pv-field">
              <span className="pv-field-label">{m.fieldCategory}</span>
              <select value={form.categoryId} onChange={(event) => update('categoryId', event.target.value)} disabled={busy}>
                {library.categories.map((category) => <option key={category.id} value={category.id}>{localizeCategoryName(category, locale)}</option>)}
              </select>
            </label>
            <label className="pv-field">
              <span className="pv-field-label">{m.fieldTags} <em>{m.tagsHelp}</em></span>
              <input type="text" value={form.tags} onChange={(event) => update('tags', event.target.value)} placeholder={m.tagsPlaceholder} disabled={busy} autoComplete="off"/>
              <span className="pv-counter">{m.tagsCounter(parseTags(form.tags).length, MAX_TAGS)}</span>
            </label>
          </div>
          <label className="pv-field">
            <span className="pv-field-label">{m.fieldPromptContent} <em>{m.required}</em></span>
            <textarea className="pv-content-input" value={form.content} onChange={(event) => update('content', event.target.value)} maxLength={MAX_CONTENT} placeholder={m.contentPlaceholder} rows={14} required disabled={busy} spellCheck={false}/>
            <span className="pv-counter">{charLength(form.content)} / {MAX_CONTENT}</span>
          </label>
          {!isCreate && mode.kind === 'edit' && library.templates.find((template) => template.id === mode.templateId)?.builtin && (
            <p className="pv-note">{m.builtinEditNote}</p>
          )}
          {formError && <div className="pv-error-banner" role="alert"><Icon name="warning" size={15}/><span>{formError}</span></div>}
        </div>
        <div className="pv-editor-footer">
          <button type="button" className="pv-btn pv-btn-secondary" onClick={cancelForm} disabled={busy}>{m.cancel}</button>
          <button type="submit" className="pv-btn pv-btn-primary" disabled={busy}>{busy ? m.saving : isCreate ? m.createTemplate : m.saveChanges}</button>
        </div>
      </form>
    )
  }

  function renderImport() {
    if (!importUi) return null
    const { summary } = importUi
    const report = importMode === 'merge' ? summary.merge : summary.replace
    const collisions = summary.merge.categoriesConflictSkipped
    const exportedAtText = new Date(summary.exportedAt).toLocaleString(locale)
    const names = (values: string[]) => values.join(m.listSeparator)
    return (
      <div className="pv-import">
        <div className="pv-editor-header">
          <button type="button" className="pv-back-btn" onClick={() => { if (!busy) { setMode({ kind: 'browse' }); setImportUi(null) } }} disabled={busy}><Icon name="back" size={15}/> {m.cancelImport}</button>
          <h2>{m.importHeading}</h2>
          <p>{m.importIntro}</p>
        </div>
        <div className="pv-import-scroll">
          <div className="pv-file-card">
            <span className="pv-file-icon"><Icon name="page" size={20}/></span>
            <span><strong>{importUi.fileName}</strong><small>{m.formatLine(summary.format, summary.formatVersion, exportedAtText)}</small></span>
            <span className="pv-verified"><Icon name="check" size={13}/> {m.verified}</span>
          </div>
          <div className="pv-stat-row">
            <div><strong>{summary.source.templates}</strong><span>{m.backupTemplates}</span></div>
            <div><strong>{summary.source.customTemplates}</strong><span>{m.backupCustomTemplates}</span></div>
            <div><strong>{summary.source.categories}</strong><span>{m.backupCategories}</span></div>
            <div><strong>{summary.source.favoriteTemplates}</strong><span>{m.backupFavorites}</span></div>
          </div>
          <div className="pv-import-options" role="radiogroup" aria-label={m.importModeAria}>
            <label className={`pv-import-option ${importMode === 'merge' ? 'is-selected' : ''}`}>
              <input type="radio" name="importMode" checked={importMode === 'merge'} onChange={() => { setImportMode('merge'); setImportError('') }} disabled={busy}/>
              <span><strong>{m.mergeImport} <small>{m.recommended}</small></strong><em>{m.mergeDescription}</em></span>
            </label>
            <label className={`pv-import-option ${importMode === 'replace' ? 'is-selected' : ''}`}>
              <input type="radio" name="importMode" checked={importMode === 'replace'} onChange={() => { setImportMode('replace'); setImportError('') }} disabled={busy}/>
              <span><strong>{m.replaceLibrary}</strong><em>{m.replaceDescription}</em></span>
            </label>
          </div>
          <div className={`pv-report ${importMode === 'replace' ? 'pv-report-replace' : ''}`}>
            <h3>{importMode === 'merge' ? m.mergePreviewHeading : m.replacePreviewHeading}</h3>
            {importMode === 'merge' ? (
              <>
                <p>{m.mergeCounts(report.templatesAdded, report.templatesAlreadyPresent, report.templatesLimitSkipped)}</p>
                <p>{m.mergeCategoryCounts(report.categoriesAdded, report.categoriesAlreadyPresent, report.categoriesConflictSkipped)}</p>
              </>
            ) : (
              <>
                <p className="pv-warning-line"><Icon name="warning" size={14}/> {m.replaceWarning}</p>
                <p>{m.replaceCounts(report.totalTemplates, report.totalCategories, summary.current.templates, summary.current.categories)}</p>
              </>
            )}
            {report.addedCategoryNames.length > 0 && <p><span className="pv-report-label">{m.newCategoriesLabel}</span>{names(report.addedCategoryNames)}</p>}
            {report.addedTemplateTitles.length > 0 && (
              <div className="pv-report-list"><span className="pv-report-label">{importMode === 'merge' ? m.templatesToAddLabel(report.addedTemplateTitles.length) : m.templatesToWriteLabel(report.addedTemplateTitles.length)}</span><ul>{report.addedTemplateTitles.map((title, index) => <li key={`${title}-${index}`}>{title}</li>)}</ul></div>
            )}
            {report.templatesLimitSkipped > 0 && <p><span className="pv-report-label">{m.limitSkippedLabel}</span>{names(report.limitSkippedTemplateTitles)}</p>}
            {report.categoryRemaps.length > 0 && (
              <div className="pv-report-warn">
                <span className="pv-report-label">{m.mappingNotes(collisions)}</span>
                <ul>{report.categoryRemaps.map((remap) => <li key={remap.sourceId}>{m.mappingLine(remap.name, localizeCategoryName({ id: remap.targetId, name: remap.targetName, builtin: library?.categories.find((category) => category.id === remap.targetId)?.builtin ?? false }, locale), remap.templates.length ? names(remap.templates) : '')}</li>)}</ul>
              </div>
            )}
          </div>
          {importError && <div className="pv-error-banner" role="alert"><Icon name="warning" size={15}/><span>{importError}</span></div>}
        </div>
        <div className="pv-editor-footer">
          <button type="button" className="pv-btn pv-btn-secondary" onClick={() => { setMode({ kind: 'browse' }); setImportUi(null) }} disabled={busy}>{m.cancel}</button>
          <button type="button" className={`pv-btn ${importMode === 'replace' ? 'pv-btn-danger' : 'pv-btn-primary'}`} onClick={() => void confirmImport()} disabled={busy}>{busy ? m.importing : importMode === 'merge' ? m.confirmMerge(summary.merge.templatesAdded) : m.confirmReplace(summary.replace.totalTemplates)}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="pv-root">
      {renderHeader()}
      {toast && (
        <div className={`pv-toast pv-toast-${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'} aria-live="polite">
          <Icon name={toast.kind === 'success' ? 'check' : toast.kind === 'error' ? 'warning' : 'sparkle'} size={15}/>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label={m.closeToast}><Icon name="close" size={12}/></button>
        </div>
      )}
      {!library && !loadError && <div className="pv-loading"><span className="pv-spinner"/><p>{m.loadingLibrary}</p></div>}
      {loadError && (
        <div className="pv-empty pv-load-error">
          <span className="pv-empty-icon"><Icon name="warning" size={25}/></span>
          <strong>{m.loadFailedTitle}</strong><p>{loadError}</p>
          <button type="button" className="pv-btn pv-btn-primary pv-btn-small" onClick={() => window.location.reload()}>{m.reload}</button>
          <small>{m.loadFailedNote}</small>
        </div>
      )}
      {library && mode.kind === 'browse' && renderBrowse()}
      {library && (mode.kind === 'create' || mode.kind === 'edit') && renderEditor()}
      {library && mode.kind === 'import' && renderImport()}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App/>)

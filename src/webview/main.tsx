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

const ALL = '__all__'
const FAVORITES = '__favorites__'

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

function clean(message: unknown, fallback = '操作失败，请重试。'): string {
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
        notify('error', '模板库已在其他窗口更新，已载入最新版本；请检查后重试。')
      }
      return result
    } catch (error) {
      notify('error', clean(error, '保存失败，请重试。'))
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
    if (!title) return setFormError('请填写模板标题。')
    if (charLength(title) > MAX_TITLE) return setFormError(`标题最多 ${MAX_TITLE} 个字符。`)
    if (charLength(description) > MAX_DESCRIPTION) return setFormError(`简短描述最多 ${MAX_DESCRIPTION} 个字符。`)
    if (!form.content.trim()) return setFormError('请填写提示词正文。')
    if (charLength(form.content) > MAX_CONTENT) return setFormError(`正文最多 ${MAX_CONTENT} 个字符。`)
    if (tags.length > MAX_TAGS) return setFormError(`最多添加 ${MAX_TAGS} 个标签。`)
    if (tags.some((tag) => charLength(tag) > MAX_TAG_LENGTH)) return setFormError(`每个标签最多 ${MAX_TAG_LENGTH} 个字符。`)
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
        return setFormError('这条模板已在其他窗口被删除；请取消后重新创建。')
      }
      draft = {
        ...library,
        templates: library.templates.map((template) => template.id === savedId ? { ...template, ...fields } : template),
      }
    } else return
    const result = await saveLibrary(draft)
    if (!result) return
    if (result.status === 'conflict') {
      return setFormError('模板库已在其他窗口更新，已载入最新版本。请确认内容后再次保存。')
    }
    setLibrary(result.library)
    setMode({ kind: 'browse' })
    setForm(null)
    setFormError('')
    setQuery('')
    setActiveFilter(ALL)
    setSelectedId(savedId)
    notify('success', mode.kind === 'create' ? `已创建模板「${title}」。` : `已保存模板「${title}」。`)
  }

  async function toggleFavorite(template: Template) {
    if (!library || busyRef.current) return
    const draft = {
      ...library,
      templates: library.templates.map((item) => item.id === template.id ? { ...item, favorite: !item.favorite } : item),
    }
    const result = await saveLibrary(draft)
    if (result?.status === 'saved') {
      notify('success', template.favorite ? `已取消收藏「${template.title}」。` : `已收藏「${template.title}」。`)
    }
  }

  async function duplicateTemplate(template: Template) {
    if (!library || busyRef.current) return
    const suffix = '（副本）'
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
      notify('success', `已复制为「${title}」。`)
    }
  }

  async function deleteTemplate(template: Template) {
    if (!library || busyRef.current) return
    const draft = { ...library, templates: library.templates.filter((item) => item.id !== template.id) }
    const result = await saveLibrary(draft)
    if (result?.status === 'saved') {
      setSelectedId(null)
      setConfirmDelete(false)
      notify('success', `已删除模板「${template.title}」。`)
    }
  }

  async function insertTemplate(template: Template) {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      const result = await request<InsertResponse>('insertTemplate', { templateId: template.id })
      notify('success', result.mode === 'replaced' ? `已用「${result.title}」替换当前选区。` : `已插入「${result.title}」到当前编辑器。`)
    } catch (error) {
      notify('error', clean(error, '插入失败。'))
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
      notify('success', `已复制「${template.title}」到剪贴板。`)
    } catch (error) {
      notify('error', clean(error, '复制失败。'))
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
      if (!result.canceled) notify('success', `已导出备份 ${result.fileName}（${result.templates} 条模板、${result.categories} 个分类）。`)
    } catch (error) {
      notify('error', clean(error, '导出失败。'))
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
      setImportUi({ fileName: result.fileName || '备份文件', token: result.token, summary: result.summary })
      setImportMode('merge')
      setImportError('')
      setMode({ kind: 'import' })
      setConfirmDelete(false)
    } catch (error) {
      notify('error', clean(error, '无法读取备份。'))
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
          ? '预览已过时：模板库在预览后发生变化，请重新选择备份并预览。'
          : '模板库已在其他窗口更新，导入已取消，请重新预览。')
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
        ? `已从备份恢复 ${report.templatesAdded} 条模板、${report.categoriesAdded} 个分类。`
        : `已合并导入：新增 ${report.templatesAdded} 条模板、${report.categoriesAdded} 个分类；保留 ${report.templatesAlreadyPresent} 条已有模板。`)
    } catch (error) {
      setImportError(clean(error, '导入失败。'))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault()
    if (!library || busyRef.current) return
    const name = categoryDraft.trim()
    if (!name) return setCategoryError('分类名称不能为空。')
    if (charLength(name) > MAX_CATEGORY_NAME) return setCategoryError(`分类名称最多 ${MAX_CATEGORY_NAME} 个字符。`)
    if (library.categories.length >= 50) return setCategoryError('分类数量已达上限（50 个）。')
    const folded = name.toLocaleLowerCase()
    if (library.categories.some((category) => category.name.toLocaleLowerCase() === folded)) {
      return setCategoryError('已存在同名分类。')
    }
    const id = makeId('custom')
    const result = await saveLibrary({ ...library, categories: [...library.categories, { id, name, builtin: false }] })
    if (result?.status === 'saved') {
      setAddingCategory(false)
      setCategoryDraft('')
      setCategoryError('')
      setActiveFilter(id)
      setSelectedId(null)
      notify('success', `已添加分类「${name}」。`)
    }
  }

  async function removeCategory() {
    if (!library || busyRef.current || activeFilter === ALL || activeFilter === FAVORITES) return
    const category = categoryMap.get(activeFilter)
    if (!category || category.builtin) return
    const count = library.templates.filter((template) => template.categoryId === category.id).length
    if (count > 0) return notify('error', '只能删除空分类；请先移动该分类下的模板。')
    const result = await saveLibrary({ ...library, categories: library.categories.filter((item) => item.id !== category.id) })
    if (result?.status === 'saved') {
      setActiveFilter(ALL)
      setSelectedId(null)
      notify('success', `已删除空分类「${category.name}」。`)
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
            <small>本地 · 仅保存在此设备</small>
          </span>
        </div>
        {browsing && library && (
          <div className="pv-header-actions">
            <button type="button" className="pv-icon-btn" onClick={() => void exportBackup()} disabled={busy || exporting} title="导出 JSON 备份" aria-label="导出 JSON 备份">
              <Icon name="download" size={16}/>
            </button>
            <button type="button" className="pv-icon-btn" onClick={() => void pickImport()} disabled={busy || exporting} title="导入 JSON 备份" aria-label="导入 JSON 备份">
              <Icon name="upload" size={16}/>
            </button>
            <button type="button" className="pv-btn pv-btn-primary pv-new-btn" onClick={beginCreate} disabled={busy}>
              <Icon name="plus" size={14}/><span>新建</span>
            </button>
          </div>
        )}
      </header>
    )
  }

  function renderListPane() {
    return (
      <section className="pv-list-pane" aria-label="模板列表">
        <div className="pv-controls">
          <div className="pv-search">
            <Icon name="search" size={15}/>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setConfirmDelete(false) }}
              placeholder="搜索标题、标签或正文…"
              aria-label="搜索模板"
              spellCheck={false}
              autoComplete="off"
            />
            {query && <button type="button" className="pv-search-clear" onClick={() => { setQuery(''); searchRef.current?.focus() }} aria-label="清除搜索"><Icon name="close" size={12}/></button>}
          </div>
          <div className="pv-filters" role="group" aria-label="分类筛选">
            <button type="button" className={`pv-chip ${activeFilter === ALL ? 'is-active' : ''}`} aria-pressed={activeFilter === ALL} onClick={() => { setActiveFilter(ALL); setConfirmDelete(false) }}>
              <span>全部</span><span className="pv-chip-count">{counts[ALL] || 0}</span>
            </button>
            <button type="button" className={`pv-chip pv-chip-fav ${activeFilter === FAVORITES ? 'is-active' : ''}`} aria-pressed={activeFilter === FAVORITES} onClick={() => { setActiveFilter(FAVORITES); setConfirmDelete(false) }}>
              <Icon name="star" size={12} filled={activeFilter === FAVORITES}/><span>收藏</span><span className="pv-chip-count">{counts[FAVORITES] || 0}</span>
            </button>
            {(library?.categories || []).map((category) => (
              <button key={category.id} type="button" className={`pv-chip ${activeFilter === category.id ? 'is-active' : ''}`} aria-pressed={activeFilter === category.id} onClick={() => { setActiveFilter(category.id); setConfirmDelete(false) }}>
                <span>{category.name}</span><span className="pv-chip-count">{counts[category.id] || 0}</span>
              </button>
            ))}
          </div>
          {addingCategory && (
            <form className="pv-category-form" onSubmit={(event) => void addCategory(event)}>
              <input
                type="text"
                value={categoryDraft}
                onChange={(event) => { setCategoryDraft(event.target.value); setCategoryError('') }}
                placeholder="新分类名称（最多 20 字符）"
                aria-label="新分类名称"
                maxLength={MAX_CATEGORY_NAME}
                autoFocus
                disabled={busy}
              />
              <button type="submit" className="pv-btn pv-btn-primary pv-btn-tiny" disabled={busy}>添加</button>
              <button type="button" className="pv-btn pv-btn-secondary pv-btn-tiny" disabled={busy} onClick={() => { setAddingCategory(false); setCategoryDraft(''); setCategoryError('') }}>取消</button>
            </form>
          )}
          {categoryError && <p className="pv-inline-error" role="alert">{categoryError}</p>}
          <div className="pv-category-tools">
            <button type="button" className="pv-link-btn" onClick={() => { setAddingCategory((value) => !value); setCategoryDraft(''); setCategoryError('') }}>
              <Icon name="folder" size={13}/> 新建分类
            </button>
            {activeFilter !== ALL && activeFilter !== FAVORITES && categoryMap.get(activeFilter)?.builtin === false && (
              <button type="button" className="pv-link-btn pv-link-danger" onClick={() => void removeCategory()} disabled={busy || (counts[activeFilter] || 0) > 0} title={(counts[activeFilter] || 0) > 0 ? '该分类非空，只能删除空分类' : '删除这个空分类'}>
                <Icon name="trash" size={12}/> 删除空分类
              </button>
            )}
          </div>
        </div>
        <div className="pv-cards" role="list">
          {visible.map((template) => {
            const category = categoryMap.get(template.categoryId)
            return (
              <article key={template.id} className={`pv-card ${selectedId === template.id ? 'is-selected' : ''}`} role="listitem">
                <button type="button" className="pv-card-main" onClick={() => { setSelectedId(template.id); setConfirmDelete(false) }} aria-label={`预览模板：${template.title}`}>
                  <span className="pv-card-heading">
                    <span className="pv-card-title">{template.title}</span>
                    {template.builtin && <span className="pv-mini-badge">内置</span>}
                  </span>
                  <span className="pv-card-desc">{template.description || template.content.replace(/\s+/gu, ' ').trim()}</span>
                  <span className="pv-card-meta">
                    <span className="pv-card-category">{category?.name || '未分类'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{charLength(template.content)} 字符</span>
                    {template.tags.length > 0 && <span className="pv-card-tags">{template.tags.slice(0, 3).map((tag) => `#${tag}`).join(' ')}</span>}
                  </span>
                </button>
                <button type="button" className={`pv-star-btn ${template.favorite ? 'is-active' : ''}`} onClick={() => void toggleFavorite(template)} disabled={busy} aria-label={template.favorite ? `取消收藏：${template.title}` : `收藏：${template.title}`} aria-pressed={template.favorite} title={template.favorite ? '取消收藏' : '收藏'}>
                  <Icon name="star" size={17} filled={template.favorite}/>
                </button>
              </article>
            )
          })}
        </div>
        {visible.length === 0 && (
          <div className="pv-empty pv-empty-list">
            <span className="pv-empty-icon"><Icon name={normalizedQuery ? 'search' : 'book'} size={25}/></span>
            <strong>{normalizedQuery ? '没有找到匹配的模板' : activeFilter === FAVORITES ? '还没有收藏' : '这个分类还没有模板'}</strong>
            <p>{normalizedQuery ? '换个关键词，或切换分类看看。' : activeFilter === FAVORITES ? '点击模板右侧的星标，把常用提示词放在这里。' : '新建一条模板，或把模板加入这个分类。'}</p>
            {normalizedQuery ? (
              <button type="button" className="pv-btn pv-btn-secondary pv-btn-small" onClick={() => { setQuery(''); searchRef.current?.focus() }}>清除搜索</button>
            ) : activeFilter !== ALL && activeFilter !== FAVORITES && library?.templates.length ? (
              <button type="button" className="pv-btn pv-btn-primary pv-btn-small" onClick={beginCreate}><Icon name="plus" size={13}/> 新建到此分类</button>
            ) : (
              <button type="button" className="pv-btn pv-btn-primary pv-btn-small" onClick={beginCreate}><Icon name="plus" size={13}/> 新建第一条模板</button>
            )}
          </div>
        )}
        <footer className="pv-list-footer">
          <span>{library?.templates.length || 0} 条模板</span>
          <span className="pv-footer-dot">·</span>
          <span>当前显示 {visible.length} 条</span>
        </footer>
      </section>
    )
  }

  function renderDetailPane() {
    if (!selected) {
      return (
        <section className="pv-detail-pane pv-detail-empty" aria-label="模板预览">
          <span className="pv-empty-icon"><Icon name="page" size={28}/></span>
          <strong>选择一条模板查看完整内容</strong>
          <p>在这里预览正文，然后一键插入到当前编辑器。</p>
        </section>
      )
    }
    const template = selected
    const category = categoryMap.get(template.categoryId)
    return (
      <section className="pv-detail-pane" aria-label="模板预览">
        <div className="pv-detail-scroll">
          <button type="button" className="pv-back-btn" onClick={() => { setSelectedId(null); setConfirmDelete(false) }}><Icon name="back" size={15}/> 返回列表</button>
          <div className="pv-detail-top">
            <div className="pv-badges">
              <span className="pv-badge pv-badge-category">{category?.name || '未分类'}</span>
              <span className="pv-badge">{template.builtin ? '内置模板' : '自定义模板'}</span>
            </div>
            <button type="button" className={`pv-icon-btn pv-detail-star ${template.favorite ? 'is-active' : ''}`} onClick={() => void toggleFavorite(template)} disabled={busy} aria-label={template.favorite ? '取消收藏' : '收藏模板'} aria-pressed={template.favorite} title={template.favorite ? '取消收藏' : '收藏'}>
              <Icon name="star" size={19} filled={template.favorite}/>
            </button>
          </div>
          <h2 className="pv-detail-title">{template.title}</h2>
          {template.description && <p className="pv-detail-desc">{template.description}</p>}
          <div className="pv-detail-meta">
            {template.tags.map((tag) => <span key={tag} className="pv-tag">#{tag}</span>)}
            <span className="pv-detail-chars">{charLength(template.content)} 字符</span>
          </div>
          <div className="pv-content-heading">完整提示词</div>
          <div className="pv-content-box" tabIndex={0} aria-label="完整提示词正文">{template.content}</div>
        </div>
        <div className="pv-detail-footer">
          <div className="pv-primary-actions">
            <button type="button" className="pv-btn pv-btn-primary pv-insert-btn" disabled={busy} onClick={() => void insertTemplate(template)}>
              <Icon name="sparkle" size={16}/> 插入到编辑器
            </button>
            <button type="button" className="pv-btn pv-btn-secondary" disabled={busy} onClick={() => void copyTemplate(template)} title="复制正文到剪贴板">
              <Icon name="copy" size={14}/> 复制
            </button>
          </div>
          <div className="pv-secondary-actions">
            <button type="button" className="pv-btn pv-btn-ghost" disabled={busy} onClick={() => beginEdit(template)}><Icon name="edit" size={14}/> 编辑</button>
            <button type="button" className="pv-btn pv-btn-ghost" disabled={busy} onClick={() => void duplicateTemplate(template)}><Icon name="copy" size={14}/> 复制为新模板</button>
            {!confirmDelete ? (
              <button type="button" className="pv-btn pv-btn-ghost pv-danger-text" disabled={busy} onClick={() => setConfirmDelete(true)}><Icon name="trash" size={14}/> 删除</button>
            ) : (
              <span className="pv-delete-confirm" role="group" aria-label="确认删除模板">
                <button type="button" className="pv-btn pv-btn-danger pv-btn-small" disabled={busy} onClick={() => void deleteTemplate(template)}>确认删除</button>
                <button type="button" className="pv-btn pv-btn-ghost pv-btn-small" disabled={busy} onClick={() => setConfirmDelete(false)}>取消</button>
              </span>
            )}
          </div>
          <p className="pv-insert-hint">插入到当前光标或替换选区；保留原始格式，不自动保存或发送。</p>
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
          <button type="button" className="pv-back-btn" onClick={cancelForm} disabled={busy}><Icon name="back" size={15}/> 取消并返回</button>
          <h2>{isCreate ? '新建模板' : '编辑模板'}</h2>
          <p>{isCreate ? '写一条可复用的提示词，之后在任意项目里一键插入。' : form.title ? `正在编辑「${form.title}」` : '正在编辑模板'}</p>
        </div>
        <div className="pv-editor-scroll">
          <label className="pv-field">
            <span className="pv-field-label">标题 <em>必填</em></span>
            <input ref={titleRef} type="text" value={form.title} onChange={(event) => update('title', event.target.value)} maxLength={MAX_TITLE} placeholder="例如：代码审查、需求拆解、周报润色" required disabled={busy} autoComplete="off"/>
            <span className="pv-counter">{charLength(form.title)} / {MAX_TITLE}</span>
          </label>
          <label className="pv-field">
            <span className="pv-field-label">简短描述 <em>选填</em></span>
            <textarea value={form.description} onChange={(event) => update('description', event.target.value)} maxLength={MAX_DESCRIPTION} placeholder="这条模板适合什么场景？显示在列表卡片上。" rows={2} disabled={busy}/>
            <span className="pv-counter">{charLength(form.description)} / {MAX_DESCRIPTION}</span>
          </label>
          <div className="pv-field-grid">
            <label className="pv-field">
              <span className="pv-field-label">分类</span>
              <select value={form.categoryId} onChange={(event) => update('categoryId', event.target.value)} disabled={busy}>
                {library.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label className="pv-field">
              <span className="pv-field-label">标签 <em>选填，用逗号分隔</em></span>
              <input type="text" value={form.tags} onChange={(event) => update('tags', event.target.value)} placeholder="例如：代码审查, 质量" disabled={busy} autoComplete="off"/>
              <span className="pv-counter">{parseTags(form.tags).length} / {MAX_TAGS} 个标签</span>
            </label>
          </div>
          <label className="pv-field">
            <span className="pv-field-label">提示词正文 <em>必填</em></span>
            <textarea className="pv-content-input" value={form.content} onChange={(event) => update('content', event.target.value)} maxLength={MAX_CONTENT} placeholder="写下完整的提示词内容，可以留空行分段…" rows={14} required disabled={busy} spellCheck={false}/>
            <span className="pv-counter">{charLength(form.content)} / {MAX_CONTENT}</span>
          </label>
          {!isCreate && mode.kind === 'edit' && library.templates.find((template) => template.id === mode.templateId)?.builtin && (
            <p className="pv-note">这是内置模板。修改会保存在本机，不会改扩展安装包或其他设备上的版本。</p>
          )}
          {formError && <div className="pv-error-banner" role="alert"><Icon name="warning" size={15}/><span>{formError}</span></div>}
        </div>
        <div className="pv-editor-footer">
          <button type="button" className="pv-btn pv-btn-secondary" onClick={cancelForm} disabled={busy}>取消</button>
          <button type="submit" className="pv-btn pv-btn-primary" disabled={busy}>{busy ? '正在保存…' : isCreate ? '创建模板' : '保存修改'}</button>
        </div>
      </form>
    )
  }

  function renderImport() {
    if (!importUi) return null
    const { summary } = importUi
    const report = importMode === 'merge' ? summary.merge : summary.replace
    const collisions = summary.merge.categoriesConflictSkipped
    return (
      <div className="pv-import">
        <div className="pv-editor-header">
          <button type="button" className="pv-back-btn" onClick={() => { if (!busy) { setMode({ kind: 'browse' }); setImportUi(null) } }} disabled={busy}><Icon name="back" size={15}/> 取消导入</button>
          <h2>导入 JSON 备份</h2>
          <p>先校验、预览，只有点击确认后才会写入本机模板库。</p>
        </div>
        <div className="pv-import-scroll">
          <div className="pv-file-card">
            <span className="pv-file-icon"><Icon name="page" size={20}/></span>
            <span><strong>{importUi.fileName}</strong><small>格式 {summary.format} · v{summary.formatVersion} · 导出于 {new Date(summary.exportedAt).toLocaleString('zh-CN')}</small></span>
            <span className="pv-verified"><Icon name="check" size={13}/> 校验通过</span>
          </div>
          <div className="pv-stat-row">
            <div><strong>{summary.source.templates}</strong><span>备份模板</span></div>
            <div><strong>{summary.source.customTemplates}</strong><span>备份自定义模板</span></div>
            <div><strong>{summary.source.categories}</strong><span>备份分类</span></div>
            <div><strong>{summary.source.favoriteTemplates}</strong><span>备份收藏</span></div>
          </div>
          <div className="pv-import-options" role="radiogroup" aria-label="导入方式">
            <label className={`pv-import-option ${importMode === 'merge' ? 'is-selected' : ''}`}>
              <input type="radio" name="importMode" checked={importMode === 'merge'} onChange={() => { setImportMode('merge'); setImportError('') }} disabled={busy}/>
              <span><strong>合并导入 <small>推荐</small></strong><em>保留当前模板和分类，只新增本地没有的 ID；不会覆盖本地已修改的模板。</em></span>
            </label>
            <label className={`pv-import-option ${importMode === 'replace' ? 'is-selected' : ''}`}>
              <input type="radio" name="importMode" checked={importMode === 'replace'} onChange={() => { setImportMode('replace'); setImportError('') }} disabled={busy}/>
              <span><strong>替换模板库</strong><em>用备份内容整体覆盖当前库。适合迁移或恢复，操作前建议先导出备份。</em></span>
            </label>
          </div>
          <div className={`pv-report ${importMode === 'replace' ? 'pv-report-replace' : ''}`}>
            <h3>{importMode === 'merge' ? '合并预览' : '替换预览'}</h3>
            {importMode === 'merge' ? (
              <>
                <p>将 <strong>新增 {report.templatesAdded} 条模板</strong>，已存在并保留 <strong>{report.templatesAlreadyPresent} 条</strong>{report.templatesLimitSkipped > 0 ? `，达到上限跳过 ${report.templatesLimitSkipped} 条` : ''}。</p>
                <p>分类：新增 {report.categoriesAdded} 个，已存在 {report.categoriesAlreadyPresent} 个{report.categoriesConflictSkipped > 0 ? `，因 ID 冲突或容量跳过 ${report.categoriesConflictSkipped} 个` : ''}。</p>
              </>
            ) : (
              <>
                <p className="pv-warning-line"><Icon name="warning" size={14}/> 将用备份整体替换当前模板库，不可自动撤销。</p>
                <p>将写入 <strong>{report.totalTemplates} 条模板、{report.totalCategories} 个分类</strong>；当前库的 {summary.current.templates} 条模板、{summary.current.categories} 个分类将被覆盖。</p>
              </>
            )}
            {report.addedCategoryNames.length > 0 && <p><span className="pv-report-label">将新增分类：</span>{report.addedCategoryNames.join('、')}</p>}
            {report.addedTemplateTitles.length > 0 && (
              <div className="pv-report-list"><span className="pv-report-label">{importMode === 'merge' ? `将新增的模板（${report.addedTemplateTitles.length}）` : `将写入的模板（${report.addedTemplateTitles.length}）`}</span><ul>{report.addedTemplateTitles.map((title, index) => <li key={`${title}-${index}`}>{title}</li>)}</ul></div>
            )}
            {report.templatesLimitSkipped > 0 && <p><span className="pv-report-label">因达到 500 条上限而跳过：</span>{report.limitSkippedTemplateTitles.join('、')}</p>}
            {report.categoryRemaps.length > 0 && (
              <div className="pv-report-warn">
                <span className="pv-report-label">分类映射提示{collisions > 0 ? `（${collisions} 个冲突已安全映射）` : ''}</span>
                <ul>{report.categoryRemaps.map((remap) => <li key={remap.sourceId}>备份分类「{remap.name}」→ 使用现有分类「{remap.targetName}」{remap.templates.length ? `；受影响新增模板：${remap.templates.join('、')}` : ''}</li>)}</ul>
              </div>
            )}
          </div>
          {importError && <div className="pv-error-banner" role="alert"><Icon name="warning" size={15}/><span>{importError}</span></div>}
        </div>
        <div className="pv-editor-footer">
          <button type="button" className="pv-btn pv-btn-secondary" onClick={() => { setMode({ kind: 'browse' }); setImportUi(null) }} disabled={busy}>取消</button>
          <button type="button" className={`pv-btn ${importMode === 'replace' ? 'pv-btn-danger' : 'pv-btn-primary'}`} onClick={() => void confirmImport()} disabled={busy}>{busy ? '正在导入…' : importMode === 'merge' ? `确认合并（新增 ${summary.merge.templatesAdded} 条）` : `确认替换为 ${summary.replace.totalTemplates} 条`}</button>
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
          <button type="button" onClick={() => setToast(null)} aria-label="关闭提示"><Icon name="close" size={12}/></button>
        </div>
      )}
      {!library && !loadError && <div className="pv-loading"><span className="pv-spinner"/><p>正在读取本地模板库…</p></div>}
      {loadError && (
        <div className="pv-empty pv-load-error">
          <span className="pv-empty-icon"><Icon name="warning" size={25}/></span>
          <strong>无法读取模板库</strong><p>{loadError}</p>
          <button type="button" className="pv-btn pv-btn-primary pv-btn-small" onClick={() => window.location.reload()}>重新加载</button>
          <small>原文件不会被覆盖。可在扩展日志「Prompt Vault」中查看详情。</small>
        </div>
      )}
      {library && mode.kind === 'browse' && renderBrowse()}
      {library && (mode.kind === 'create' || mode.kind === 'edit') && renderEditor()}
      {library && mode.kind === 'import' && renderImport()}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App/>)

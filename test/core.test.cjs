const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtemp, mkdir, readFile, rm, writeFile, readdir } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const core = require('../dist/core.js')
const { LibraryStore, LibraryConflictError } = require('../dist/store.js')

async function withTempDir(run) {
  const dir = await mkdtemp(join(tmpdir(), 'prompt-vault-vscode-test-'))
  try {
    await run(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('seed ships 38 editable built-ins across 8 categories, including Poteto', () => {
  const library = core.createDefaultLibrary()
  assert.equal(library.version, 1)
  assert.equal(library.categories.length, 8)
  assert.equal(library.templates.length, 38)
  assert.equal(library.templates.filter((item) => item.categoryId === 'poteto').length, 16)
  const normalized = core.normalizeLibrary(library)
  assert.equal(normalized.categories.length, 8)
  assert.equal(normalized.templates.length, 38)
  assert.equal(new Set(normalized.templates.map((item) => item.id)).size, 38)
  assert.ok(normalized.templates.every((item) => item.builtin === true))
  assert.equal(normalized.templates.filter((item) => item.favorite).length, 4)
})

test('default libraries are independent and can be edited', () => {
  const first = core.createDefaultLibrary()
  const originalFavorite = first.templates[0].favorite
  first.templates[0].title = '本地修改'
  first.templates[0].favorite = !originalFavorite
  const second = core.createDefaultLibrary()
  assert.notEqual(second.templates[0].title, '本地修改')
  assert.equal(second.templates[0].favorite, originalFavorite)
})

test('normalization trims metadata, canonicalizes line endings, deduplicates tags and falls back to general', () => {
  const lib = core.normalizeLibrary({
    categories: [{ id: 'custom-team', name: '  团队协作  ', builtin: false }],
    templates: [{
      id: 'tpl-one',
      title: '  测试模板  ',
      description: '  简介  ',
      categoryId: 'missing',
      tags: ['标签', ' 标签 ', 'Tag', 'tag'],
      favorite: true,
      builtin: true,
      content: '第一行\r\n第二行\r第三行\r\n',
    }],
  })
  assert.equal(lib.categories.some((item) => item.id === 'general' && item.builtin), true)
  assert.equal(lib.categories[0].name, '团队协作')
  assert.equal(lib.templates[0].title, '测试模板')
  assert.equal(lib.templates[0].categoryId, 'general')
  assert.deepEqual(lib.templates[0].tags, ['标签', 'Tag'])
  assert.equal(lib.templates[0].builtin, false)
  assert.equal(lib.templates[0].favorite, true)
  assert.equal(lib.templates[0].content, '第一行\n第二行\n第三行\n')
})

test('normalization rejects malformed or unbounded data', () => {
  const base = { categories: [], templates: [] }
  assert.throws(() => core.normalizeLibrary(null), core.LibraryValidationError)
  assert.throws(() => core.normalizeLibrary({ ...base, categories: 'nope' }), core.LibraryValidationError)
  assert.throws(() => core.normalizeLibrary({ ...base, templates: [{ ...base.templates[0], id: 'bad id', title: 'x', content: 'x' }] }), core.LibraryValidationError)
  const valid = { id: 'tpl-ok', title: 'ok', content: '正文' }
  assert.throws(() => core.normalizeLibrary({ ...base, templates: [{ ...valid, title: 'x'.repeat(81) }] }), /exceeds 80/)
  assert.throws(() => core.normalizeLibrary({ ...base, templates: [{ ...valid, content: 'x'.repeat(20001) }] }), /exceeds 20000/)
  assert.throws(() => core.normalizeLibrary({ ...base, templates: [{ ...valid, tags: Array.from({ length: 13 }, (_, i) => `t${i}`) }] }), /too many tags/)
  assert.throws(() => core.normalizeLibrary({ ...base, templates: [valid, valid] }), /duplicate template id/)
  assert.throws(() => core.normalizeLibrary({ ...base, categories: [{ id: 'captain', name: 'A' }, { id: 'custom', name: 'a' }] }), /duplicate category name/)
})

test('backup export is versioned portable JSON without runtime revision and round-trips', () => {
  const source = core.normalizeLibrary({
    categories: [{ id: 'team', name: '团队', builtin: false }],
    templates: [{ id: 'tpl-a', title: '模板A', description: '', categoryId: 'team', tags: ['x'], favorite: true, content: '内容A' }],
  })
  source.revision = 42
  const doc = core.createBackupDocument(source, new Date('2026-12-26T06:00:00.000Z'))
  assert.equal(doc.format, 'dsh-prompt-vault-backup')
  assert.equal(doc.formatVersion, 1)
  assert.equal(doc.exportedAt, '2026-12-26T06:00:00.000Z')
  assert.equal('revision' in doc, false)
  assert.equal('version' in doc, false)
  const validated = core.validateBackupDocument(JSON.parse(JSON.stringify(doc)))
  assert.equal(validated.metadata.formatVersion, 1)
  assert.equal(validated.library.revision, 0)
  assert.deepEqual(validated.library.templates, doc.templates)
  source.templates[0].title = 'mutated'
  assert.notEqual(doc.templates[0].title, 'mutated')
})

test('backup validation checks format, version, timestamp, unknown categories and content', () => {
  const doc = core.createBackupDocument(core.createDefaultLibrary())
  assert.throws(() => core.validateBackupDocument({ ...doc, format: 'other' }), /format/)
  assert.throws(() => core.validateBackupDocument({ ...doc, formatVersion: '1' }), /formatVersion/)
  assert.throws(() => core.validateBackupDocument({ ...doc, formatVersion: 2 }), /不支持/)
  assert.throws(() => core.validateBackupDocument({ ...doc, formatVersion: 0 }), /正整数/)
  assert.throws(() => core.validateBackupDocument({ ...doc, exportedAt: 'yesterday' }), /exportedAt/)
  assert.throws(() => core.validateBackupDocument({ ...doc, templates: [...doc.templates, { id: 'tpl-x', title: 'x', content: 'x', categoryId: 'ghost' }] }), /不存在/)
  assert.throws(() => core.validateBackupDocument({ ...doc, templates: [{ id: 'bad id', title: '', content: '' }] }), /备份内容无效/)
})

test('merge adds missing data without overwriting local edits; same IDs and category names are preserved', () => {
  const current = core.normalizeLibrary({
    categories: [{ id: 'team', name: '我的团队', builtin: false }],
    templates: [{ id: 'tpl-existing', title: '本地已修改', content: '本地正文', categoryId: 'general', favorite: true }],
  })
  const incoming = core.normalizeLibrary({
    categories: [{ id: 'team-shared', name: '我的团队', builtin: false }, { id: 'fresh', name: '新分类', builtin: false }],
    templates: [
      { id: 'tpl-existing', title: '备份旧版', content: '备份正文', categoryId: 'general' },
      { id: 'tpl-new-team', title: '同名分类新模板', content: '新团队模板', categoryId: 'team-shared' },
      { id: 'tpl-new-fresh', title: '全新模板', content: '全新内容', categoryId: 'fresh', favorite: true },
    ],
  })
  const { library, report } = core.applyImportedLibrary(current, incoming, 'merge')
  assert.equal(report.mode, 'merge')
  assert.equal(report.templatesAdded, 2)
  assert.equal(report.templatesAlreadyPresent, 1)
  assert.deepEqual(report.addedTemplateTitles, ['同名分类新模板', '全新模板'])
  assert.equal(report.categoriesAdded, 1)
  assert.equal(report.categoriesAlreadyPresent, 2)
  assert.deepEqual(report.addedCategoryNames, ['新分类'])
  const existing = library.templates.find((item) => item.id === 'tpl-existing')
  assert.equal(existing.title, '本地已修改')
  assert.equal(existing.content, '本地正文')
  assert.equal(existing.favorite, true)
  assert.equal(library.templates.find((item) => item.id === 'tpl-new-team').categoryId, 'team')
  assert.equal(library.templates.find((item) => item.id === 'tpl-new-fresh').categoryId, 'fresh')
  assert.equal(report.categoryRemaps.length, 1)
  assert.equal(report.categoryRemaps[0].reason, 'matched-name')
  assert.equal(report.totalTemplates, 3)
})

test('replace restores the complete backup snapshot', () => {
  const current = core.normalizeLibrary({
    categories: [{ id: 'team', name: '团队', builtin: false }],
    templates: [{ id: 'tpl-existing', title: '本地模板', content: '本地正文' }],
  })
  const incoming = core.normalizeLibrary({
    categories: [],
    templates: [{ id: 'tpl-custom', title: '备份模板', content: '备份正文', categoryId: 'general' }],
  })
  const { library, report } = core.applyImportedLibrary(current, incoming, 'replace')
  assert.equal(report.mode, 'replace')
  assert.equal(report.templatesAdded, 1)
  assert.equal(report.categoriesAdded, 1)
  assert.equal(report.totalTemplates, 1)
  assert.equal(library.templates[0].id, 'tpl-custom')
  assert.equal(library.categories[0].id, 'general')
})

test('store seeds on first read, saves atomically and survives reopen', async () => {
  await withTempDir(async (dir) => {
    const file = join(dir, 'nested', 'library.json')
    const store = new LibraryStore(file, { lockWaitMs: 60 })
    const first = await store.read()
    assert.equal(first.revision, 0)
    assert.equal(first.templates.length, 38)
    const changed = { ...first, templates: [...first.templates, { id: 'tpl-mine', title: '我的模板', description: '', categoryId: 'general', tags: [], favorite: true, builtin: false, content: '你好\n世界' }] }
    const saved = await store.save(0, changed)
    assert.equal(saved.revision, 1)
    assert.equal(saved.templates.length, 39)
    const reopened = new LibraryStore(file)
    assert.deepEqual(await reopened.read(), saved)
    assert.deepEqual((await readdir(join(dir, 'nested'))).sort(), ['library.json'])
    JSON.parse(await readFile(file, 'utf8'))
  })
})

test('stale different saves conflict, identical retries are idempotent, and independent stores serialize', async () => {
  await withTempDir(async (dir) => {
    const file = join(dir, 'library.json')
    const a = new LibraryStore(file)
    const b = new LibraryStore(file)
    const base = await a.read()
    assert.equal((await b.read()).revision, 0)
    const draftA = { ...base, templates: [...base.templates, { id: 'tpl-a', title: 'A', content: 'A', categoryId: 'general' }] }
    const draftB = { ...base, templates: [...base.templates, { id: 'tpl-b', title: 'B', content: 'B', categoryId: 'general' }] }
    const results = await Promise.allSettled([a.save(0, draftA), b.save(0, draftB)])
    const winners = results.filter((result) => result.status === 'fulfilled')
    const losers = results.filter((result) => result.status === 'rejected')
    assert.equal(winners.length, 1)
    assert.equal(losers.length, 1)
    assert.ok(losers[0].reason instanceof LibraryConflictError)
    assert.equal(losers[0].reason.current.revision, 1)
    const onDisk = await a.read()
    assert.equal(onDisk.revision, 1)
    const winnerId = winners[0].value.templates.at(-1).id
    assert.equal(onDisk.templates.at(-1).id, winnerId)
    assert.equal(onDisk.templates.some((item) => item.id === (winnerId === 'tpl-a' ? 'tpl-b' : 'tpl-a')), false)
    const winnerDraft = winners[0].value
    const replay = await a.save(0, winnerDraft)
    assert.equal(replay.revision, 1)
    assert.equal((await a.read()).revision, 1)
    const loserStore = winnerId === 'tpl-a' ? b : a
    const loserId = winnerId === 'tpl-a' ? 'tpl-b' : 'tpl-a'
    const loserDraft = winnerId === 'tpl-a' ? draftB : draftA
    const loserItem = loserDraft.templates.find((item) => item.id === loserId)
    const refreshed = losers[0].reason.current
    const retried = await loserStore.save(refreshed.revision, { ...refreshed, templates: [...refreshed.templates, loserItem] })
    assert.equal(retried.revision, 2)
    assert.equal(retried.templates.some((item) => item.id === 'tpl-a'), true)
    assert.equal(retried.templates.some((item) => item.id === 'tpl-b'), true)
  })
})

test('unreadable library is never overwritten and invalid requests never write', async () => {
  await withTempDir(async (dir) => {
    const file = join(dir, 'library.json')
    await writeFile(file, '{broken', 'utf8')
    const store = new LibraryStore(file)
    await assert.rejects(store.read(), /不是有效的 JSON/)
    await assert.rejects(store.save(0, core.createDefaultLibrary()), /不是有效的 JSON/)
    assert.equal(await readFile(file, 'utf8'), '{broken')
    await writeFile(file, JSON.stringify(core.createDefaultLibrary()), 'utf8')
    const valid = await store.read()
    assert.equal(valid.templates.length, 38)
    const before = await readFile(file, 'utf8')
    await assert.rejects(store.save(0, { categories: [], templates: [{ id: 'tpl-bad', title: '', content: '' }] }), (error) => error.name === 'LibraryValidationError' && error.code === 'invalid-library')
    assert.equal(await readFile(file, 'utf8'), before)
  })
})

test('fresh lock returns busy without stealing it; own writes leave no lock behind', async () => {
  await withTempDir(async (dir) => {
    const file = join(dir, 'library.json')
    const store = new LibraryStore(file, { lockWaitMs: 60 })
    await store.read()
    await mkdir(store.lockDir)
    await writeFile(join(store.lockDir, 'owner.json'), JSON.stringify({ token: 'another-live-window', pid: 1234, createdAt: Date.now() }))
    await assert.rejects(store.save(0, core.createDefaultLibrary()), /正在写入/)
    assert.equal((await readdir(dir)).includes('library.json.lock'), true)
    await rm(store.lockDir, { recursive: true })
    const saved = await store.save(0, core.createDefaultLibrary())
    assert.equal(saved.revision, 1)
    assert.deepEqual((await readdir(dir)).sort(), ['library.json'])
  })
})

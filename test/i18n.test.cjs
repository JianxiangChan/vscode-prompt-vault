const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtemp, rm, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { localeFromLanguage, localizeCategoryName, getHostCopy, getWebviewCopy } = require('../dist/i18n.js')
const core = require('../dist/core.js')
const { LibraryStore, LibraryBusyError, LibraryConflictError } = require('../dist/store.js')

const root = resolve(__dirname, '..')
const hasHan = (text) => /\p{Script=Han}/u.test(text)

test('display language follows VS Code Simplified Chinese locales and otherwise falls back to English', () => {
  for (const language of ['zh-cn', 'zh-CN', 'zh-hans', 'zh-Hans-CN', 'zh-sg', 'zh_cn']) {
    assert.equal(localeFromLanguage(language), 'zh-CN', language)
  }
  for (const language of ['en', 'en-US', 'fr', 'ja', 'zh-tw', 'zh-Hant', '', undefined]) {
    assert.equal(localeFromLanguage(language), 'en', String(language))
  }
})

test('host messages are complete in Chinese and English', () => {
  const zh = getHostCopy('zh-CN')
  const en = getHostCopy('en')
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
  for (const key of Object.keys(zh)) {
    assert.equal(typeof en[key], typeof zh[key], key)
    if (typeof zh[key] === 'function') {
      assert.notEqual(zh[key]('Detail'), en[key]('Detail'), `${key} zh should be localized`)
      assert.ok(en[key]('Detail').includes('Detail'), `${key} en interpolation`)
      assert.equal(hasHan(en[key]('Detail')), false, `${key} en must be English`)
    } else {
      assert.notEqual(zh[key], en[key], `${key} zh should be localized`)
      assert.equal(hasHan(en[key]), false, `${key} en must be English`)
    }
  }
  assert.equal(en.editorRejected, 'The editor rejected this insertion. The document may be read-only.')
  assert.equal(zh.exportSaveLabel, '导出备份')
})

test('webview catalog has matching keys and English has no untranslated Chinese', () => {
  const zh = getWebviewCopy('zh-CN')
  const en = getWebviewCopy('en')
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
  assert.ok(Object.keys(en).length > 100, 'catalog covers the complete UI')
  for (const key of Object.keys(zh)) {
    assert.equal(typeof en[key], typeof zh[key], key)
    if (typeof zh[key] === 'function') {
      const zhText = zh[key](2, 3, 4, 5)
      const enText = en[key](2, 3, 4, 5)
      assert.notEqual(zhText, enText, `${key} zh should be localized`)
      assert.equal(hasHan(enText), false, `${key} en: ${enText}`)
    } else {
      assert.notEqual(zh[key], en[key], `${key} zh should be localized`)
      assert.equal(hasHan(en[key]), false, `${key} en: ${en[key]}`)
    }
  }
  assert.equal(en.insertIntoEditor, 'Insert into editor')
  assert.equal(zh.insertIntoEditor, '插入到编辑器')
  assert.equal(en.templateCount(1), '1 template')
  assert.equal(en.templateCount(38), '38 templates')
  assert.equal(en.mergedBackup(3, 1, 39), 'Merged backup: added 3 templates and 1 category; kept 39 existing templates.')
  assert.equal(zh.charactersCount(165), '165 字符')
})

test('built-in category labels localize for display without changing stored names or custom labels', () => {
  const builtin = { id: 'dev', name: '编程开发', builtin: true }
  assert.equal(localizeCategoryName(builtin, 'en'), 'Development')
  assert.equal(localizeCategoryName(builtin, 'zh-CN'), '编程开发')
  const custom = { id: 'custom-team', name: '团队协作', builtin: false }
  assert.equal(localizeCategoryName(custom, 'en'), '团队协作')
  assert.equal(localizeCategoryName(custom, 'zh-CN'), '团队协作')
})

test('manifest placeholders match both English default and Simplified Chinese NLS files', () => {
  const pkg = require('../package.json')
  const source = JSON.stringify(pkg)
  const placeholders = [...new Set([...source.matchAll(/%([A-Za-z0-9_.-]+)%/g)].map((match) => match[1]))].sort()
  const en = require('../package.nls.json')
  const zh = require('../package.nls.zh-cn.json')
  assert.deepEqual(Object.keys(en).sort(), placeholders)
  assert.deepEqual(Object.keys(zh).sort(), placeholders)
  for (const key of placeholders) {
    assert.ok(en[key].length > 0, `English ${key}`)
    assert.ok(zh[key].length > 0, `Chinese ${key}`)
    assert.equal(hasHan(en[key]), false, `English ${key} must not contain Chinese`)
    assert.ok(hasHan(zh[key]), `Chinese ${key} should be localized`)
  }
  assert.match(en.displayName, /Local Prompt Template Library/)
  assert.equal(zh.displayName, 'Prompt Vault — 本地提示词模板库')
})

test('backup validation and store errors honor English while default API stays compatible', async () => {
  assert.throws(() => core.validateBackupDocument({}, 'en'), /not a Prompt Vault backup/)
  assert.throws(() => core.validateBackupDocument({ format: core.BACKUP_FORMAT, formatVersion: 9 }, 'en'), /Unsupported backup version 9/)
  assert.throws(() => core.validateBackupDocument({}, 'zh-CN'), /不是 Prompt Vault 备份/)
  assert.match(new LibraryBusyError('en').message, /being saved/)
  assert.match(new LibraryBusyError().message, /正在写入/)
  assert.match(new LibraryConflictError(core.createDefaultLibrary(), 'en').message, /another window/)

  const directory = await mkdtemp(join(tmpdir(), 'prompt-vault-i18n-'))
  try {
    const file = join(directory, 'library.json')
    await writeFile(file, '{not json', 'utf8')
    await assert.rejects(new LibraryStore(file, { locale: 'en' }).read(), /not valid JSON\. The original file was left untouched/)
    await assert.rejects(new LibraryStore(file, { locale: 'zh-CN' }).read(), /不是有效的 JSON/)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

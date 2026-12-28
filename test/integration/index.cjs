const assert = require('node:assert/strict')
const { appendFileSync } = require('node:fs')
const { join } = require('node:path')
const vscode = require('vscode')

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const resultLog = join(__dirname, '..', '..', 'integration-result.log')
const record = (line) => appendFileSync(resultLog, `${new Date().toISOString()} ${line}\n`, 'utf8')

exports.run = async function run() {
  record('test suite started')
  try {
  const extension = vscode.extensions.getExtension('jianxiangchan.prompt-vault-vscode')
  assert.ok(extension, 'extension should be present in the development host')
  const api = await extension.activate()
  record('extension activated')
  assert.equal(extension.isActive, true)
  assert.ok(api && api.store && api.provider, 'activate should return its store/provider API')

  const commands = await vscode.commands.getCommands(true)
  assert.ok(commands.includes('promptVault.openSidebar'))
  assert.ok(commands.includes('promptVault.quickInsert'))
  await vscode.commands.executeCommand('promptVault.openSidebar')
  await sleep(800)
  const webview = api.provider.view && api.provider.view.webview
  assert.ok(webview, 'opening the Command Palette entry should resolve the sidebar Webview')
  assert.ok(webview.options.enableScripts, 'sidebar must allow its bundled script')
  assert.match(webview.html, /Content-Security-Policy/)
  assert.match(webview.html, /script-src 'nonce-/)
  assert.match(webview.html, /webview\.js/)
  assert.match(webview.html, /webview\.css/)
  const expectedLocale = /^zh[-_](?:cn|hans|sg)(?:[-_]|$)/iu.test(vscode.env.language) ? 'zh-CN' : 'en'
  if (process.env.PROMPT_VAULT_EXPECT_LOCALE) {
    assert.equal(expectedLocale, process.env.PROMPT_VAULT_EXPECT_LOCALE, `VS Code display language should resolve to ${process.env.PROMPT_VAULT_EXPECT_LOCALE}`)
  }
  assert.match(webview.html, new RegExp(`<html lang="${expectedLocale}">`), 'webview language should follow vscode.env.language')
  await assert.rejects(
    api.provider.insertTemplate('__missing__'),
    (error) => error.message === (expectedLocale === 'zh-CN'
      ? '找不到该模板，可能已在其他窗口删除。'
      : 'That template could not be found. It may have been deleted in another window.'),
    'host errors should follow the VS Code display language',
  )
  record(`locale verified: ${vscode.env.language} -> ${expectedLocale}`)
  record('sidebar webview resolved with CSP and bundled assets')

  const library = await api.store.read()
  assert.equal(library.revision, 0)
  assert.equal(library.templates.length, 38)
  assert.equal(library.categories.length, 8)
  assert.equal(library.templates.filter((item) => item.categoryId === 'poteto').length, 16)
  assert.ok(api.store.file.includes('globalStorage'), 'storage should be inside the isolated VS Code user-data directory')

  await vscode.commands.executeCommand('workbench.action.files.newUntitledFile')
  await sleep(500)
  let editor = vscode.window.activeTextEditor
  assert.ok(editor, 'an untitled text editor should be active')
  const template = library.templates.find((item) => item.id === 'builtin-dev-code-review')
  assert.equal(editor.document.eol, vscode.EndOfLine.CRLF, 'Windows untitled editor uses CRLF')
  const insertedText = template.content.replace(/\n/g, '\r\n')
  const original = '😀 前缀 TAIL  另一段'
  await editor.edit((builder) => builder.insert(new vscode.Position(0, 0), original))

  const tailOffset = original.indexOf('TAIL')
  const tailPosition = editor.document.positionAt(tailOffset)
  editor.selection = new vscode.Selection(tailPosition, tailPosition)
  const inserted = await api.provider.insertTemplate(template.id)
  record('caret insertion call returned')
  assert.deepEqual(inserted, { title: template.title, mode: 'inserted' })
  assert.equal(editor.document.getText(), `😀 前缀 ${insertedText}TAIL  另一段`)
  assert.equal(editor.document.offsetAt(editor.selection.active), tailOffset + insertedText.length)
  assert.equal(editor.selection.isEmpty, true)

  await vscode.commands.executeCommand('undo')
  await sleep(400)
  assert.equal(editor.document.getText(), original, 'insert should be one independent undo step')

  const start = original.indexOf('前缀')
  const end = start + '前缀'.length
  editor.selection = new vscode.Selection(editor.document.positionAt(start), editor.document.positionAt(end))
  const replaced = await api.provider.insertTemplate(template.id)
  record('selection replacement call returned')
  assert.deepEqual(replaced, { title: template.title, mode: 'replaced' })
  assert.equal(editor.document.getText(), `😀 ${insertedText} TAIL  另一段`)
  assert.equal(editor.document.offsetAt(editor.selection.active), start + insertedText.length)

  await vscode.commands.executeCommand('undo')
  await sleep(300)
  assert.equal(editor.document.getText(), original)
  await vscode.commands.executeCommand('workbench.action.files.revert')
  await sleep(250)
  await vscode.commands.executeCommand('workbench.action.closeActiveEditor')
  await sleep(250)
  record('all integration assertions passed')
  } catch (error) {
    record(`FAILED ${error && error.stack ? error.stack : String(error)}`)
    throw error
  }
}

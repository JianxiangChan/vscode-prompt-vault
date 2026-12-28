// Extension-host side of the isolated, temporary screenshot staging harness.
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const vscode = require('vscode')

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

exports.run = async function run() {
  const workspace = process.env.PROMPT_VAULT_SHOWCASE_WORKSPACE
  const control = process.env.PROMPT_VAULT_SHOWCASE_CONTROL
  if (!workspace || !control) throw new Error('showcase environment is missing')
  const readyPath = join(control, 'ready.json')
  const stopPath = join(control, 'stop')
  const ackPath = join(control, 'ack.json')
  const status = (phase, extra = {}) => writeFileSync(readyPath, JSON.stringify({ phase, updatedAt: new Date().toISOString(), ...extra }, null, 2))
  try {
    const extension = vscode.extensions.getExtension('jianxiangchan.prompt-vault-vscode')
    if (!extension) throw new Error('development extension was not found')
    const api = await extension.activate()
    const library = await api.store.read()
    if (library.revision !== 0 || library.templates.length !== 38 || library.templates.some((template) => !template.builtin)) {
      throw new Error('showcase requires a fresh built-in-only library')
    }
    const document = await vscode.workspace.openTextDocument(vscode.Uri.file(join(workspace, 'review-notes.md')))
    const editor = await vscode.window.showTextDocument(document, { preview: false, viewColumn: vscode.ViewColumn.One })
    // Stage the cursor at the end of the draft, where the author is ready to add the next instruction.
    const end = document.positionAt(document.getText().length)
    editor.selection = new vscode.Selection(end, end)
    editor.revealRange(new vscode.Range(end, end), vscode.TextEditorRevealType.Default)
    await vscode.commands.executeCommand('promptVault.openSidebar')
    await sleep(1200)
    status('ready', { storage: api.store.file, templates: library.templates.length, workspace })

    let lastAck = ''
    while (!existsSync(stopPath)) {
      const commandPath = join(control, 'command.json')
      if (existsSync(commandPath)) {
        const raw = readFileSync(commandPath, 'utf8')
        if (raw && raw !== lastAck) {
          lastAck = raw
          try {
            const command = JSON.parse(raw)
            if (command.action === 'insert') {
              const result = await api.provider.insertTemplate(command.id || 'builtin-dev-code-review')
              writeFileSync(ackPath, JSON.stringify({ ok: true, result, length: vscode.window.activeTextEditor?.document.getText().length }))
              status('inserted', { result })
            } else if (command.action === 'undo') {
              await vscode.commands.executeCommand('undo')
              await sleep(300)
              writeFileSync(ackPath, JSON.stringify({ ok: true, action: 'undo' }))
            } else if (command.action === 'command') {
              const times = Math.max(1, Math.min(100, Number(command.times) || 1))
              for (let index = 0; index < times; index += 1) {
                await vscode.commands.executeCommand(command.id)
                await sleep(80)
              }
              await sleep(500)
              writeFileSync(ackPath, JSON.stringify({ ok: true, action: 'command', id: command.id, times }))
            } else {
              writeFileSync(ackPath, JSON.stringify({ ok: false, error: `unknown action: ${command.action}` }))
            }
          } catch (error) {
            writeFileSync(ackPath, JSON.stringify({ ok: false, error: String(error && error.stack ? error.stack : error) }))
          }
        }
      }
      await sleep(150)
    }
    status('stopped')
  } catch (error) {
    try {
      mkdirSync(control, { recursive: true })
      status('failed', { error: String(error && error.stack ? error.stack : error) })
    } catch {}
    throw error
  }
}

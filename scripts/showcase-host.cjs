// Launches an isolated VS Code instance with the default Prompt Vault library
// for capturing genuine product screenshots. Stop it by creating the stop file
// inside %TEMP%/prompt-vault-showcase-control.
const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { runTests } = require('@vscode/test-electron')

async function main() {
  const root = resolve(__dirname, '..')
  const executable = join(process.env.LOCALAPPDATA, 'Programs', 'Microsoft VS Code', 'Code.exe')
  delete process.env.ELECTRON_RUN_AS_NODE

  const temp = mkdtempSync(join(tmpdir(), 'prompt-vault-showcase-host-'))
  const userData = join(temp, 'user-data')
  const extensionsDir = join(temp, 'extensions')
  const workspace = join(temp, 'prompt-vault-demo')
  const control = join(tmpdir(), 'prompt-vault-showcase-control')
  for (const directory of [join(userData, 'User'), extensionsDir, workspace]) mkdirSync(directory, { recursive: true })
  rmSync(control, { recursive: true, force: true })
  mkdirSync(control, { recursive: true })

  writeFileSync(join(userData, 'User', 'settings.json'), JSON.stringify({
    'workbench.colorTheme': 'Default Dark Modern',
    'workbench.startupEditor': 'none',
    'workbench.secondarySideBar.defaultVisibility': 'hidden',
    'workbench.activityBar.location': 'default',
    'workbench.layoutControl.enabled': false,
    'workbench.tips.enabled': false,
    'window.commandCenter': false,
    'window.title': '${dirty}${activeEditorShort}${separator}Prompt Vault',
    'window.zoomLevel': 0,
    'chat.disableAIFeatures': true,
    'chat.commandCenter.enabled': false,
    'editor.minimap.enabled': false,
    'breadcrumbs.enabled': false,
    'editor.fontSize': 15,
    'editor.lineHeight': 24,
    'editor.wordWrap': 'on',
    'editor.fontFamily': "'Cascadia Code', Consolas, 'Courier New', monospace",
    'telemetry.telemetryLevel': 'off',
    'update.mode': 'none',
  }, null, 2))

  writeFileSync(join(workspace, 'review-notes.md'), [
    '# 支付接口限流 · 设计草稿',
    '',
    '## 背景',
    '订单服务调用第三方支付接口，高峰期偶尔返回 `429 Too Many Requests`。',
    '',
    '## 目标',
    '- 同一用户每秒最多 5 次请求，突发流量允许短暂排队。',
    '- 被限流时返回清晰的错误信息与重试时间。',
    '- 重试使用指数退避和随机抖动，避免击穿下游服务。',
    '',
    '## 下一步',
    '把评审要点整理成反馈，交给负责实现的同事。',
    '',
  ].join('\r\n'))

  process.env.PROMPT_VAULT_SHOWCASE_WORKSPACE = workspace
  process.env.PROMPT_VAULT_SHOWCASE_CONTROL = control

  try {
    await runTests({
      vscodeExecutablePath: executable,
      extensionDevelopmentPath: root,
      extensionTestsPath: join(root, 'test', 'showcase', 'index.cjs'),
      launchArgs: [
        `--user-data-dir=${userData}`,
        `--extensions-dir=${extensionsDir}`,
        '--disable-workspace-trust',
        '--disable-updates',
        '--disable-telemetry',
        '--disable-gpu',
        '--skip-welcome',
        '--skip-release-notes',
        '--locale=en',
        workspace,
      ],
    })
  } finally {
    rmSync(temp, { recursive: true, force: true })
    rmSync(control, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

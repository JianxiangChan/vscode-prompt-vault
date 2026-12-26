const { mkdtemp, rm, mkdir } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { runTests } = require('@vscode/test-electron')

async function main() {
  const root = resolve(__dirname, '..')
  const vscodeExecutablePath = join(process.env.LOCALAPPDATA, 'Programs', 'Microsoft VS Code', 'Code.exe')
  // DSH sets this for its own Electron helper process. VS Code must start as a
  // normal GUI application here, not as a plain Node executable.
  delete process.env.ELECTRON_RUN_AS_NODE
  const temp = await mkdtemp(join(tmpdir(), 'prompt-vault-vscode-e2e-'))
  const userData = join(temp, 'user-data')
  const extensionsDir = join(temp, 'extensions')
  await mkdir(userData)
  await mkdir(extensionsDir)
  try {
    await runTests({
      vscodeExecutablePath,
      extensionDevelopmentPath: root,
      extensionTestsPath: join(root, 'test', 'integration', 'index.cjs'),
      launchArgs: [
        `--user-data-dir=${userData}`,
        `--extensions-dir=${extensionsDir}`,
        '--disable-extensions',
        '--disable-workspace-trust',
        '--disable-updates',
        '--disable-telemetry',
        '--disable-gpu',
        '--skip-welcome',
        '--skip-release-notes',
      ],
    })
    console.log('VS Code integration tests passed.')
  } finally {
    await rm(temp, { recursive: true, force: true }).catch(() => {})
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

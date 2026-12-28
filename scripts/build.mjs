import { build } from 'esbuild'

const common = {
  bundle: true,
  logLevel: 'info',
  sourcemap: false,
}

await Promise.all([
  build({
    ...common,
    entryPoints: ['src/extension.ts'],
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    external: ['vscode'],
    outfile: 'dist/extension.js',
  }),
  build({
    ...common,
    entryPoints: ['src/core/index.ts'],
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    outfile: 'dist/core.js',
  }),
  build({
    ...common,
    entryPoints: ['src/store.ts'],
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    outfile: 'dist/store.js',
  }),
  build({
    ...common,
    entryPoints: ['src/webview/main.tsx'],
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    jsx: 'automatic',
    minify: true,
    outfile: 'dist/webview.js',
  }),
  build({
    ...common,
    entryPoints: ['scripts/i18n-entry.ts'],
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    outfile: 'dist/i18n.js',
  }),
])

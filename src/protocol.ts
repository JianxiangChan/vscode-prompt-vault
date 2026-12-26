import type { ImportMode, ImportReport, ImportPreviewSummary, Library, LibrarySkeleton } from './core/types'

export type WebviewRequest =
  | { id: number; type: 'getState' }
  | { id: number; type: 'saveLibrary'; payload: { expectedRevision: number; library: LibrarySkeleton } }
  | { id: number; type: 'insertTemplate'; payload: { templateId: string } }
  | { id: number; type: 'copyTemplate'; payload: { templateId: string } }
  | { id: number; type: 'exportBackup' }
  | { id: number; type: 'pickImport' }
  | { id: number; type: 'confirmImport'; payload: { token: string; mode: ImportMode } }

export interface StateResponse {
  library: Library
  storagePath: string
}

export interface SaveResponse {
  status: 'saved' | 'conflict'
  library: Library
}

export interface InsertResponse {
  title: string
  mode: 'inserted' | 'replaced'
}

export interface ExportResponse {
  canceled: boolean
  fileName?: string
  templates?: number
  categories?: number
}

export interface PickImportResponse {
  canceled?: boolean
  token?: string
  fileName?: string
  summary?: ImportPreviewSummary
}

export interface ConfirmImportResponse {
  status: 'imported' | 'conflict' | 'stale'
  library: Library
  mode?: ImportMode
  report?: ImportReport
}

export interface HostError {
  code?: string
  message: string
}

export type HostResponse =
  | { id: number; ok: true; data: unknown }
  | { id: number; ok: false; error: HostError }

import { STORAGE_KEYS, namespacedKey } from './storage'

const APP = 'ajurrumiyyah-study'

export function exportBackup(): string {
  const data: Record<string, unknown> = {}
  for (const key of Object.values(STORAGE_KEYS)) {
    const raw = window.localStorage.getItem(namespacedKey(key))
    if (raw) data[key] = JSON.parse(raw)
  }
  return JSON.stringify({ app: APP, exportedAt: new Date().toISOString(), data }, null, 2)
}

/** Replaces all study data. Throws, without changing anything, if the file is not one of our backups. */
export function importBackup(text: string): void {
  let parsed: { app?: unknown; data?: unknown }
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('That file is not a backup from this app.')
  }
  const data = parsed?.data
  if (parsed?.app !== APP || typeof data !== 'object' || data === null) {
    throw new Error('That file is not a backup from this app.')
  }
  const entries = Object.values(STORAGE_KEYS).map((key) => [key, (data as Record<string, unknown>)[key]] as const)
  for (const [, value] of entries) {
    const state = (value as { state?: unknown } | undefined)?.state
    if (value !== undefined && (typeof state !== 'object' || state === null)) throw new Error('That backup is damaged.')
  }
  for (const [key, value] of entries) {
    if (value === undefined) window.localStorage.removeItem(namespacedKey(key))
    else window.localStorage.setItem(namespacedKey(key), JSON.stringify(value))
  }
}

export function clearAllData(): void {
  for (const key of Object.values(STORAGE_KEYS)) window.localStorage.removeItem(namespacedKey(key))
}

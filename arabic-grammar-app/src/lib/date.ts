/** Local calendar days, so "today" matches the student's own clock. */
export function dateKey(d: Date = new Date()): string {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}

export function daysBetween(aKey: string, bKey: string): number {
  return Math.round((Date.parse(`${bKey}T00:00:00Z`) - Date.parse(`${aKey}T00:00:00Z`)) / 86_400_000)
}

/** Midnight at the start of the local day `days` after `from`. */
export function startOfDay(from: Date, days = 0): Date {
  return new Date(from.getFullYear(), from.getMonth(), from.getDate() + days)
}

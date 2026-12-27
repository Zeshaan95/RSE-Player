import { useState, type ChangeEvent } from 'react'
import { ReviewSizeFields } from '@/components/ReviewSizeFields'
import { PageHeader } from '@/components/ui'
import { clearAllData, exportBackup, importBackup } from '@/lib/backup'
import { dateKey } from '@/lib/date'
import { useProgressStore } from '@/store/progressStore'
import { useSettingsStore, type Theme } from '@/store/settingsStore'

const THEMES: [Theme, string][] = [
  ['light', 'Light'],
  ['dark', 'Dark'],
  ['system', 'Same as my device'],
]

function downloadBackup() {
  const url = URL.createObjectURL(new Blob([exportBackup()], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `ajurrumiyyah-backup-${dateKey()}.json`
  link.click()
  URL.revokeObjectURL(url)
}

export function SettingsPage() {
  const goal = useProgressStore((s) => s.dailyGoalMinutes)
  const setDailyGoal = useProgressStore((s) => s.setDailyGoal)
  const { theme, setTheme } = useSettingsStore()
  const [goalText, setGoalText] = useState(String(goal))
  const [error, setError] = useState('')

  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !window.confirm('Replace all study data on this device with this backup?')) return
    try {
      importBackup(await file.text())
      window.location.assign('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The backup could not be read.')
    }
  }

  const reset = () => {
    if (!window.confirm('Delete all your progress on this device? This cannot be undone.')) return
    clearAllData()
    window.location.assign('/')
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Settings" />

      <section className="card flex flex-col gap-3">
        <h2 className="font-medium">Daily goal</h2>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="number"
            inputMode="numeric"
            min={5}
            max={600}
            value={goalText}
            onChange={(e) => setGoalText(e.target.value)}
            onBlur={() => {
              setDailyGoal(Number(goalText))
              setGoalText(String(useProgressStore.getState().dailyGoalMinutes))
            }}
            className="field w-24 p-2 text-center tabular-nums"
          />
          minutes a day
        </label>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-medium">Size of a review session</h2>
        <ReviewSizeFields />
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-medium">Appearance</h2>
        <div role="group" aria-label="Theme" className="flex flex-wrap gap-2">
          {THEMES.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={theme === value} onClick={() => setTheme(value)} className={theme === value ? 'btn-primary' : 'btn-secondary'}>
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-medium">Your data</h2>
        <p className="max-w-prose text-sm text-soft">
          Your progress is stored only in this browser. Clearing your browser data deletes it, and other devices cannot see it. Save a backup now and then, or
          to move to another device.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={downloadBackup} className="btn-primary">
            Save a backup
          </button>
          <label className="btn-secondary cursor-pointer focus-within:outline-2 focus-within:outline-accent">
            Restore a backup
            <input type="file" accept="application/json,.json" onChange={restore} className="sr-only" />
          </label>
        </div>
        {error && (
          <p role="alert" className="text-sm text-bad">
            {error}
          </p>
        )}
        <button type="button" onClick={reset} className="self-start text-sm text-bad underline">
          Delete all my progress
        </button>
      </section>
    </div>
  )
}

import { useSettingsStore, type ReviewSessionSizes } from '@/store/settingsStore'

const BUCKETS: [keyof ReviewSessionSizes, string][] = [
  ['memorisation', 'Matn passages'],
  ['grammar', 'Grammar questions'],
  ['irab', 'Iʿrāb questions'],
  ['verbs', 'Verbs'],
]

export function ReviewSizeFields({ due }: { due?: Record<keyof ReviewSessionSizes, number> }) {
  const sizes = useSettingsStore((s) => s.reviewSessionSizes)
  const setReviewSize = useSettingsStore((s) => s.setReviewSize)
  return (
    <div className="flex flex-col gap-3">
      {BUCKETS.map(([key, label]) => (
        <label key={key} className="flex items-center justify-between gap-3 text-sm">
          <span>
            {label}
            {due && <span className="text-soft"> ({due[key]} due)</span>}
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={50}
            value={sizes[key]}
            onChange={(e) => setReviewSize(key, Number(e.target.value))}
            className="field w-20 p-2 text-center tabular-nums"
          />
        </label>
      ))}
    </div>
  )
}

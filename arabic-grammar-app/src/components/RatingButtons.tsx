import { describeInterval } from '@/lib/srs'
import type { ConfidenceRating, ReviewItem } from '@/types'

const RATINGS: ConfidenceRating[] = ['again', 'difficult', 'good', 'easy']

export function RatingButtons({
  item,
  labels,
  allowed,
  hidden = [],
  onRate,
}: {
  /** The item as it was when the question was asked, so the intervals shown match what happens. */
  item: ReviewItem
  labels: Record<ConfidenceRating, string>
  allowed: ConfidenceRating[]
  hidden?: ConfidenceRating[]
  onRate: (rating: ConfidenceRating) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {RATINGS.filter((r) => !hidden.includes(r)).map((r) => (
        <button key={r} type="button" disabled={!allowed.includes(r)} onClick={() => onRate(r)} className="btn-secondary flex-col gap-0 py-2">
          {labels[r]}
          <span className="text-xs font-normal text-soft">{describeInterval(item, r)}</span>
        </button>
      ))}
    </div>
  )
}

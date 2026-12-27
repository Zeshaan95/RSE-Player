import type { ConfidenceRating, MasteryStatus, ReviewItem, ReviewItemType } from '@/types'
import { startOfDay } from './date'

/** Review intervals in days. Each success moves an item up this ladder. */
export const LADDER_DAYS = [1, 3, 7, 14, 30, 60, 90] as const

export const MASTERY_INTERVAL_DAYS = 30
export const MASTERY_SUCCESSES = 3
const MAX_INTERVAL_DAYS = 180
const AGAIN_MINUTES = 10
/** An item forgotten this often is treated as difficult until it is mastered. */
export const DIFFICULT_LAPSES = 2

export function createReviewItem(
  itemType: ReviewItemType,
  refId: string,
  lessonId: string,
  chapterId: string,
  now: Date = new Date(),
  dueAt: Date = now,
): ReviewItem {
  return {
    id: `${itemType}:${refId}`,
    itemType,
    refId,
    lessonId,
    chapterId,
    status: 'new',
    repetitions: 0,
    lapses: 0,
    easeFactor: 2.5,
    intervalDays: 0,
    dueAt: dueAt.toISOString(),
    createdAt: now.toISOString(),
  }
}

/** Highest ladder rung at or below the interval, or -1 when it is not on the ladder. */
function rungOf(intervalDays: number): number {
  return LADDER_DAYS.findLastIndex((d) => d <= intervalDays)
}

function nextInterval(item: ReviewItem, rating: ConfidenceRating, ease: number): number {
  if (rating === 'again') return 0

  // First ever rating: difficult 1 day, good 3 days, easy 7 days.
  if (!item.lastReviewedAt) return { difficult: 1, good: 3, easy: 7 }[rating]

  const rung = rungOf(item.intervalDays)
  if (rating === 'difficult') return LADDER_DAYS[Math.max(0, rung - 1)]

  // An item that keeps being forgotten climbs one step at a time, even on "easy".
  const steps = rating === 'easy' && item.lapses < DIFFICULT_LAPSES ? 2 : 1
  const target = rung + steps
  if (target < LADDER_DAYS.length) return LADDER_DAYS[target]
  return Math.min(MAX_INTERVAL_DAYS, Math.max(90, Math.round(item.intervalDays * Math.min(ease, 2))))
}

function nextStatus(item: ReviewItem, rating: ConfidenceRating, repetitions: number, interval: number): MasteryStatus {
  if (rating === 'again') {
    const wasLearned = item.status === 'review' || item.status === 'mastered' || item.status === 'needs_review'
    return wasLearned ? 'needs_review' : 'learning'
  }
  if (interval >= MASTERY_INTERVAL_DAYS && repetitions >= MASTERY_SUCCESSES) return 'mastered'
  if (repetitions >= 2) return 'review'
  return item.status === 'needs_review' ? 'needs_review' : 'learning'
}

const EASE_CHANGE: Record<ConfidenceRating, number> = { again: -0.2, difficult: -0.15, good: 0.02, easy: 0.1 }

export function scheduleReview(item: ReviewItem, rating: ConfidenceRating, now: Date = new Date()): ReviewItem {
  const easeFactor = Math.min(3, Math.max(1.3, item.easeFactor + EASE_CHANGE[rating]))
  const intervalDays = nextInterval(item, rating, easeFactor)
  const repetitions = rating === 'again' ? 0 : item.repetitions + 1
  const dueAt = rating === 'again' ? new Date(now.getTime() + AGAIN_MINUTES * 60_000) : startOfDay(now, intervalDays)
  return {
    ...item,
    easeFactor,
    intervalDays,
    repetitions,
    lapses: item.lapses + (rating === 'again' ? 1 : 0),
    status: nextStatus(item, rating, repetitions, intervalDays),
    dueAt: dueAt.toISOString(),
    lastReviewedAt: now.toISOString(),
    lastConfidence: rating,
  }
}

/** What the student will see on a rating button. */
export function describeInterval(item: ReviewItem, rating: ConfidenceRating): string {
  const days = scheduleReview(item, rating).intervalDays
  return days === 0 ? 'again today' : days === 1 ? '1 day' : `${days} days`
}

/** The student sets a passage's status by hand. The schedule has to follow, or the label means nothing. */
export function applyManualStatus(
  item: ReviewItem,
  status: 'mastered' | 'learning' | 'needs_review',
  now: Date = new Date(),
): ReviewItem {
  const intervalDays = status === 'mastered' ? Math.max(14, item.intervalDays) : status === 'learning' ? 1 : 0
  return {
    ...item,
    status,
    intervalDays,
    repetitions: status === 'mastered' ? item.repetitions : 0,
    dueAt: (intervalDays ? startOfDay(now, intervalDays) : now).toISOString(),
    lastReviewedAt: now.toISOString(),
  }
}

export const isDue = (item: ReviewItem, now: Date = new Date()) => Date.parse(item.dueAt) <= now.getTime()

export type SupportLevel = 'extra' | 'normal' | 'none'

/** Struggling items get hints and re-teaching; well-known items get no help. */
export function supportLevel(item: ReviewItem | undefined): SupportLevel {
  if (!item) return 'normal'
  if (item.status === 'needs_review' || (item.lapses >= DIFFICULT_LAPSES && item.status !== 'mastered')) return 'extra'
  return item.repetitions >= 3 ? 'none' : 'normal'
}

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AnswerLogEntry, ConfidenceRating, Lesson, ReviewItem, ReviewItemType } from '@/types'
import { buildCard, lessonItems } from '@/lib/cards'
import { startOfDay } from '@/lib/date'
import { MASTERY_INTERVAL_DAYS, applyManualStatus, createReviewItem, scheduleReview } from '@/lib/srs'
import { STORAGE_KEYS, persistStorage } from '@/lib/storage'

const MAX_LOG = 1000

export interface ItemRef {
  itemType: ReviewItemType
  refId: string
  lessonId: string
  chapterId: string
}

interface ReviewState {
  items: Record<string, ReviewItem>
  answerLog: AnswerLogEntry[]
  /** Puts a studied lesson into the review schedule, starting tomorrow. */
  introduceLesson: (lesson: Lesson, now?: Date) => void
  rate: (ref: ItemRef, rating: ConfidenceRating, userAnswer?: string, now?: Date) => ReviewItem
  setStatus: (ref: ItemRef, status: 'mastered' | 'learning' | 'needs_review', now?: Date) => void
}

export const itemId = (ref: Pick<ItemRef, 'itemType' | 'refId'>) => `${ref.itemType}:${ref.refId}`

const newItem = (r: ItemRef, now: Date, due = now) => createReviewItem(r.itemType, r.refId, r.lessonId, r.chapterId, now, due)

/**
 * Version 0 scheduled the whole book on the first visit, tracked iʿrāb by
 * sentence, and called an item mastered after one "easy". Keep real answers only.
 */
export function migrateReviewState(old: { items?: Record<string, ReviewItem> }) {
  const items: Record<string, ReviewItem> = {}
  for (const item of Object.values(old.items ?? {})) {
    if (!item.lastReviewedAt || item.itemType === 'irab' || !buildCard(item.itemType, item.refId)) continue
    const overrated = item.status === 'mastered' && item.intervalDays < MASTERY_INTERVAL_DAYS
    items[item.id] = { ...item, status: overrated ? 'review' : item.status }
  }
  return { items, answerLog: [] }
}

export const useReviewStore = create<ReviewState>()(
  persist(
    (set, get) => ({
      items: {},
      answerLog: [],

      introduceLesson: (lesson, now = new Date()) =>
        set((s) => {
          const items = { ...s.items }
          for (const { itemType, refId } of lessonItems(lesson)) {
            const ref = { itemType, refId, lessonId: lesson.id, chapterId: lesson.chapterId }
            items[itemId(ref)] ??= newItem(ref, now, startOfDay(now, 1))
          }
          return { items }
        }),

      rate: (ref, rating, userAnswer, now = new Date()) => {
        const id = itemId(ref)
        const updated = scheduleReview(get().items[id] ?? newItem(ref, now), rating, now)
        const entry: AnswerLogEntry = { itemId: id, answeredAt: now.toISOString(), rating, userAnswer }
        set((s) => ({ items: { ...s.items, [id]: updated }, answerLog: [...s.answerLog, entry].slice(-MAX_LOG) }))
        return updated
      },

      setStatus: (ref, status, now = new Date()) =>
        set((s) => {
          const id = itemId(ref)
          return { items: { ...s.items, [id]: applyManualStatus(s.items[id] ?? newItem(ref, now), status, now) } }
        }),
    }),
    {
      name: STORAGE_KEYS.reviewItems,
      storage: persistStorage(),
      version: 1,
      migrate: (old) => migrateReviewState(old as { items?: Record<string, ReviewItem> }) as unknown as ReviewState,
    },
  ),
)

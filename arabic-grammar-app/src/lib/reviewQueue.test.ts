import { describe, expect, it } from 'vitest'
import type { Bookmark, ConfidenceRating, ReviewItem } from '@/types'
import { lessonItems } from './cards'
import { lessons } from './content'
import { buildReviewSession, dueByBucket, nextDueAt, usableItems } from './reviewQueue'
import { createReviewItem, scheduleReview } from './srs'

const NOW = new Date(2026, 0, 10, 9, 0)
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000)
const items = lessons.slice(0, 4).flatMap((l, i) =>
  lessonItems(l).map((x) => createReviewItem(x.itemType, x.refId, l.id, l.chapterId, daysAgo(10 - i))),
)
const sizes = { memorisation: 3, grammar: 2, irab: 2, verbs: 2 }
const bookmark = (itemType: Bookmark['itemType'], refId: string, lessonId: string): Bookmark => ({ id: refId, itemType, refId, lessonId, createdAt: '' })

describe('review session', () => {
  it('mixes the three kinds and keeps to the chosen size', () => {
    const types = buildReviewSession(items, [], sizes, NOW).map((c) => c.itemType)
    expect(types.filter((t) => t === 'memorisation')).toHaveLength(3)
    expect(types.filter((t) => t === 'recall' || t === 'explain')).toHaveLength(2)
    expect(types.filter((t) => t === 'irab')).toHaveLength(2)
  })

  it('puts a bookmarked question first, although others have waited longer', () => {
    const q = lessons[3].recallQuestions[0]
    const session = buildReviewSession(items, [bookmark('recall', q.id, lessons[3].id)], sizes, NOW)
    expect(session.find((c) => c.itemType === 'recall')?.refId).toBe(q.id)
  })

  it('puts everything from a bookmarked lesson first', () => {
    const session = buildReviewSession(items, [bookmark('lesson', lessons[3].id, lessons[3].id)], sizes, NOW)
    expect(session[0].lessonId).toBe(lessons[3].id)
  })

  it('puts forgotten items first', () => {
    const last = items.findLast((i) => i.itemType === 'memorisation')!
    const forgotten = (['good', 'good', 'again'] as ConfidenceRating[]).reduce((i, r) => scheduleReview(i, r, daysAgo(1)), last)
    const session = buildReviewSession(items.map((i) => (i === last ? forgotten : i)), [], sizes, NOW)
    expect(session[0].refId).toBe(last.refId)
  })

  it('ignores items whose content no longer exists', () => {
    const gone = createReviewItem('irab', 'old-exercise', 'l', 'c', daysAgo(30))
    const map: Record<string, ReviewItem> = Object.fromEntries([gone, ...items].map((i) => [i.id, i]))
    expect(usableItems(map)).toHaveLength(items.length)
  })

  it('counts what is due and finds the next review', () => {
    expect(dueByBucket(items, NOW).total).toBe(items.length)
    const later = scheduleReview(items[0], 'good', NOW)
    expect(dueByBucket([later], NOW).total).toBe(0)
    expect(nextDueAt([later], NOW)).toBe(later.dueAt)
  })
})

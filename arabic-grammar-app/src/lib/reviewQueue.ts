import type { Bookmark, ReviewItem } from '@/types'
import type { ReviewSessionSizes } from '@/store/settingsStore'
import { buildCard, isCard, type StudyCardData } from './cards'
import { DIFFICULT_LAPSES, isDue } from './srs'

export type ReviewBucket = keyof ReviewSessionSizes

const bucketOf = (item: ReviewItem): ReviewBucket =>
  item.itemType === 'memorisation' ? 'memorisation' : item.itemType === 'irab' ? 'irab' : item.itemType === 'verb' ? 'verbs' : 'grammar'

/** Bookmarks can point at an item, at a whole lesson, or at an iʿrāb sentence. */
export function isBookmarked(item: ReviewItem, bookmarks: Bookmark[]): boolean {
  return bookmarks.some(
    (b) =>
      b.refId === item.refId ||
      (b.itemType === 'lesson' && b.refId === item.lessonId) ||
      // An example is practised through the questions of the lesson it belongs to.
      (b.itemType === 'example' && b.lessonId === item.lessonId),
  )
}

export const isDifficult = (item: ReviewItem) =>
  item.status === 'needs_review' || (item.lapses >= DIFFICULT_LAPSES && item.status !== 'mastered')

/** Items whose content still exists. Everything that counts items should start here. */
export const usableItems = (items: Record<string, ReviewItem>) =>
  Object.values(items).filter((i) => buildCard(i.itemType, i.refId))

export function dueByBucket(items: ReviewItem[], now: Date = new Date()) {
  const due = items.filter((i) => isDue(i, now))
  const count = (b: ReviewBucket) => due.filter((i) => bucketOf(i) === b).length
  return { total: due.length, memorisation: count('memorisation'), grammar: count('grammar'), irab: count('irab'), verbs: count('verbs') }
}

/** A session of a manageable size: difficult and bookmarked items first, then the longest overdue. */
export function buildReviewSession(
  items: ReviewItem[],
  bookmarks: Bookmark[],
  sizes: ReviewSessionSizes,
  now: Date = new Date(),
): StudyCardData[] {
  const priority = (i: ReviewItem) => (isDifficult(i) || isBookmarked(i, bookmarks) ? 0 : 1)
  const due = items
    .filter((i) => isDue(i, now))
    .sort((a, b) => priority(a) - priority(b) || Date.parse(a.dueAt) - Date.parse(b.dueAt))
  return (['memorisation', 'grammar', 'irab', 'verbs'] as const).flatMap((bucket) =>
    due
      .filter((i) => bucketOf(i) === bucket)
      .slice(0, sizes[bucket])
      .map((i) => buildCard(i.itemType, i.refId))
      .filter(isCard),
  )
}

export function nextDueAt(items: ReviewItem[], now: Date = new Date()): string | undefined {
  return items
    .filter((i) => !isDue(i, now))
    .map((i) => i.dueAt)
    .sort()[0]
}

import type { ReviewItem, Tally, UserProgress } from '@/types'
import { allSections, chapters, studyLessons } from './content'
import { dateKey, daysBetween } from './date'
import { isDifficult } from './reviewQueue'

export const percent = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part / whole) * 100))
export const accuracy = (t: Tally): number | null => (t.attempts === 0 ? null : t.correct / t.attempts)

/** A streak is only alive if the student answered something today or yesterday. */
export function currentStreak(p: Pick<UserProgress, 'streakDays' | 'lastStudyDate'>, now: Date = new Date()): number {
  return p.lastStudyDate && daysBetween(p.lastStudyDate, dateKey(now)) <= 1 ? p.streakDays : 0
}

export function minutesOn(p: Pick<UserProgress, 'studyMinutesByDate'>, now: Date = new Date()): number {
  return Math.floor(p.studyMinutesByDate[dateKey(now)] ?? 0)
}

export function summarise(progress: UserProgress, items: ReviewItem[]) {
  const done = new Set(progress.lessonsCompleted)
  const lessonsDone = studyLessons.filter((l) => done.has(l.id))
  const memorised = items.filter((i) => i.itemType === 'memorisation' && i.status === 'mastered').length
  // Each lesson teaches one concept. It is mastered when every question about it is.
  const conceptsMastered = lessonsDone.filter((l) => {
    const recall = items.filter((i) => i.itemType === 'recall' && i.lessonId === l.id)
    return recall.length >= l.recallQuestions.length && recall.every((i) => i.status === 'mastered')
  }).length
  return {
    lessonsDone: lessonsDone.length,
    lessonsTotal: studyLessons.length,
    chaptersDone: chapters.filter((c) => c.lessons.every((l) => done.has(l.id))).length,
    chaptersTotal: chapters.length,
    passagesMemorised: memorised,
    passagesTotal: allSections.length,
    conceptsMastered,
    tablesKnown: items.filter((i) => /^table:.*:(past|present|command)$/.test(i.refId) && (i.status === 'review' || i.status === 'mastered')).length,
    difficult: items.filter(isDifficult),
    forgotten: items.filter((i) => i.status === 'needs_review'),
    totalMinutes: Math.floor(Object.values(progress.studyMinutesByDate).reduce((a, b) => a + b, 0)),
  }
}

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exportBackup, importBackup } from '@/lib/backup'
import { lessons } from '@/lib/content'
import { currentStreak, minutesOn, summarise } from '@/lib/progressStats'
import { createReviewItem, scheduleReview } from '@/lib/srs'
import type { ConfidenceRating } from '@/types'
import { initialProgress, useProgressStore } from './progressStore'
import { migrateReviewState, useReviewStore } from './reviewStore'

const day = (n: number) => new Date(2026, 0, n, 12, 0)
const progress = () => useProgressStore.getState()
const review = () => useReviewStore.getState()
const ref = { itemType: 'memorisation' as const, refId: lessons[0].memorisationSections[0].id, lessonId: lessons[0].id, chapterId: lessons[0].chapterId }

beforeEach(() => {
  useProgressStore.setState(initialProgress())
  useReviewStore.setState({ items: {}, answerLog: [] })
})

describe('progress', () => {
  it('counts consecutive days, once per day, and restarts after a gap', () => {
    const answer = (n: number) => progress().recordAnswer({ correct: true }, day(n))
    answer(1)
    answer(1)
    expect(progress().streakDays).toBe(1)
    answer(2)
    expect(progress().streakDays).toBe(2)
    answer(5)
    expect(progress().streakDays).toBe(1)
  })

  it('stops showing a streak once a day was missed', () => {
    progress().recordAnswer({ correct: true }, day(1))
    expect(currentStreak(progress(), day(2))).toBe(1)
    expect(currentStreak(progress(), day(3))).toBe(0)
  })

  it('adds up study time per day', () => {
    progress().addStudyMinutes(0.5, day(1))
    progress().addStudyMinutes(0.5, day(1))
    progress().addStudyMinutes(4, day(2))
    expect(minutesOn(progress(), day(1))).toBe(1)
    expect(summarise(progress(), []).totalMinutes).toBe(5)
  })

  it('completes a chapter when all of its lessons are done', () => {
    const chapter = lessons.filter((l) => l.chapterId === lessons[0].chapterId)
    chapter.slice(1).forEach((l) => progress().completeLesson(l.id))
    expect(summarise(progress(), []).chaptersDone).toBe(0)
    progress().completeLesson(chapter[0].id)
    expect(summarise(progress(), []).chaptersDone).toBe(1)
  })

  it('counts memorised passages and mastered concepts from the schedule', () => {
    const lesson = lessons[0]
    progress().completeLesson(lesson.id)
    const master = (type: 'memorisation' | 'recall', id: string) =>
      (['easy', 'easy', 'good'] as ConfidenceRating[]).reduce((i, r) => scheduleReview(i, r, day(1)), createReviewItem(type, id, lesson.id, lesson.chapterId, day(1)))
    const passages = [master('memorisation', lesson.memorisationSections[0].id)]
    const questions = lesson.recallQuestions.map((q) => master('recall', q.id))
    expect(summarise(progress(), [...passages, ...questions])).toMatchObject({ passagesMemorised: 1, conceptsMastered: 1 })
    expect(summarise(progress(), questions.slice(1)).conceptsMastered).toBe(0)
  })
})

describe('review schedule', () => {
  it('starts empty, and a studied lesson is first due the next day', () => {
    review().introduceLesson(lessons[0], day(1))
    const items = Object.values(review().items)
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((i) => new Date(i.dueAt) > day(1) && new Date(i.dueAt) < day(2))).toBe(true)
  })

  it('does not reset an answered item when its lesson is introduced', () => {
    review().rate(ref, 'good', undefined, day(1))
    review().introduceLesson(lessons[0], day(1))
    expect(review().items[`memorisation:${ref.refId}`].intervalDays).toBe(3)
  })

  it('records each answer', () => {
    review().rate(ref, 'again', 'الكلام', day(1))
    expect(review().answerLog).toMatchObject([{ itemId: `memorisation:${ref.refId}`, rating: 'again', userAnswer: 'الكلام' }])
  })
})

describe('saved data', () => {
  it('survives a reload', async () => {
    progress().completeLesson(lessons[0].id)
    review().rate(ref, 'easy', undefined, day(1))
    vi.resetModules()
    const p = await import('./progressStore')
    const r = await import('./reviewStore')
    expect(p.useProgressStore.getState().lessonsCompleted).toEqual([lessons[0].id])
    expect(r.useReviewStore.getState().items[`memorisation:${ref.refId}`].intervalDays).toBe(7)
  })

  it('from the first version is upgraded: real answers stay, untouched and unusable items go', () => {
    const answered = { ...scheduleReview(createReviewItem('recall', 'ch1-l1-rq1', 'ch1-l1', 'ch1', day(1)), 'easy', day(1)), status: 'mastered' as const }
    const untouched = createReviewItem('recall', 'ch5-l1-rq1', 'ch5-l1', 'ch5', day(1))
    const irab = scheduleReview(createReviewItem('irab', 'ch1-l1-irab1', 'ch1-l1', 'ch1', day(1)), 'good', day(1))
    const { items } = migrateReviewState({ items: Object.fromEntries([answered, untouched, irab].map((i) => [i.id, i])) })
    expect(Object.keys(items)).toEqual(['recall:ch1-l1-rq1'])
    expect(items['recall:ch1-l1-rq1'].status).toBe('review')
  })

  it('loads progress saved by the first version', async () => {
    window.localStorage.setItem(
      'ajurrumiyyah:progress',
      JSON.stringify({ state: { streakDays: 4, lastStudyDate: '2026-01-01', lessonsCompleted: ['ch1-l1'], conceptsMastered: ['x'], dailyGoalMinutes: 45 }, version: 0 }),
    )
    vi.resetModules()
    const { useProgressStore: upgraded } = await import('./progressStore')
    expect(upgraded.getState()).toMatchObject({ streakDays: 4, lessonsCompleted: ['ch1-l1'], dailyGoalMinutes: 45 })
    expect(upgraded.getState().irabSkillProgress[1]).toEqual({ attempts: 0, correct: 0 })
  })

  it('can be backed up and restored', () => {
    progress().completeLesson('ch1-l1')
    const file = exportBackup()
    window.localStorage.clear()
    importBackup(file)
    expect(window.localStorage.getItem('ajurrumiyyah:progress')).toContain('ch1-l1')
  })

  it('is left alone when a backup file is not valid', () => {
    progress().completeLesson('ch1-l1')
    for (const bad of ['not json', 'null', '{}', '{"app":"ajurrumiyyah-study","data":{"progress":5}}']) expect(() => importBackup(bad)).toThrow()
    expect(window.localStorage.getItem('ajurrumiyyah:progress')).toContain('ch1-l1')
  })
})

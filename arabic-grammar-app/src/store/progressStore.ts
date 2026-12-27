import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { IrabLevel, Tally, UserProgress } from '@/types'
import { dateKey, daysBetween } from '@/lib/date'
import { STORAGE_KEYS, persistStorage } from '@/lib/storage'

const emptyTally = (): Tally => ({ attempts: 0, correct: 0 })
const add = (t: Tally, correct: boolean): Tally => ({ attempts: t.attempts + 1, correct: t.correct + (correct ? 1 : 0) })

export const initialProgress = (): UserProgress => ({
  streakDays: 0,
  lastStudyDate: null,
  studyMinutesByDate: {},
  lessonsCompleted: [],
  longestRetentionDays: 0,
  irabSkillProgress: { 1: emptyTally(), 2: emptyTally(), 3: emptyTally(), 4: emptyTally(), 5: emptyTally() },
  reviewAccuracy: emptyTally(),
  dailyGoalMinutes: 30,
})

interface ProgressState extends UserProgress {
  addStudyMinutes: (minutes: number, now?: Date) => void
  /** Records one answer: accuracy, the streak, and how long the item was remembered. */
  recordAnswer: (answer: { correct: boolean; irabLevel?: IrabLevel; rememberedDays?: number }, now?: Date) => void
  completeLesson: (lessonId: string) => void
  setDailyGoal: (minutes: number) => void
}

export function migrateProgress(old: Partial<UserProgress>): UserProgress {
  const fresh = initialProgress()
  return {
    ...fresh,
    streakDays: old.streakDays ?? 0,
    lastStudyDate: old.lastStudyDate ?? null,
    studyMinutesByDate: old.studyMinutesByDate ?? {},
    lessonsCompleted: old.lessonsCompleted ?? [],
    dailyGoalMinutes: old.dailyGoalMinutes ?? 30,
    reviewAccuracy: old.reviewAccuracy ?? fresh.reviewAccuracy,
    irabSkillProgress: { ...fresh.irabSkillProgress, ...old.irabSkillProgress },
  }
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      ...initialProgress(),

      addStudyMinutes: (minutes, now = new Date()) =>
        set((s) => {
          const today = dateKey(now)
          return { studyMinutesByDate: { ...s.studyMinutesByDate, [today]: (s.studyMinutesByDate[today] ?? 0) + minutes } }
        }),

      recordAnswer: ({ correct, irabLevel, rememberedDays = 0 }, now = new Date()) =>
        set((s) => {
          const today = dateKey(now)
          const gap = s.lastStudyDate ? daysBetween(s.lastStudyDate, today) : null
          return {
            lastStudyDate: today,
            streakDays: gap === 0 ? s.streakDays : gap === 1 ? s.streakDays + 1 : 1,
            reviewAccuracy: add(s.reviewAccuracy, correct),
            longestRetentionDays: correct ? Math.max(s.longestRetentionDays, rememberedDays) : s.longestRetentionDays,
            irabSkillProgress: irabLevel
              ? { ...s.irabSkillProgress, [irabLevel]: add(s.irabSkillProgress[irabLevel], correct) }
              : s.irabSkillProgress,
          }
        }),

      completeLesson: (lessonId) =>
        set((s) => (s.lessonsCompleted.includes(lessonId) ? s : { lessonsCompleted: [...s.lessonsCompleted, lessonId] })),

      setDailyGoal: (minutes) => set({ dailyGoalMinutes: Math.min(600, Math.max(5, Math.round(minutes) || 5)) }),
    }),
    {
      name: STORAGE_KEYS.progress,
      storage: persistStorage(),
      version: 1,
      migrate: (old) => migrateProgress(old as Partial<UserProgress>) as ProgressState,
    },
  ),
)

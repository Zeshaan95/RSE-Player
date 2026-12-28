import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { StudySession, StudySessionRecord, StudySessionStep } from '@/types'
import { dateKey } from '@/lib/date'
import { STORAGE_KEYS, persistStorage } from '@/lib/storage'

interface SessionState {
  history: StudySessionRecord[]
  /** Saved after every change, so a refresh continues where the student stopped. */
  active: StudySession | null
  start: (lessonId: string | null, step: StudySessionStep, now?: Date) => void
  goTo: (step: StudySessionStep) => void
  goToTeachingStep: (teachingStep: number) => void
  recordResult: (correct: boolean) => void
  finish: (reflectionNote: string, now?: Date) => void
}

/** Yesterday's unfinished session is not worth resuming: different reviews are due today. */
export const isResumable = (s: StudySession | null, now: Date = new Date()): s is StudySession =>
  s !== null && dateKey(new Date(s.startedAt)) === dateKey(now)

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      history: [],
      active: null,
      start: (lessonId, step, now = new Date()) =>
        set({
          active: { id: `session:${now.getTime()}`, startedAt: now.toISOString(), lessonId, step, itemsReviewed: 0, itemsCorrect: 0 },
        }),
      goTo: (step) => set((s) => (s.active ? { active: { ...s.active, step } } : s)),
      goToTeachingStep: (teachingStep) => set((s) => (s.active ? { active: { ...s.active, teachingStep } } : s)),
      recordResult: (correct) =>
        set((s) =>
          s.active
            ? {
                active: {
                  ...s.active,
                  itemsReviewed: s.active.itemsReviewed + 1,
                  itemsCorrect: s.active.itemsCorrect + (correct ? 1 : 0),
                },
              }
            : s,
        ),
      finish: (reflectionNote, now = new Date()) =>
        set((s) =>
          s.active
            ? { active: null, history: [...s.history, { ...s.active, completedAt: now.toISOString(), reflectionNote: reflectionNote.trim() }] }
            : s,
        ),
    }),
    {
      name: STORAGE_KEYS.sessions,
      storage: persistStorage(),
      version: 1,
      migrate: (old) => {
        const history = ((old as SessionState).history ?? []).map((h) => ({ ...h, reflectionNote: h.reflectionNote ?? '' }))
        return { history, active: null } as unknown as SessionState
      },
    },
  ),
)

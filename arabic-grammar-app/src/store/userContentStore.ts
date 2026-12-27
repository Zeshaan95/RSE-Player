import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Example } from '@/types'
import { STORAGE_KEYS, persistStorage } from '@/lib/storage'

interface UserContentState {
  userExamples: Example[]
  addExample: (example: Pick<Example, 'lessonId' | 'arabicSentence' | 'translation' | 'irabAnswer'>) => void
  removeExample: (id: string) => void
}

export const useUserContentStore = create<UserContentState>()(
  persist(
    (set) => ({
      userExamples: [],
      addExample: (example) =>
        set((s) => ({
          userExamples: [
            ...s.userExamples,
            { ...example, id: `user-ex-${Date.now()}`, difficulty: 1, isUserAdded: true, createdAt: new Date().toISOString() },
          ],
        })),
      removeExample: (id) => set((s) => ({ userExamples: s.userExamples.filter((e) => e.id !== id) })),
    }),
    { name: STORAGE_KEYS.userExamples, storage: persistStorage() },
  ),
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STORAGE_KEYS, persistStorage } from '@/lib/storage'

export interface ReviewSessionSizes {
  memorisation: number
  grammar: number
  irab: number
  verbs: number
}

const DEFAULT_SIZES: ReviewSessionSizes = { memorisation: 5, grammar: 5, irab: 5, verbs: 4 }

export type Theme = 'light' | 'dark' | 'system'

interface SettingsState {
  theme: Theme
  reviewSessionSizes: ReviewSessionSizes
  setTheme: (theme: Theme) => void
  setReviewSize: (bucket: keyof ReviewSessionSizes, size: number) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      reviewSessionSizes: DEFAULT_SIZES,
      setTheme: (theme) => set({ theme }),
      setReviewSize: (bucket, size) =>
        set((s) => ({
          reviewSessionSizes: { ...s.reviewSessionSizes, [bucket]: Math.min(50, Math.max(0, Math.round(size) || 0)) },
        })),
    }),
    {
      name: STORAGE_KEYS.settings,
      storage: persistStorage(),
      version: 1,
      // Version 0 had no size for verb tables.
      migrate: (old) => {
        const saved = old as SettingsState
        return { ...saved, reviewSessionSizes: { ...DEFAULT_SIZES, ...saved.reviewSessionSizes } }
      },
    },
  ),
)

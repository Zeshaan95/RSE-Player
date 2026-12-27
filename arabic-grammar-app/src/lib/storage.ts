import { createJSONStorage, type StateStorage } from 'zustand/middleware'

export const STORAGE_KEYS = {
  reviewItems: 'reviewItems',
  progress: 'progress',
  bookmarks: 'bookmarks',
  sessions: 'studySessions',
  settings: 'settings',
  userExamples: 'userExamples',
} as const

export const namespacedKey = (key: string) => `ajurrumiyyah:${key}`

/**
 * The only place that touches the browser's storage. To move to a backend,
 * replace this object: zustand accepts async get/set, so no store changes.
 */
const browserStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(namespacedKey(name))
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(namespacedKey(name), value)
    } catch {
      // Storage is full or blocked (private browsing): keep studying in memory.
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(namespacedKey(name))
    } catch {
      // As above.
    }
  },
}

export const persistStorage = <T>() => createJSONStorage<T>(() => browserStorage)

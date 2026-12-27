import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Bookmark, BookmarkType } from '@/types'
import { getLesson } from '@/lib/content'
import { STORAGE_KEYS, persistStorage } from '@/lib/storage'

interface BookmarksState {
  bookmarks: Bookmark[]
  toggle: (itemType: BookmarkType, refId: string, lessonId: string) => void
}

export const useBookmarksStore = create<BookmarksState>()(
  persist(
    (set) => ({
      bookmarks: [],
      toggle: (itemType, refId, lessonId) =>
        set((s) => {
          const id = `${itemType}:${refId}`
          const without = s.bookmarks.filter((b) => b.id !== id)
          if (without.length < s.bookmarks.length) return { bookmarks: without }
          return { bookmarks: [...without, { id, itemType, refId, lessonId, createdAt: new Date().toISOString() }] }
        }),
    }),
    {
      name: STORAGE_KEYS.bookmarks,
      storage: persistStorage(),
      version: 1,
      // Version 0 stored lesson bookmarks as recall questions, which matched nothing.
      migrate: (old) => {
        const bookmarks = ((old as BookmarksState).bookmarks ?? []).map((b) => {
          const itemType: BookmarkType = getLesson(b.refId) ? 'lesson' : b.itemType
          return { ...b, itemType, id: `${itemType}:${b.refId}` }
        })
        return { bookmarks } as BookmarksState
      },
    },
  ),
)

import { useBookmarksStore } from '@/store/bookmarksStore'
import type { BookmarkType } from '@/types'

export function BookmarkButton({ itemType, refId, lessonId }: { itemType: BookmarkType; refId: string; lessonId: string }) {
  const marked = useBookmarksStore((s) => s.bookmarks.some((b) => b.itemType === itemType && b.refId === refId))
  const toggle = useBookmarksStore((s) => s.toggle)
  return (
    <button
      type="button"
      onClick={() => toggle(itemType, refId, lessonId)}
      aria-pressed={marked}
      title={marked ? 'Remove from difficult topics' : 'Mark as difficult, so it is reviewed first'}
      className={`shrink-0 rounded-md border px-2.5 py-1.5 text-xs font-medium ${marked ? 'border-accent bg-tint text-accent' : 'border-line text-soft hover:border-accent'}`}
    >
      {marked ? '★ Difficult' : '☆ Mark difficult'}
    </button>
  )
}

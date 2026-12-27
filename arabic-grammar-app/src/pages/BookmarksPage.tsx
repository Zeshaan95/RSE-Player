import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui'
import { useItems } from '@/hooks/useItems'
import { describeRef } from '@/lib/content'
import { isDifficult } from '@/lib/reviewQueue'
import { useBookmarksStore } from '@/store/bookmarksStore'
import { useUserContentStore } from '@/store/userContentStore'
import type { BookmarkType } from '@/types'

const TYPE_LABELS: Record<BookmarkType, string> = {
  lesson: 'Lesson',
  memorisation: 'Matn passage',
  recall: 'Question',
  irab: 'Iʿrāb',
  explain: 'Concept',
  example: 'Example',
}

function Row({ type, refId, note, onRemove }: { type: BookmarkType; refId: string; note?: string; onRemove?: () => void }) {
  const userExamples = useUserContentStore((s) => s.userExamples)
  const target = describeRef(refId, userExamples)
  if (!target) return null
  const to = type === 'example' ? `/examples?lesson=${target.lessonId}` : `/lesson/${target.lessonId}`
  return (
    <li className="flex items-center justify-between gap-3 border-t border-line py-2.5">
      <div className="min-w-0">
        <span className="label">
          {TYPE_LABELS[type]}
          {note && ` · ${note}`}
        </span>
        <Link to={to} dir="auto" className="arabic block text-lg hover:text-accent">
          {target.label}
        </Link>
      </div>
      {onRemove && (
        <button type="button" onClick={onRemove} className="shrink-0 text-xs text-soft underline">
          Remove
        </button>
      )}
    </li>
  )
}

export function BookmarksPage() {
  const { bookmarks, toggle } = useBookmarksStore()
  const forgotten = useItems().filter(isDifficult)

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="My difficult topics">Everything here comes first when it is due for review.</PageHeader>
      <section className="card">
        <h2 className="pb-2 font-medium">Marked by you</h2>
        {bookmarks.length === 0 ? (
          <p className="text-sm text-soft">Nothing yet. Use “Mark difficult” on any lesson, question or example.</p>
        ) : (
          <ul>
            {bookmarks.map((b) => (
              <Row key={b.id} type={b.itemType} refId={b.refId} onRemove={() => toggle(b.itemType, b.refId, b.lessonId)} />
            ))}
          </ul>
        )}
      </section>
      <section className="card">
        <h2 className="pb-2 font-medium">Noticed by the app</h2>
        <p className="pb-2 text-sm text-soft">Things you learned and then forgot. They leave this list once you know them again.</p>
        <ul>
          {forgotten.map((i) => (
            <Row key={i.id} type={i.itemType} refId={i.refId} note={`forgotten ${i.lapses} time${i.lapses === 1 ? '' : 's'}`} />
          ))}
        </ul>
      </section>
    </div>
  )
}

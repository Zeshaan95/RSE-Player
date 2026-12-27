import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ReviewSizeFields } from '@/components/ReviewSizeFields'
import { StudyRunner } from '@/components/StudyRunner'
import { Message, PageHeader } from '@/components/ui'
import { useItems } from '@/hooks/useItems'
import type { StudyCardData } from '@/lib/cards'
import { buildReviewSession, dueByBucket } from '@/lib/reviewQueue'
import { useBookmarksStore } from '@/store/bookmarksStore'
import { useSettingsStore } from '@/store/settingsStore'

export function TodaysReviewPage() {
  const items = useItems()
  const bookmarks = useBookmarksStore((s) => s.bookmarks)
  const sizes = useSettingsStore((s) => s.reviewSessionSizes)
  const [cards, setCards] = useState<StudyCardData[] | null>(null)
  const due = dueByBucket(items)

  if (cards) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title="Today's review" />
        <StudyRunner
          cards={cards}
          done={({ asked, correct }) => (
            <Message
              title="Review complete"
              actions={
                <>
                  <Link to="/" className="btn-primary">
                    Back to the dashboard
                  </Link>
                  {due.total > 0 && (
                    <button type="button" onClick={() => setCards(null)} className="btn-secondary">
                      Review more ({due.total} due)
                    </button>
                  )}
                </>
              }
            >
              You knew {correct} of {asked} at the first try.
            </Message>
          )}
        />
      </div>
    )
  }

  if (due.total === 0) {
    return (
      <Message title="Nothing to review right now" actions={<Link to="/study" className="btn-primary">Study a new lesson</Link>}>
        {items.length === 0 ? 'Reviews begin the day after your first lesson.' : 'You are up to date.'}
      </Message>
    )
  }

  const session = buildReviewSession(items, bookmarks, sizes)
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Today's review">
        {due.total} {due.total === 1 ? 'item is' : 'items are'} due. Things you forgot or marked difficult come first.
      </PageHeader>
      <section className="card flex flex-col gap-4">
        <h2 className="font-medium">How many of each today?</h2>
        <ReviewSizeFields due={due} />
        <button type="button" disabled={session.length === 0} onClick={() => setCards(session)} className="btn-primary self-start">
          Start review ({session.length})
        </button>
      </section>
    </div>
  )
}

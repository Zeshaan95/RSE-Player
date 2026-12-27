import { Link } from 'react-router-dom'
import { ArabicInline } from '@/components/ArabicText'
import { PageHeader } from '@/components/ui'
import { studyLessons } from '@/lib/content'
import { useProgressStore } from '@/store/progressStore'
import { useReviewStore } from '@/store/reviewStore'
import type { ConfidenceRating, Lesson } from '@/types'

const CONFIDENCE: Record<ConfidenceRating, string> = { again: 'Not at all', difficult: 'A little', good: 'Mostly', easy: 'Completely' }

function ConceptList({ title, lessons }: { title: string; lessons: Lesson[] }) {
  const items = useReviewStore((s) => s.items)
  if (lessons.length === 0) return null
  return (
    <section className="card flex flex-col">
      <h2 className="pb-2 font-medium">{title}</h2>
      {lessons.map((lesson) => {
        const last = items[`explain:${lesson.id}`]?.lastConfidence
        return (
          <Link key={lesson.id} to={`/explain/${lesson.id}`} className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line py-2.5 text-sm hover:text-accent">
            <span>
              {lesson.titleEnglish}
              {last && <span className="text-soft"> · could teach it: {CONFIDENCE[last].toLowerCase()}</span>}
            </span>
            <ArabicInline className="text-lg">{lesson.titleArabic}</ArabicInline>
          </Link>
        )
      })}
    </section>
  )
}

export function ExplainHubPage() {
  const completed = useProgressStore((s) => s.lessonsCompleted)
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Explain it yourself">
        Choose a concept and explain it as if to a beginner. If you can teach it, you understand it.
      </PageHeader>
      <ConceptList title="Lessons you have studied" lessons={studyLessons.filter((l) => completed.includes(l.id))} />
      <ConceptList title="Not studied yet" lessons={studyLessons.filter((l) => !completed.includes(l.id))} />
    </div>
  )
}

import { Link, useParams } from 'react-router-dom'
import { ArabicInline, ArabicText } from '@/components/ArabicText'
import { BookmarkButton } from '@/components/BookmarkButton'
import { ExampleCard } from '@/components/ExampleCard'
import { LessonContent } from '@/components/LessonContent'
import { Message } from '@/components/ui'
import { getChapter, getLesson, studyLessons } from '@/lib/content'
import { getTeachingSteps } from '@/lib/teaching'
import { useProgressStore } from '@/store/progressStore'
import { itemId, useReviewStore } from '@/store/reviewStore'
import type { Lesson } from '@/types'

const STATUSES = [
  ['mastered', 'Memorised'],
  ['learning', 'Learning'],
  ['needs_review', 'Needs review'],
] as const

function PassageStatus({ lesson }: { lesson: Lesson }) {
  const items = useReviewStore((s) => s.items)
  const setStatus = useReviewStore((s) => s.setStatus)
  return (
    <section className="card flex flex-col gap-3">
      <h2 className="font-medium">How well do you know each passage?</h2>
      <p className="text-sm text-soft">
        The app updates this as you answer. You can also set it yourself: a passage marked “Memorised” is checked again in two weeks.
      </p>
      {lesson.memorisationSections.map((section) => {
        const ref = { itemType: 'memorisation' as const, refId: section.id, lessonId: lesson.id, chapterId: lesson.chapterId }
        const status = items[itemId(ref)]?.status
        const shown = status === 'review' ? 'learning' : status
        return (
          <div key={section.id} className="flex flex-col gap-2 border-t border-line pt-3">
            <ArabicText size="sm" className="line-clamp-1">
              {section.arabicText}
            </ArabicText>
            <div role="group" aria-label="Status" className="flex flex-wrap gap-2">
              {STATUSES.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={shown === value}
                  onClick={() => setStatus(ref, value)}
                  className={`rounded-md border px-2.5 py-1.5 text-xs ${shown === value ? 'border-accent bg-tint font-medium text-accent' : 'border-line text-soft hover:border-accent'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}

export function LessonPage() {
  const { lessonId } = useParams()
  const lesson = getLesson(lessonId)
  const completed = useProgressStore((s) => s.lessonsCompleted)
  const completeLesson = useProgressStore((s) => s.completeLesson)

  if (!lesson) {
    return <Message title="Lesson not found" actions={<Link to="/curriculum" className="btn-primary">See all lessons</Link>} />
  }

  const chapter = getChapter(lesson.chapterId)
  const done = completed.includes(lesson.id)
  const following = studyLessons[studyLessons.indexOf(lesson) + 1]

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Link to="/curriculum" className="text-sm text-soft underline">
          Chapter {chapter?.number}: {chapter?.titleEnglish}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1>
            <ArabicInline className="block text-left text-2xl">{lesson.titleArabic}</ArabicInline>
            <span className="text-lg font-medium">{lesson.titleEnglish}</span>
          </h1>
          <BookmarkButton itemType="lesson" refId={lesson.id} lessonId={lesson.id} />
        </div>
      </header>

      {getTeachingSteps(lesson.id) && (
        <section className="card flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">Learn it step by step, with questions along the way. The full notes are below.</p>
          <Link to="learn" className="btn-primary">
            Teach me this lesson
          </Link>
        </section>
      )}

      <LessonContent lesson={lesson} />

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Examples</h2>
        {lesson.examples.map((e) => (
          <ExampleCard key={e.id} example={e} />
        ))}
      </section>

      {!lesson.isPlaceholder && (
        <>
          <section className="card flex flex-col gap-3">
            <h2 className="font-medium">Now test yourself</h2>
            <div className="flex flex-wrap gap-3">
              <Link to="memorise" className="btn-primary">
                Memorise the matn
              </Link>
              <Link to="recall" className="btn-secondary">
                Answer questions
              </Link>
              <Link to={`/explain/${lesson.id}`} className="btn-secondary">
                Explain it yourself
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3 text-sm">
              {done ? (
                <span className="text-soft">You have studied this lesson. It is in your review schedule.</span>
              ) : (
                <>
                  <button type="button" onClick={() => completeLesson(lesson.id)} className="btn-secondary">
                    Mark as studied
                  </button>
                  <span className="text-soft">Its questions will join your reviews from tomorrow.</span>
                </>
              )}
            </div>
          </section>
          <PassageStatus lesson={lesson} />
        </>
      )}

      {following && (
        <Link to={`/lesson/${following.id}`} className="self-end text-sm text-soft underline">
          Next: {following.titleEnglish}
        </Link>
      )}
    </div>
  )
}

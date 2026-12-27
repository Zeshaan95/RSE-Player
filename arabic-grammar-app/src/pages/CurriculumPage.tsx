import { Link } from 'react-router-dom'
import { ArabicInline } from '@/components/ArabicText'
import { PageHeader } from '@/components/ui'
import { chapters } from '@/lib/content'
import { useProgressStore } from '@/store/progressStore'

export function CurriculumPage() {
  const completed = useProgressStore((s) => s.lessonsCompleted)

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Curriculum">The whole matn, in the order of the book. A filled circle marks a lesson you have studied.</PageHeader>
      <p className="max-w-prose text-xs text-soft">
        The text follows the Dār al-Ṣumayʿī edition (1998). That edition is unvowelled: the vowel marks, translation, explanations and exercises were
        written for this app and have not been checked by a teacher. If your teacher or printed copy reads differently, follow them.
      </p>
      {chapters.map((chapter) => (
        <section key={chapter.id} className="card flex flex-col gap-3">
          <div>
            <span className="label">Chapter {chapter.number}</span>
            <h2 className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-medium">{chapter.titleEnglish}</span>
              <ArabicInline className="text-xl">{chapter.titleArabic}</ArabicInline>
            </h2>
            <p className="text-sm text-soft">{chapter.description}</p>
          </div>
          <ul className="flex flex-col">
            {chapter.lessons.map((lesson) => {
              const done = completed.includes(lesson.id)
              return (
                <li key={lesson.id} className="border-t border-line">
                  <Link to={`/lesson/${lesson.id}`} className="flex items-center gap-3 py-2.5 hover:text-accent">
                    <span
                      role="img"
                      aria-label={done ? 'Studied' : 'Not studied'}
                      className={`size-2.5 shrink-0 rounded-full border border-accent ${done ? 'bg-accent' : ''}`}
                    />
                    <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 text-sm">
                      <span>
                        {lesson.titleEnglish}
                        {lesson.isPlaceholder && ' (text not added yet)'}
                      </span>
                      <ArabicInline className="text-lg">{lesson.titleArabic}</ArabicInline>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

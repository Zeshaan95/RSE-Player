import { ArabicInline, ArabicText } from './ArabicText'
import type { Lesson } from '@/types'

/** The teaching part of a lesson. The original text, translation, explanation and examples are always labelled. */
export function LessonContent({ lesson }: { lesson: Lesson }) {
  return (
    <>
      {lesson.isPlaceholder && (
        <p className="rounded-lg border border-dashed border-bad px-4 py-3 text-sm text-bad">
          The original text of this lesson has not been added yet. Do not memorise what is shown here.
        </p>
      )}
      <section className="card flex flex-col gap-3">
        <h2 className="label">Original matn</h2>
        <ArabicText size="xl" matn>
          {lesson.matnArabic}
        </ArabicText>
        <h2 className="label border-t border-line pt-3">Translation</h2>
        <p className="leading-relaxed">{lesson.translation}</p>
      </section>
      <section className="card flex flex-col gap-2">
        <h2 className="label">Explanation</h2>
        <p className="max-w-prose leading-relaxed">{lesson.explanation}</p>
      </section>
      {lesson.goingDeeper && (
        <section className="card flex flex-col gap-3">
          <h2 className="label">Going deeper (beyond the matn)</h2>
          {lesson.goingDeeper.map((g) => (
            <div key={g.title} className="max-w-prose">
              <h3 className="font-medium">{g.title}</h3>
              <p className="leading-relaxed">{g.body}</p>
            </div>
          ))}
        </section>
      )}
      <section className="card flex flex-col gap-1">
        <h2 className="label">Key terms</h2>
        <dl>
          {lesson.keyTerms.map((t) => (
            <div key={t.id} className="flex flex-col gap-x-4 border-b border-line py-2 last:border-0 sm:flex-row sm:items-baseline">
              <dt className="sm:w-44 sm:shrink-0">
                <ArabicInline className="text-xl">{t.arabic}</ArabicInline>
              </dt>
              <dd className="text-sm">
                <span className="font-medium">{t.english}.</span> <span className="text-soft">{t.definition}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}

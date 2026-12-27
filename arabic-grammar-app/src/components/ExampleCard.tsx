import { useId, useState } from 'react'
import { ArabicText } from './ArabicText'
import { BookmarkButton } from './BookmarkButton'
import { getLesson } from '@/lib/content'
import type { Example } from '@/types'

/** An example sentence. The student tries the iʿrāb before seeing it. */
export function ExampleCard({ example, showLesson = false, onRemove }: { example: Example; showLesson?: boolean; onRemove?: () => void }) {
  const [attempt, setAttempt] = useState('')
  const [open, setOpen] = useState(false)
  const id = useId()
  const lesson = getLesson(example.lessonId)

  return (
    <article className="card flex min-w-0 flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <BookmarkButton itemType="example" refId={example.id} lessonId={example.lessonId} />
        <ArabicText size="lg" className="min-w-0">
          {example.arabicSentence}
        </ArabicText>
      </div>
      <p className="text-sm text-soft">{example.translation}</p>
      {showLesson && lesson && (
        <p className="text-xs text-soft">
          {lesson.titleEnglish}
          {example.isUserAdded && ' · added by you'}
        </p>
      )}
      {example.irabAnswer &&
        (open ? (
          <div className="rounded-lg bg-tint px-3 py-2">
            {attempt.trim() && (
              <p dir="rtl" lang="ar" className="arabic text-soft">
                {attempt}
              </p>
            )}
            <ArabicText size="sm">{example.irabAnswer}</ArabicText>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <label htmlFor={id} className="label">
              Try the iʿrāb yourself
            </label>
            <textarea id={id} dir="rtl" lang="ar" rows={2} value={attempt} onChange={(e) => setAttempt(e.target.value)} className="field arabic text-lg" />
            <button type="button" onClick={() => setOpen(true)} className="btn-secondary self-start">
              {attempt.trim() ? 'Compare with the answer' : 'I said it aloud, show the answer'}
            </button>
          </div>
        ))}
      {onRemove && (
        <button type="button" onClick={onRemove} className="self-start text-xs text-soft underline">
          Delete this example
        </button>
      )}
    </article>
  )
}

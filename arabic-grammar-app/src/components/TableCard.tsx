import { useState } from 'react'
import { ArabicInline } from './ArabicText'
import { BookmarkButton } from './BookmarkButton'
import { RatingButtons } from './RatingButtons'
import { VerbTable } from './VerbTable'
import { allowedRatings, type StudyCardData } from '@/lib/cards'
import { createReviewItem } from '@/lib/srs'
import { cellsFor, getPattern, nameOf } from '@/lib/verbs'
import { itemId, useReviewStore } from '@/store/reviewStore'
import type { ConfidenceRating } from '@/types'

/** "Easy" is for a table that comes without searching for it. */
const QUICK_SECONDS_PER_FORM = 2.5

const LABELS: Record<ConfidenceRating, string> = { again: 'Again', difficult: 'Difficult', good: 'Good', easy: 'Easy' }

interface Props {
  card: StudyCardData
  readFirst?: boolean
  onRate: (rating: ConfidenceRating, userAnswer: string) => void
}

/** The student recites a whole verb table aloud, then taps whatever was wrong. */
export function TableCard({ card, readFirst = false, onRate }: Props) {
  const [item] = useState(
    () => useReviewStore.getState().items[itemId(card)] ?? createReviewItem(card.itemType, card.refId, card.lessonId, card.chapterId),
  )
  const [stage, setStage] = useState<'read' | 'ready' | 'reciting' | 'check'>(readFirst ? 'read' : 'ready')
  const [startedAt, setStartedAt] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [missed, setMissed] = useState<Set<string>>(new Set())

  if (!card.table) return null
  const { verb, tense } = card.table
  const forms = cellsFor(tense).length
  const quick = seconds <= forms * QUICK_SECONDS_PER_FORM

  const start = () => {
    setStartedAt(Date.now())
    setStage('reciting')
  }
  const stop = () => {
    setSeconds(Math.max(1, Math.round((Date.now() - startedAt) / 1000)))
    setStage('check')
  }
  const toggle = (id: string) =>
    setMissed((old) => {
      const next = new Set(old)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <article className="card flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <span className="label">{card.title}</span>
        <BookmarkButton itemType={card.itemType} refId={card.refId} lessonId={card.lessonId} />
      </div>
      <div>
        <h2>
          <ArabicInline className="text-2xl">{nameOf(verb)}</ArabicInline>
        </h2>
        <p className="text-sm text-soft">
          {verb.meaning} · <ArabicInline>{getPattern(verb).titleArabic}</ArabicInline>
        </p>
      </div>

      {stage === 'read' && (
        <>
          <p className="text-sm">Read it aloud from right to left, top to bottom, until it flows. Then hide it.</p>
          <VerbTable verb={verb} tense={tense} />
          <button type="button" onClick={() => setStage('ready')} className="btn-primary self-start">
            Hide it and recite
          </button>
        </>
      )}
      {stage === 'ready' && (
        <>
          <p>
            Recite all {forms} forms aloud, including the ones that repeat. The clock starts when you press the button.
          </p>
          <button type="button" onClick={start} className="btn-primary self-start">
            Start reciting
          </button>
        </>
      )}
      {stage === 'reciting' && (
        <>
          <VerbTable verb={verb} tense={tense} hidden />
          <button type="button" onClick={stop} className="btn-primary self-start">
            Finished, show the table
          </button>
        </>
      )}
      {stage === 'check' && (
        <>
          <p className="text-sm">
            {forms} forms in <strong>{seconds === 1 ? '1 second' : `${seconds} seconds`}</strong>. Tap every form you got wrong or had to search for.
          </p>
          <VerbTable verb={verb} tense={tense} missed={missed} onToggle={toggle} />
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <span className="text-sm font-medium">{missed.size === 0 ? 'How easily did it come?' : `${missed.size} to work on`}</span>
            <RatingButtons item={item} labels={LABELS} allowed={allowedRatings(card, { usedHint: false, missed: missed.size, quick })} onRate={(r) => onRate(r, '')} />
            {missed.size === 0 && !quick && (
              <span className="text-xs text-soft">“Easy” opens when the whole table takes {Math.floor(forms * QUICK_SECONDS_PER_FORM)} seconds or less.</span>
            )}
          </div>
        </>
      )}
    </article>
  )
}

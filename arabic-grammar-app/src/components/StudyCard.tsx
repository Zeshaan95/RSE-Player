import { useId, useState } from 'react'
import { ArabicInline, ArabicText } from './ArabicText'
import { BookmarkButton } from './BookmarkButton'
import { RatingButtons } from './RatingButtons'
import { allowedRatings, checkFullIrab, getTeaching, type StudyCardData } from '@/lib/cards'
import { createReviewItem, supportLevel } from '@/lib/srs'
import { compareRecall, recallAccuracy } from '@/lib/textCompare'
import { itemId, useReviewStore } from '@/store/reviewStore'
import type { ConfidenceRating } from '@/types'

const LABELS: Record<'memorise' | 'explain' | 'other', Record<ConfidenceRating, string>> = {
  // "Difficult" here means every word was right but it took effort.
  memorise: { again: 'Completely forgot', difficult: 'Almost knew it', good: 'Difficult', easy: 'Easy' },
  explain: { again: 'Not at all', difficult: 'A little', good: 'Mostly', easy: 'Completely' },
  other: { again: 'Again', difficult: 'Difficult', good: 'Good', easy: 'Easy' },
}

interface Props {
  card: StudyCardData
  /** Show the passage before hiding it. Used when a passage is being learned, not reviewed. */
  readFirst?: boolean
  onRate: (rating: ConfidenceRating, userAnswer: string) => void
}

/**
 * Asks one question. The answer stays hidden until the student has written
 * something, chosen an option, or said they answered aloud.
 */
export function StudyCard({ card, readFirst = false, onRate }: Props) {
  // The item as it was when the question was asked, so the intervals shown match what happens.
  const [item] = useState(
    () => useReviewStore.getState().items[itemId(card)] ?? createReviewItem(card.itemType, card.refId, card.lessonId, card.chapterId),
  )
  const support = supportLevel(item)
  const [reading, setReading] = useState(readFirst)
  const [attempt, setAttempt] = useState('')
  const [aloud, setAloud] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [hintOpen, setHintOpen] = useState(support === 'extra')
  const fieldId = useId()

  const teaching = getTeaching(card.lessonId)
  const isExplain = card.itemType === 'explain'
  const arabicInput = card.kind === 'memorise' || card.itemType === 'irab'
  const isRight = (option: string) => option === card.answer || (card.alsoRight?.includes(option) ?? false)
  const correct = card.kind === 'choice' ? isRight(attempt) : undefined
  const accuracy = card.kind === 'memorise' && !aloud ? recallAccuracy(attempt, card.answer) : null
  // Help the app volunteered does not count against the student.
  const ratings = allowedRatings(card, { correct, accuracy, usedHint: hintOpen && support !== 'extra' })
  const labels = LABELS[card.kind === 'memorise' ? 'memorise' : isExplain ? 'explain' : 'other']

  const reveal = (spoken: boolean) => {
    setAloud(spoken)
    setRevealed(true)
  }

  if (reading) {
    return (
      <article className="card flex flex-col gap-4">
        <h2 className="label">Read it aloud a few times. It will be hidden when you continue.</h2>
        <ArabicText size="xl" matn>
          {card.answer}
        </ArabicText>
        <p className="text-sm text-soft">{card.question}</p>
        <button type="button" onClick={() => setReading(false)} className="btn-primary self-start">
          Hide it and recall
        </button>
      </article>
    )
  }

  return (
    <article className="card flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <span className="label">
          {card.title}
          {teaching && teaching.title !== card.title && ` · ${teaching.title}`}
        </span>
        {!card.practiceOnly && <BookmarkButton itemType={card.itemType} refId={card.refId} lessonId={card.lessonId} />}
      </div>

      {card.promptArabic && (
        <div>
          <ArabicText size={card.itemType === 'irab' ? 'xl' : 'lg'}>{card.promptArabic}</ArabicText>
          {card.promptNote && <p className="text-sm text-soft">{card.promptNote}</p>}
        </div>
      )}
      {card.kind === 'memorise' && <p className="label">Recall the Arabic of this passage</p>}
      {card.focusWord && (
        <p className="rounded-lg bg-tint px-3 py-2 text-center">
          <ArabicInline className="text-2xl">{card.focusWord}</ArabicInline>
        </p>
      )}
      <p className="font-medium">{card.question}</p>

      {card.kind === 'choice' ? (
        <div role="group" aria-label="Options" className="grid gap-2 sm:grid-cols-2">
          {card.options?.map((option) => {
            const state = !revealed ? (attempt === option ? 'picked' : 'idle') : isRight(option) ? 'right' : attempt === option ? 'wrong' : 'idle'
            return (
              <button
                key={option}
                type="button"
                dir="auto"
                disabled={revealed}
                aria-pressed={attempt === option}
                onClick={() => setAttempt(option)}
                className={`arabic rounded-lg border px-3 py-2 text-start text-lg ${
                  { idle: 'border-line hover:border-accent', picked: 'border-accent bg-tint', right: 'border-ok text-ok', wrong: 'border-bad text-bad' }[state]
                }`}
              >
                {option}
                {state === 'right' && ' ✓'}
                {state === 'wrong' && ' ✗'}
              </button>
            )
          })}
        </div>
      ) : (
        !revealed && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={fieldId} className="label">
              Your answer
            </label>
            <textarea
              id={fieldId}
              dir={arabicInput ? 'rtl' : 'auto'}
              lang={arabicInput ? 'ar' : undefined}
              rows={card.kind === 'memorise' || isExplain ? 4 : 2}
              value={attempt}
              onChange={(e) => setAttempt(e.target.value)}
              className={`field ${arabicInput ? 'arabic text-xl' : ''}`}
            />
            {card.kind === 'memorise' && <span className="text-xs text-soft">Vowel marks and hamzas are not checked.</span>}
          </div>
        )
      )}

      {!revealed && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={!attempt.trim()} onClick={() => reveal(false)} className="btn-primary">
            Check my answer
          </button>
          {card.kind !== 'choice' && (
            <button type="button" onClick={() => reveal(true)} className="btn-secondary">
              I answered aloud
            </button>
          )}
          {card.hint && support === 'normal' && !hintOpen && (
            <button type="button" onClick={() => setHintOpen(true)} className="btn text-soft hover:text-ink">
              Show a hint
            </button>
          )}
        </div>
      )}
      {!revealed && hintOpen && card.hint && (
        <p dir="auto" className="rounded-lg bg-tint px-3 py-2 text-sm">
          <span className="font-medium">Hint: </span>
          {card.hint}
        </p>
      )}

      {revealed && (
        <div className="flex flex-col gap-4 border-t border-line pt-4" aria-live="polite">
          <Feedback card={card} attempt={aloud ? '' : attempt} correct={correct} accuracy={accuracy} />

          {(support === 'extra' || correct === false) && teaching && !isExplain && (
            <details className="rounded-lg bg-tint px-3 py-2 text-sm" open={support === 'extra'}>
              <summary className="cursor-pointer font-medium">Go back over the rule</summary>
              <p className="mt-2 leading-relaxed">{teaching.explanation}</p>
              {teaching.examples[0] && (
                <div className="mt-2">
                  <ArabicText size="sm">{teaching.examples[0].arabicSentence}</ArabicText>
                  <p className="text-soft">{teaching.examples[0].translation}</p>
                </div>
              )}
            </details>
          )}

          {correct === false ? (
            <button type="button" onClick={() => onRate('again', attempt)} className="btn-primary self-start">
              {card.practiceOnly ? 'Continue' : 'Continue (this will come back today)'}
            </button>
          ) : card.practiceOnly ? (
            <button type="button" onClick={() => onRate('good', attempt)} className="btn-primary self-start">
              Next
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">
                {isExplain ? 'How confident are you that you could teach this to someone else?' : 'How well did you know it?'}
              </span>
              <RatingButtons item={item} labels={labels} allowed={ratings} hidden={card.kind === 'choice' ? ['again'] : []} onRate={(r) => onRate(r, attempt)} />
              {accuracy !== null && accuracy < 0.85 && (
                <span className="text-xs text-soft">The higher ratings open up once most of the passage is right.</span>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  )
}

function Feedback({ card, attempt, correct, accuracy }: { card: StudyCardData; attempt: string; correct?: boolean; accuracy: number | null }) {
  if (card.kind === 'memorise') {
    return (
      <div className="flex flex-col gap-2">
        {accuracy !== null && <span className="text-sm font-medium">{Math.round(accuracy * 100)}% matches</span>}
        <p dir="rtl" lang="ar" className="arabic matn text-2xl">
          {accuracy === null
            ? card.answer
            : compareRecall(attempt, card.answer).map((w, i) => (
                <span key={i} className={w.matched ? 'text-ok' : 'text-bad underline decoration-dotted underline-offset-8'}>
                  {w.word}{' '}
                </span>
              ))}
        </p>
        {accuracy !== null && accuracy < 1 && <span className="text-xs text-soft">Underlined words were missing or out of place.</span>}
      </div>
    )
  }

  if (card.kind === 'choice') {
    return (
      <div className="flex flex-col gap-1">
        <span className={`font-medium ${correct ? 'text-ok' : 'text-bad'}`}>{correct ? 'Correct' : 'Not quite'}</span>
        {card.detail && <ArabicText>{card.detail}</ArabicText>}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {attempt.trim() && (
        <div>
          <span className="label">You wrote</span>
          <p dir="auto" className="whitespace-pre-wrap text-soft">
            {attempt}
          </p>
        </div>
      )}
      <div>
        <span className="label">Model answer</span>
        {card.answerIsArabic ? <ArabicText>{card.answer}</ArabicText> : <p dir="auto" className="leading-relaxed">{card.answer}</p>}
      </div>
      {card.irabToken && attempt.trim() && (
        <ul className="flex flex-wrap gap-2 text-sm">
          {checkFullIrab(card.irabToken, attempt).map((p) => (
            <li key={p.part} className={`rounded-md border px-2 py-1 ${p.found ? 'border-ok text-ok' : 'border-bad text-bad'}`}>
              {p.part} {p.found ? '✓' : '✗'} <ArabicInline>{p.expected}</ArabicInline>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

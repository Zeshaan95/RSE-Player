import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArabicInline } from '@/components/ArabicText'
import { LessonContent } from '@/components/LessonContent'
import { StudyRunner } from '@/components/StudyRunner'
import { Message, PageHeader } from '@/components/ui'
import { irabCards, memorisationCards, recallCards, type StudyCardData } from '@/lib/cards'
import { getLesson, getNextLesson } from '@/lib/content'
import { guidedPrompts } from '@/lib/irabPractice'
import { buildReviewSession, usableItems } from '@/lib/reviewQueue'
import { useBookmarksStore } from '@/store/bookmarksStore'
import { useProgressStore } from '@/store/progressStore'
import { itemId, useReviewStore } from '@/store/reviewStore'
import { isResumable, useSessionStore } from '@/store/sessionStore'
import { useSettingsStore } from '@/store/settingsStore'
import type { Lesson, StudySession, StudySessionStep } from '@/types'

const STEPS: { id: StudySessionStep; label: string }[] = [
  { id: 'review', label: 'Review' },
  { id: 'new_lesson', label: 'New lesson' },
  { id: 'memorisation', label: 'Memorise' },
  { id: 'grammar_recall', label: 'Recall' },
  { id: 'irab', label: 'Iʿrāb' },
  { id: 'reflection', label: 'Reflect' },
]

const dueNow = () =>
  buildReviewSession(
    usableItems(useReviewStore.getState().items),
    useBookmarksStore.getState().bookmarks,
    useSettingsStore.getState().reviewSessionSizes,
  )

function startSession() {
  const lesson = getNextLesson(useProgressStore.getState().lessonsCompleted)
  const step = dueNow().length > 0 ? 'review' : lesson ? 'new_lesson' : 'reflection'
  useSessionStore.getState().start(lesson?.id ?? null, step)
}

/** The cards of a step that have not been answered yet in this session. */
function remainingCards(session: StudySession, lesson: Lesson | undefined): StudyCardData[] {
  if (session.step === 'review') return dueNow()
  if (!lesson) return []
  const cards =
    session.step === 'memorisation' ? memorisationCards(lesson) : session.step === 'grammar_recall' ? recallCards(lesson) : irabCards(guidedPrompts(lesson))
  const { items } = useReviewStore.getState()
  return cards.filter((c) => !((items[itemId(c)]?.lastReviewedAt ?? '') >= session.startedAt))
}

export function StudySessionPage() {
  const active = useSessionStore((s) => s.active)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    if (!finished && !isResumable(useSessionStore.getState().active)) startSession()
  }, [finished])

  if (finished) return <SessionComplete onRestart={() => setFinished(false)} />
  if (!isResumable(active)) return null
  return <ActiveSession session={active} onFinish={() => setFinished(true)} />
}

function ActiveSession({ session, onFinish }: { session: StudySession; onFinish: () => void }) {
  const goTo = useSessionStore((s) => s.goTo)
  const recordResult = useSessionStore((s) => s.recordResult)
  const completeLesson = useProgressStore((s) => s.completeLesson)
  const lesson = getLesson(session.lessonId)
  // Without a new lesson, a session is review and reflection.
  const steps = lesson ? STEPS : STEPS.filter((s) => s.id === 'review' || s.id === 'reflection')
  const position = steps.findIndex((s) => s.id === session.step)

  useEffect(() => window.scrollTo(0, 0), [session.step])

  const next = () => {
    if (session.step === 'irab' && lesson) completeLesson(lesson.id)
    goTo(steps[position + 1].id)
  }

  const cardStep = (intro: ReactNode, readFirst = false) => (
    <CardStep key={session.step} session={session} lesson={lesson} intro={intro} readFirst={readFirst} onAnswer={recordResult} onNext={next} />
  )

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Today's study">
        {lesson && (
          <>
            {lesson.titleEnglish} · <ArabicInline className="text-base">{lesson.titleArabic}</ArabicInline>
          </>
        )}
      </PageHeader>
      <ol className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {steps.map((s, i) => (
          <li
            key={s.id}
            aria-current={i === position ? 'step' : undefined}
            className={i === position ? 'font-semibold text-accent underline underline-offset-8' : i < position ? 'text-ink' : 'text-soft'}
          >
            {i < position && '✓ '}
            {s.label}
          </li>
        ))}
      </ol>

      {session.step === 'review' && cardStep('First, what you have already learned.')}
      {session.step === 'new_lesson' && lesson && (
        <>
          <p className="text-sm text-soft">Read this until it makes sense. You will then recall it without looking.</p>
          <LessonContent lesson={lesson} />
          <button type="button" onClick={next} className="btn-primary self-start">
            I understand it, test me
          </button>
        </>
      )}
      {session.step === 'memorisation' && cardStep('Memorise the passage you just studied, one part at a time.', true)}
      {session.step === 'grammar_recall' && cardStep('Now the rule itself, from memory.')}
      {session.step === 'irab' && cardStep('Finally, use the rule on real sentences.')}
      {session.step === 'reflection' && <Reflection onFinish={onFinish} />}
    </div>
  )
}

function CardStep({
  session,
  lesson,
  intro,
  readFirst,
  onAnswer,
  onNext,
}: {
  session: StudySession
  lesson?: Lesson
  intro: ReactNode
  readFirst: boolean
  onAnswer: (correct: boolean) => void
  onNext: () => void
}) {
  const [cards] = useState(() => remainingCards(session, lesson))
  return (
    <>
      <p className="text-sm text-soft">{intro}</p>
      <StudyRunner
        cards={cards}
        readFirst={readFirst}
        onAnswer={onAnswer}
        done={({ asked, correct }) => (
          <div className="card flex flex-col items-start gap-3">
            <p>{asked === 0 ? 'This part is done.' : `You knew ${correct} of ${asked} at the first try.`}</p>
            <button type="button" onClick={onNext} className="btn-primary">
              Continue
            </button>
          </div>
        )}
      />
    </>
  )
}

function Reflection({ onFinish }: { onFinish: () => void }) {
  const [note, setNote] = useState('')
  const finish = useSessionStore((s) => s.finish)
  return (
    <form
      className="card flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        onFinish()
        finish(note)
      }}
    >
      <label htmlFor="reflection" className="font-medium">
        What did you find difficult today?
      </label>
      <textarea id="reflection" dir="auto" rows={4} value={note} onChange={(e) => setNote(e.target.value)} className="field" />
      <p className="text-xs text-soft">You can read your notes again on the Progress page.</p>
      <button type="submit" className="btn-primary self-start">
        Finish session
      </button>
    </form>
  )
}

function SessionComplete({ onRestart }: { onRestart: () => void }) {
  const last = useSessionStore((s) => s.history.at(-1))
  return (
    <Message
      title="Today's session complete."
      actions={
        <>
          <Link to="/" className="btn-primary">
            Back to the dashboard
          </Link>
          <button type="button" onClick={onRestart} className="btn-secondary">
            Study another lesson
          </button>
        </>
      }
    >
      {last && last.itemsReviewed > 0 && `${last.itemsReviewed} answers, ${last.itemsCorrect} correct. `}
      What you learned today comes back for review tomorrow.
    </Message>
  )
}

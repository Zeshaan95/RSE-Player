import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArabicText, MixedText } from './ArabicText'
import { LessonContent } from './LessonContent'
import { ProgressBar } from './ui'
import { getTeachingSteps, splitMarked } from '@/lib/teaching'
import type { Lesson, TeachStep, Teaching, WorkStep } from '@/types'

interface Props {
  lesson: Lesson
  /** Controlled, so that a session can continue where it stopped after a refresh. */
  step: number
  onStep: (step: number) => void
  onDone: () => void
  doneLabel: string
}

/** Teaches a lesson one idea at a time: puzzle, short steps, worked example, the matn, then saying it back. */
export function LessonTeacher({ lesson, step, onStep, onDone, doneLabel }: Props) {
  const teaching = getTeachingSteps(lesson.id)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)
  // Steps the student has already finished can be passed again without answering.
  const [furthest, setFurthest] = useState(step)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [step])

  if (!teaching) {
    return (
      <>
        <LessonContent lesson={lesson} />
        <button type="button" onClick={onDone} className="btn-primary self-start">
          {doneLabel}
        </button>
      </>
    )
  }

  // The authored steps, then the matn, then saying it back.
  const total = teaching.steps.length + 2
  const current = Math.min(step, total - 1)
  const authored = teaching.steps[current]
  const title = authored?.title ?? (current === total - 1 ? 'Say it in your own words' : 'Now read it in the matn')
  const goTo = (n: number) => {
    setFurthest((f) => Math.max(f, n))
    onStep(n)
  }
  const shared = { alreadyDone: current < furthest, onNext: () => goTo(current + 1) }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-soft tabular-nums">
          Step {current + 1} of {total}
        </span>
        <ProgressBar value={current + 1} max={total} label="Progress through this lesson" />
      </div>
      <section key={current} className="card flex flex-col gap-4">
        <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold outline-none">
          {title}
        </h2>
        {authored?.kind === 'teach' && <Teach step={authored} {...shared} />}
        {authored?.kind === 'work' && <Work step={authored} {...shared} />}
        {!authored && current < total - 1 && <Matn lesson={lesson} {...shared} />}
        {current === total - 1 && <SayItBack lesson={lesson} teaching={teaching} onDone={onDone} doneLabel={doneLabel} />}
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        {current > 0 ? (
          <button type="button" onClick={() => goTo(current - 1)} className="text-soft underline">
            Go back a step
          </button>
        ) : (
          <span />
        )}
        {current < total - 1 && (
          <button type="button" onClick={onDone} className="text-soft underline">
            I already know this, skip the teaching
          </button>
        )}
      </div>
    </div>
  )
}

function Marked({ children }: { children: string }) {
  return splitMarked(children).map((p, i) =>
    p.marked ? (
      <mark key={i} className="rounded bg-tint text-accent">
        {p.text}
      </mark>
    ) : (
      p.text
    ),
  )
}

function Next({ children = 'Continue', onClick }: { children?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="btn-primary self-start">
      {children}
    </button>
  )
}

interface StepProps {
  alreadyDone: boolean
  onNext: () => void
}

/** Options that begin in Arabic are set in the Arabic font, from right to left. */
const startsInArabic = (text: string) => /^[^A-Za-zĀ-ž]*[\u0621-\u064A]/.test(text)

function Teach({ step, alreadyDone, onNext }: StepProps & { step: TeachStep }) {
  const [tried, setTried] = useState<string[]>([])
  const { question, options, answer } = step.ask
  const solved = tried.includes(answer)
  const last = options.find((o) => o.text === tried.at(-1))

  return (
    <>
      {step.say.map((p) => (
        <p key={p} className="max-w-prose leading-relaxed">
          <MixedText>{p}</MixedText>
        </p>
      ))}
      {step.show && (
        <ul className="rounded-lg border border-line">
          {step.show.map((e) => (
            <li key={e.arabic} className="border-b border-line px-3 py-2 last:border-0">
              <ArabicText>
                <Marked>{e.arabic}</Marked>
              </ArabicText>
              <p className="text-sm text-soft">
                <MixedText>{e.english}</MixedText>
              </p>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <p className="font-medium">
          <MixedText>{question}</MixedText>
        </p>
        <div role="group" aria-label="Options" className="grid gap-2">
          {options.map(({ text }) => {
            const chosen = tried.includes(text)
            const right = chosen && text === answer
            const arabic = startsInArabic(text)
            return (
              <button
                key={text}
                type="button"
                dir={arabic ? 'rtl' : 'ltr'}
                lang={arabic ? 'ar' : undefined}
                disabled={chosen || solved}
                onClick={() => setTried((t) => [...t, text])}
                className={`rounded-lg border px-3 py-2 text-start ${arabic ? 'arabic text-xl' : ''} ${
                  right ? 'border-ok text-ok' : chosen ? 'border-bad text-bad' : 'border-line enabled:hover:border-accent'
                }`}
              >
                {arabic ? text : <MixedText>{text}</MixedText>}
                {right && ' ✓'}
                {chosen && !right && ' ✗'}
              </button>
            )
          })}
        </div>
        <div aria-live="polite">
          {last && (
            <p className="max-w-prose rounded-lg bg-tint px-3 py-2 leading-relaxed">
              {!solved && <span className="font-medium">Not quite. </span>}
              <MixedText>{last.feedback}</MixedText>
              {!solved && <span className="font-medium"> Try again.</span>}
            </p>
          )}
        </div>
      </div>
      {(solved || alreadyDone) && <Next onClick={onNext} />}
    </>
  )
}

/** Shows how many of a list have been opened, one at a time. */
function useReveal(count: number, alreadyDone: boolean) {
  const [open, setOpen] = useState(alreadyDone ? count : 0)
  return { open, finished: open >= count, revealNext: () => setOpen((n) => n + 1) }
}

function Work({ step, alreadyDone, onNext }: StepProps & { step: WorkStep }) {
  const { open, finished, revealNext } = useReveal(step.parts.length, alreadyDone)
  return (
    <>
      <p className="text-sm text-soft">Answer each question aloud before you look.</p>
      <div className="rounded-lg bg-tint px-3 py-2">
        <ArabicText size="lg">{step.arabic}</ArabicText>
        <p className="text-sm text-soft">{step.english}</p>
      </div>
      <ol className="flex flex-col gap-3" aria-live="polite">
        {step.parts.slice(0, open + 1).map((p, i) => (
          <li key={p.question} className="flex max-w-prose flex-col gap-1.5">
            <p className="font-medium">
              {i + 1}. <MixedText>{p.question}</MixedText>
            </p>
            {i < open ? (
              <p className="border-s-2 border-accent ps-3 leading-relaxed">
                <MixedText>{p.answer}</MixedText>
              </p>
            ) : (
              <button type="button" onClick={revealNext} className="btn-secondary self-start">
                Show the answer
              </button>
            )}
          </li>
        ))}
      </ol>
      {finished && <Next onClick={onNext} />}
    </>
  )
}

function Matn({ lesson, alreadyDone, onNext }: StepProps & { lesson: Lesson }) {
  const sections = lesson.memorisationSections
  const { open, finished, revealNext } = useReveal(sections.length, alreadyDone)
  return (
    <>
      <p className="max-w-prose text-sm text-soft">
        These are the words of Ibn Ājurrūm. You know the ideas now, so read each line aloud and say what it means before you look.
      </p>
      <ol className="flex flex-col gap-4" aria-live="polite">
        {sections.slice(0, open + 1).map((s, i) => (
          <li key={s.id} className="flex flex-col gap-2 border-t border-line pt-3 first:border-0 first:pt-0">
            <ArabicText size="lg" matn>
              {s.arabicText}
            </ArabicText>
            {i < open ? (
              <p className="max-w-prose text-soft">{s.translation}</p>
            ) : (
              <button type="button" onClick={revealNext} className="btn-secondary self-start">
                Show the meaning
              </button>
            )}
          </li>
        ))}
      </ol>
      {finished && <Next onClick={onNext} />}
    </>
  )
}

function SayItBack({ lesson, teaching, onDone, doneLabel }: { lesson: Lesson; teaching: Teaching; onDone: () => void; doneLabel: string }) {
  const [text, setText] = useState('')
  const [compared, setCompared] = useState(false)
  const id = useId()
  return (
    <>
      <label htmlFor={id} className="max-w-prose leading-relaxed">
        Explain this lesson as if to a friend who has never studied grammar. If you get stuck, you have found what to go back to.
      </label>
      <textarea id={id} dir="auto" rows={4} value={text} readOnly={compared} onChange={(e) => setText(e.target.value)} className="field" />
      {!compared ? (
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={!text.trim()} onClick={() => setCompared(true)} className="btn-primary">
            Compare
          </button>
          <button type="button" onClick={() => setCompared(true)} className="btn-secondary">
            I said it aloud
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-lg bg-tint px-4 py-3" aria-live="polite">
            <h3 className="font-medium">Did you mention these?</h3>
            <ul className="mt-1 list-disc ps-5">
              {teaching.takeaways.map((t) => (
                <li key={t} className="max-w-prose py-1 leading-relaxed">
                  <MixedText>{t}</MixedText>
                </li>
              ))}
            </ul>
          </div>
          <Next onClick={onDone}>{doneLabel}</Next>
          <details>
            <summary className="cursor-pointer text-sm text-soft underline">Read the full notes, with the key terms</summary>
            <div className="mt-3 flex flex-col gap-4">
              <LessonContent lesson={lesson} />
            </div>
          </details>
        </>
      )}
    </>
  )
}

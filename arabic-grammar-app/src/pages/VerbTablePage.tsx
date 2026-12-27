import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArabicInline } from '@/components/ArabicText'
import { StudyRunner } from '@/components/StudyRunner'
import { VerbTable } from '@/components/VerbTable'
import { Message } from '@/components/ui'
import { buildCard, isCard } from '@/lib/cards'
import { TENSES, getPattern, getVerb, isTense, nameOf, verbs } from '@/lib/verbs'
import { useReviewStore } from '@/store/reviewStore'
import type { Tense } from '@/types'

export function VerbTablePage() {
  const verb = getVerb(useParams().verbId)
  const [params, setParams] = useSearchParams()
  const recite = params.get('recite') ?? undefined
  const shown = params.get('tense') ?? undefined

  if (!verb) return <Message title="Verb not found" actions={<Link to="/verbs" className="btn-primary">See all verbs</Link>} />

  const tense: Tense = isTense(recite) ? recite : isTense(shown) ? shown : 'past'
  const refId = `table:${verb.id}:${tense}`
  const next = verbs[(verbs.indexOf(verb) + 1) % verbs.length]

  if (isTense(recite)) {
    // A table the student has never recited is shown first.
    const isNew = !useReviewStore.getState().items[`verb:${refId}`]
    return (
      <div className="flex flex-col gap-5">
        <Link to="/verbs" className="text-sm text-soft underline">
          All verbs
        </Link>
        <StudyRunner
          key={refId}
          cards={[buildCard('verb', refId)].filter(isCard)}
          readFirst={isNew}
          done={({ correct }) => (
            <Message
              title={correct ? 'Well recited' : 'Keep going'}
              actions={
                <>
                  <Link to={`/verbs/table/${next.id}?recite=${tense}`} className="btn-primary">
                    Next verb: <ArabicInline>{nameOf(next)}</ArabicInline>
                  </Link>
                  <button type="button" onClick={() => setParams({ tense })} className="btn-secondary">
                    See this table
                  </button>
                </>
              }
            >
              This table will come back in your reviews.
            </Message>
          )}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Link to="/verbs" className="text-sm text-soft underline">
          All verbs
        </Link>
        <h1>
          <ArabicInline className="text-3xl">{nameOf(verb)}</ArabicInline>
        </h1>
        <p className="text-sm text-soft">
          {verb.meaning} · root {[...verb.root].join(' ')} · <ArabicInline className="text-base">{getPattern(verb).titleArabic}</ArabicInline>
        </p>
        {verb.note && <p className="text-sm text-soft">{verb.note}</p>}
      </header>
      <div role="group" aria-label="Tense" className="flex flex-wrap gap-2">
        {TENSES.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={t.id === tense}
            onClick={() => setParams({ tense: t.id }, { replace: true })}
            className={`${t.id === tense ? 'btn-primary' : 'btn-secondary'} px-3 py-2`}
          >
            {t.english}
          </button>
        ))}
      </div>
      <section className="card flex flex-col gap-4">
        <VerbTable verb={verb} tense={tense} />
        <button type="button" onClick={() => setParams({ recite: tense })} className="btn-primary self-start">
          Recite it from memory
        </button>
      </section>
    </div>
  )
}

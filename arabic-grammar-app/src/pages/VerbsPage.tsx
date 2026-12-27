import { Link } from 'react-router-dom'
import { ArabicInline } from '@/components/ArabicText'
import { PageHeader } from '@/components/ui'
import { nameOf, patterns, verbTopics, verbs } from '@/lib/verbs'
import { useReviewStore } from '@/store/reviewStore'
import type { ReviewItem, Tense } from '@/types'

const DRILLS = [
  { mode: 'form', title: 'Which form?', text: 'Given a pronoun, choose the right form.' },
  { mode: 'person', title: 'Who is it?', text: 'Given a form, say who it is for.' },
  { mode: 'pattern', title: 'Past to present', text: 'Recall the vowel of the present tense.' },
  { mode: 'command', title: 'Make the command', text: 'Choose the right hamzah and ending.' },
]

const SHOWN: [Tense, string][] = [
  ['past', 'Past'],
  ['present', 'Present'],
  ['command', 'Command'],
]

function progressMark(item: ReviewItem | undefined): string {
  if (!item?.lastReviewedAt) return ''
  return item.status === 'mastered' || item.status === 'review' ? ' ✓' : ' …'
}

export function VerbsPage() {
  const items = useReviewStore((s) => s.items)
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Verbs">
        How verbs are built and conjugated. This is ṣarf, the companion to the grammar of the matn. Repeat the tables until you no longer have to think.
      </PageHeader>

      <section className="card flex flex-col">
        <h2 className="pb-2 font-medium">Learn</h2>
        {verbTopics.map((t, i) => (
          <Link key={t.id} to={`/verbs/learn/${t.id}`} className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line py-2.5 text-sm hover:text-accent">
            <span>
              {i + 1}. {t.titleEnglish}
            </span>
            <ArabicInline className="text-lg">{t.titleArabic}</ArabicInline>
          </Link>
        ))}
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-medium">Quick practice</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {DRILLS.map((d) => (
            <Link key={d.mode} to={`/verbs/practice/${d.mode}`} className="rounded-lg border border-line p-3 hover:border-accent">
              <span className="block font-medium">{d.title}</span>
              <span className="text-sm text-soft">{d.text}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="card flex flex-col gap-4">
        <div>
          <h2 className="font-medium">Recite the tables</h2>
          <p className="text-sm text-soft">
            {verbs.length} regular verbs in the six patterns. ✓ means you know that table, … means you are still learning it.
          </p>
        </div>
        {patterns.map((p) => (
          <div key={p.id}>
            <h3 className="flex flex-wrap items-baseline gap-x-3">
              <ArabicInline className="text-xl">{p.titleArabic}</ArabicInline>
              <span className="text-xs text-soft">{p.note}</span>
            </h3>
            <ul>
              {verbs
                .filter((v) => v.pattern === p.id)
                .map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line py-2">
                    <Link to={`/verbs/table/${v.id}`} className="hover:text-accent">
                      <ArabicInline className="text-xl">{nameOf(v)}</ArabicInline> <span className="text-sm text-soft">{v.meaning}</span>
                    </Link>
                    <span className="flex flex-wrap gap-2">
                      {SHOWN.map(([tense, label]) => (
                        <Link
                          key={tense}
                          to={`/verbs/table/${v.id}?recite=${tense}`}
                          className="rounded-md border border-line px-2 py-1 text-xs hover:border-accent"
                        >
                          {label}
                          {progressMark(items[`verb:table:${v.id}:${tense}`])}
                        </Link>
                      ))}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  )
}

import { useDeferredValue, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui'
import { searchContent } from '@/lib/content'
import { nameOf } from '@/lib/verbs'
import { useUserContentStore } from '@/store/userContentStore'

interface Result {
  id: string
  to: string
  title: string
  note?: string
}

const MAX_SHOWN = 12

function Results({ title, results }: { title: string; results: Result[] }) {
  if (results.length === 0) return null
  return (
    <section className="card">
      <h2 className="pb-2 font-medium">
        {title} <span className="font-normal text-soft">({results.length})</span>
      </h2>
      <ul>
        {results.slice(0, MAX_SHOWN).map((r) => (
          <li key={r.id} className="border-t border-line">
            <Link to={r.to} className="block py-2.5 hover:text-accent">
              <span dir="auto" className="arabic line-clamp-2 text-lg">
                {r.title}
              </span>
              {r.note && <span className="line-clamp-2 text-sm text-soft">{r.note}</span>}
            </Link>
          </li>
        ))}
      </ul>
      {results.length > MAX_SHOWN && <p className="text-xs text-soft">Showing the first {MAX_SHOWN}. Add a word to narrow it down.</p>}
    </section>
  )
}

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const deferred = useDeferredValue(query)
  const userExamples = useUserContentStore((s) => s.userExamples)
  const r = useMemo(() => searchContent(deferred, userExamples), [deferred, userExamples])
  const found = Object.values(r).some((list) => list.length > 0)

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Search">Search in Arabic or English. Vowel marks and hamzas make no difference.</PageHeader>
      <input
        type="search"
        aria-label="Search"
        autoFocus
        dir="auto"
        value={query}
        onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
        placeholder="فاعل, nominative, kana…"
        className="field text-lg"
      />
      {query.trim() && !found && <p className="text-sm text-soft">Nothing found for “{query}”.</p>}
      <Results title="Key terms" results={r.keyTerms.map(({ term, lesson }) => ({ id: term.id, to: `/lesson/${lesson.id}`, title: term.arabic, note: `${term.english}. ${term.definition}` }))} />
      <Results title="Chapters" results={r.chapters.map((c) => ({ id: c.id, to: `/lesson/${c.lessons[0].id}`, title: c.titleArabic, note: c.titleEnglish }))} />
      <Results title="Lessons" results={r.lessons.map((l) => ({ id: l.id, to: `/lesson/${l.id}`, title: l.titleArabic, note: l.titleEnglish }))} />
      <Results title="Matn" results={r.sections.map((s) => ({ id: s.id, to: `/lesson/${s.lessonId}`, title: s.arabicText, note: s.translation }))} />
      <Results title="Verbs" results={r.verbs.map((v) => ({ id: v.id, to: `/verbs/table/${v.id}`, title: nameOf(v), note: v.meaning }))} />
      <Results title="Verb topics" results={r.verbTopics.map((t) => ({ id: t.id, to: `/verbs/learn/${t.id}`, title: t.titleArabic, note: t.titleEnglish }))} />
      <Results title="Examples" results={r.examples.map((e) => ({ id: e.id, to: `/examples?lesson=${e.lessonId}`, title: e.arabicSentence, note: e.translation }))} />
      <Results title="Practice questions" results={r.questions.map((q) => ({ id: q.id, to: `/lesson/${q.lessonId}/recall`, title: q.questionEnglish }))} />
      <Results title="Iʿrāb sentences" results={r.exercises.map((e) => ({ id: e.id, to: `/lesson/${e.lessonId}`, title: e.sentenceArabic, note: e.translation }))} />
    </div>
  )
}

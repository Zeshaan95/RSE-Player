import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ExampleCard } from '@/components/ExampleCard'
import { PageHeader } from '@/components/ui'
import { allExamples, chapters } from '@/lib/content'
import { useBookmarksStore } from '@/store/bookmarksStore'
import { useUserContentStore } from '@/store/userContentStore'

function LessonOptions() {
  return chapters.map((c) => (
    <optgroup key={c.id} label={`${c.number}. ${c.titleEnglish}`}>
      {c.lessons.map((l) => (
        <option key={l.id} value={l.id}>
          {l.titleEnglish}
        </option>
      ))}
    </optgroup>
  ))
}

const EMPTY = { arabicSentence: '', translation: '', irabAnswer: '' }

export function ExampleBankPage() {
  const [params, setParams] = useSearchParams()
  const lessonId = params.get('lesson') ?? ''
  const [difficultOnly, setDifficultOnly] = useState(false)
  const bookmarks = useBookmarksStore((s) => s.bookmarks)
  const { userExamples, addExample, removeExample } = useUserContentStore()
  const [draft, setDraft] = useState(EMPTY)
  const [draftLesson, setDraftLesson] = useState(lessonId || chapters[0].lessons[0].id)

  const shown = [...userExamples, ...allExamples].filter(
    (e) => (!lessonId || e.lessonId === lessonId) && (!difficultOnly || bookmarks.some((b) => b.itemType === 'example' && b.refId === e.id)),
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    addExample({
      lessonId: draftLesson,
      arabicSentence: draft.arabicSentence.trim(),
      translation: draft.translation.trim(),
      irabAnswer: draft.irabAnswer.trim() || undefined,
    })
    setDraft(EMPTY)
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Example bank">Give the iʿrāb yourself, then compare it with the answer.</PageHeader>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="label">Lesson</span>
          <select value={lessonId} onChange={(e) => setParams(e.target.value ? { lesson: e.target.value } : {})} className="field">
            <option value="">All lessons</option>
            <LessonOptions />
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={difficultOnly} onChange={(e) => setDifficultOnly(e.target.checked)} className="size-4 accent-accent" />
          Only examples I marked difficult
        </label>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {shown.map((e) => (
          <ExampleCard key={e.id} example={e} showLesson onRemove={e.isUserAdded ? () => removeExample(e.id) : undefined} />
        ))}
      </div>
      {shown.length === 0 && <p className="text-sm text-soft">No examples match.</p>}

      <form onSubmit={submit} className="card flex flex-col gap-3">
        <h2 className="font-medium">Add your own example</h2>
        <label className="flex flex-col gap-1">
          <span className="label">Lesson it belongs to</span>
          <select value={draftLesson} onChange={(e) => setDraftLesson(e.target.value)} className="field text-sm">
            <LessonOptions />
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="label">Arabic sentence</span>
          <input required dir="rtl" lang="ar" value={draft.arabicSentence} onChange={(e) => setDraft({ ...draft, arabicSentence: e.target.value })} className="field arabic text-xl" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="label">Translation</span>
          <input required value={draft.translation} onChange={(e) => setDraft({ ...draft, translation: e.target.value })} className="field text-sm" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="label">Its iʿrāb (optional)</span>
          <textarea dir="rtl" lang="ar" rows={2} value={draft.irabAnswer} onChange={(e) => setDraft({ ...draft, irabAnswer: e.target.value })} className="field arabic text-lg" />
        </label>
        <button type="submit" className="btn-primary self-start">
          Add example
        </button>
      </form>
    </div>
  )
}

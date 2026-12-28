import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArabicInline } from '@/components/ArabicText'
import { LessonTeacher } from '@/components/LessonTeacher'
import { Message } from '@/components/ui'
import { getLesson } from '@/lib/content'

/** The guided teaching of any lesson, outside the daily session. */
export function LessonLearnPage() {
  const lesson = getLesson(useParams().lessonId)
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  if (!lesson) return <Message title="Lesson not found" actions={<Link to="/curriculum" className="btn-primary">See all lessons</Link>} />
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Link to={`/lesson/${lesson.id}`} className="text-sm text-soft underline">
          Back to the lesson page
        </Link>
        <h1>
          <ArabicInline className="block text-left text-2xl">{lesson.titleArabic}</ArabicInline>
          <span className="text-lg font-medium">{lesson.titleEnglish}</span>
        </h1>
      </header>
      <LessonTeacher lesson={lesson} step={step} onStep={setStep} onDone={() => navigate(`/lesson/${lesson.id}/recall`)} doneLabel="Test me" />
    </div>
  )
}

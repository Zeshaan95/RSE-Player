import { Link, useParams } from 'react-router-dom'
import { StudyRunner } from '@/components/StudyRunner'
import { Message, PageHeader } from '@/components/ui'
import { buildCard, isCard, memorisationCards, recallCards, type StudyCardData } from '@/lib/cards'
import { getLesson } from '@/lib/content'
import type { Lesson } from '@/types'

type Mode = 'memorise' | 'recall' | 'explain'

const MODES: Record<Mode, { title: string; cards: (l: Lesson) => StudyCardData[] }> = {
  memorise: { title: 'Memorise the matn', cards: memorisationCards },
  recall: { title: 'Answer from memory', cards: recallCards },
  explain: { title: 'Explain it yourself', cards: (l) => [buildCard('explain', l.id)].filter(isCard) },
}

/** Practises one lesson in one way, outside the daily session. */
export function LessonPracticePage({ mode }: { mode: Mode }) {
  const lesson = getLesson(useParams().lessonId)
  if (!lesson || lesson.isPlaceholder) {
    return <Message title="Lesson not found" actions={<Link to="/curriculum" className="btn-primary">See all lessons</Link>} />
  }
  const { title, cards } = MODES[mode]
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={title}>
        <Link to={`/lesson/${lesson.id}`} className="underline">
          {lesson.titleEnglish}
        </Link>
      </PageHeader>
      <StudyRunner
        cards={cards(lesson)}
        readFirst={mode === 'memorise'}
        done={({ asked, correct }) => (
          <Message
            title="Done"
            actions={
              <>
                <Link to={`/lesson/${lesson.id}`} className="btn-primary">
                  Back to the lesson
                </Link>
                {mode === 'explain' && (
                  <Link to="/explain" className="btn-secondary">
                    Explain another
                  </Link>
                )}
              </>
            }
          >
            {mode === 'explain' ? 'This concept will come back in your reviews.' : `You knew ${correct} of ${asked} at the first try.`}
          </Message>
        )}
      />
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { StudyRunner } from '@/components/StudyRunner'
import { Message, PageHeader } from '@/components/ui'
import { irabCards } from '@/lib/cards'
import { allExercises } from '@/lib/content'
import { LEVELS, LEVEL_DESCRIPTIONS, choosePractice, promptsForLevel } from '@/lib/irabPractice'
import { accuracy } from '@/lib/progressStats'
import { useProgressStore } from '@/store/progressStore'
import { useReviewStore } from '@/store/reviewStore'
import type { IrabLevel } from '@/types'

export function IrabPracticePage() {
  const params = useParams()
  const level = LEVELS.find((l) => String(l) === params.level)
  if (!level) return <Message title="There is no such level" actions={<Link to="/irab" className="btn-primary">See the levels</Link>} />
  return <Practice key={level} level={level} />
}

function Practice({ level }: { level: IrabLevel }) {
  const completed = useProgressStore((s) => s.lessonsCompleted)
  const studied = useMemo(() => allExercises.filter((e) => completed.includes(e.lessonId)), [completed])
  const hasStudied = promptsForLevel(studied, level).length > 0
  const [wholeBook, setWholeBook] = useState(!hasStudied)
  const [round, setRound] = useState(0)

  const cards = useMemo(
    () =>
      irabCards(
        choosePractice(
          wholeBook ? allExercises : studied,
          level,
          useReviewStore.getState().items,
          accuracy(useProgressStore.getState().irabSkillProgress[level]),
        ),
      ),
    // A new set is chosen for each round, not after every answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [wholeBook, round, level],
  )

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={`Level ${level}: ${LEVEL_DESCRIPTIONS[level].title}`}>{LEVEL_DESCRIPTIONS[level].description}</PageHeader>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={wholeBook} disabled={!hasStudied} onChange={(e) => setWholeBook(e.target.checked)} className="size-4 accent-accent" />
        Include sentences from lessons I have not studied
      </label>
      <StudyRunner
        key={`${round}-${wholeBook}`}
        cards={cards}
        done={({ asked, correct }) => (
          <Message
            title="Set complete"
            actions={
              <>
                <button type="button" onClick={() => setRound((r) => r + 1)} className="btn-primary">
                  Another set
                </button>
                <Link to="/irab" className="btn-secondary">
                  All levels
                </Link>
              </>
            }
          >
            You knew {correct} of {asked} at the first try.
          </Message>
        )}
      />
    </div>
  )
}

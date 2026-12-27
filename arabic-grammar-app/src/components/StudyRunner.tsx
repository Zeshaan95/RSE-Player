import { useState, type ReactNode } from 'react'
import { StudyCard } from './StudyCard'
import { TableCard } from './TableCard'
import { useGrade } from '@/hooks/useGrade'
import type { StudyCardData } from '@/lib/cards'

const MAX_TRIES = 3

interface Props {
  /** Read once, when the runner appears. Give the runner a new `key` to start a different set. */
  cards: StudyCardData[]
  readFirst?: boolean
  onAnswer?: (correct: boolean) => void
  /** Shown when there is nothing (left) to do. */
  done: (result: { asked: number; correct: number }) => ReactNode
}

/** Goes through a set of cards. A forgotten card returns at the end of the set. */
export function StudyRunner({ cards, readFirst, onAnswer, done }: Props) {
  const [queue, setQueue] = useState(() => cards.map((card) => ({ card, tries: 1 })))
  const [index, setIndex] = useState(0)
  const [correctFirst, setCorrectFirst] = useState(0)
  const grade = useGrade()

  const current = queue[index]
  if (!current) return done({ asked: cards.length, correct: correctFirst })

  const Card = current.card.kind === 'recite' ? TableCard : StudyCard
  return (
    <div className="flex flex-col gap-3">
      <span className="text-xs text-soft tabular-nums">
        {index + 1} of {queue.length}
        {current.tries > 1 && ' · another try'}
      </span>
      <Card
        key={index}
        card={current.card}
        readFirst={readFirst}
        onRate={(rating, answer) => {
          const correct = grade(current.card, rating, answer)
          onAnswer?.(correct)
          if (correct && current.tries === 1) setCorrectFirst((n) => n + 1)
          if (!correct && current.tries < MAX_TRIES) setQueue((q) => [...q, { card: current.card, tries: current.tries + 1 }])
          setIndex((i) => i + 1)
        }}
      />
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { StudyRunner } from '@/components/StudyRunner'
import { Message, PageHeader } from '@/components/ui'
import { verbPractice } from '@/lib/verbCards'
import type { VerbPracticeMode } from '@/types'

const TITLES: Record<VerbPracticeMode, string> = {
  form: 'Which form?',
  person: 'Who is it?',
  pattern: 'Past to present',
  command: 'Make the command',
}
const isMode = (m: string | undefined): m is VerbPracticeMode => m !== undefined && m in TITLES

export function VerbPracticePage() {
  const { mode } = useParams()
  if (!isMode(mode)) return <Message title="Practice not found" actions={<Link to="/verbs" className="btn-primary">Back to verbs</Link>} />
  return <Practice mode={mode} />
}

function Practice({ mode }: { mode: VerbPracticeMode }) {
  const [round, setRound] = useState(0)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a new random set for each round
  const cards = useMemo(() => verbPractice(mode), [mode, round])
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={TITLES[mode]}>
        <Link to="/verbs" className="underline">
          Verbs
        </Link>
      </PageHeader>
      <StudyRunner
        key={`${mode}-${round}`}
        cards={cards}
        done={({ asked, correct }) => (
          <Message
            title="Set complete"
            actions={
              <>
                <button type="button" onClick={() => setRound((r) => r + 1)} className="btn-primary">
                  Another set
                </button>
                <Link to="/verbs" className="btn-secondary">
                  Back to verbs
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

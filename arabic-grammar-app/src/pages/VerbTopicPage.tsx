import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArabicInline, ArabicText } from '@/components/ArabicText'
import { StudyRunner } from '@/components/StudyRunner'
import { Message } from '@/components/ui'
import { recallCards } from '@/lib/cards'
import { getVerbTopic, verbTopics } from '@/lib/verbs'
import type { VerbTopic } from '@/types'

function practiceLink({ practise }: VerbTopic): string | undefined {
  if (practise?.mode) return `/verbs/practice/${practise.mode}`
  return practise?.tense && `/verbs/table/nasara?recite=${practise.tense}`
}

export function VerbTopicPage() {
  const topic = getVerbTopic(useParams().topicId)
  const [testing, setTesting] = useState(false)
  if (!topic) return <Message title="Topic not found" actions={<Link to="/verbs" className="btn-primary">See all verb topics</Link>} />

  const next = verbTopics[verbTopics.indexOf(topic) + 1]
  const practice = practiceLink(topic)

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Link to="/verbs" className="text-sm text-soft underline">
          Verbs
        </Link>
        <h1>
          <ArabicInline className="block text-left text-2xl">{topic.titleArabic}</ArabicInline>
          <span className="text-lg font-medium">{topic.titleEnglish}</span>
        </h1>
      </header>

      {testing ? (
        <StudyRunner
          cards={recallCards(topic)}
          done={({ asked, correct }) => (
            <Message
              title="Done"
              actions={
                <>
                  {practice && (
                    <Link to={practice} className="btn-primary">
                      Practise this
                    </Link>
                  )}
                  {next && (
                    <Link to={`/verbs/learn/${next.id}`} onClick={() => setTesting(false)} className={practice ? 'btn-secondary' : 'btn-primary'}>
                      Next: {next.titleEnglish}
                    </Link>
                  )}
                </>
              }
            >
              You knew {correct} of {asked} at the first try. These questions will come back in your reviews.
            </Message>
          )}
        />
      ) : (
        <>
          <section className="card flex max-w-none flex-col gap-3">
            {topic.explanation.map((p) => (
              <p key={p} className="max-w-prose leading-relaxed">
                {p}
              </p>
            ))}
          </section>
          <section className="card flex flex-col">
            <h2 className="label pb-2">Examples</h2>
            {topic.examples.map((e) => (
              <div key={e.arabicSentence} className="border-t border-line py-2">
                <ArabicText>{e.arabicSentence}</ArabicText>
                <p className="text-sm text-soft">{e.translation}</p>
              </div>
            ))}
          </section>
          <button type="button" onClick={() => setTesting(true)} className="btn-primary self-start">
            Test me
          </button>
        </>
      )}
    </div>
  )
}

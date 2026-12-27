import { Link } from 'react-router-dom'
import { PageHeader, ProgressBar, Stat } from '@/components/ui'
import { useItems } from '@/hooks/useItems'
import { LEVELS, LEVEL_DESCRIPTIONS } from '@/lib/irabPractice'
import { currentStreak, percent, summarise } from '@/lib/progressStats'
import { verbs } from '@/lib/verbs'
import { useProgressStore } from '@/store/progressStore'
import { useSessionStore } from '@/store/sessionStore'

const formatMinutes = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`)

export function ProgressPage() {
  const progress = useProgressStore()
  const stats = summarise(progress, useItems())
  const history = useSessionStore((s) => s.history)
  const { reviewAccuracy } = progress
  const streak = currentStreak(progress)

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Progress">
        Something counts as mastered after three successful reviews in a row and a gap of at least 30 days.
      </PageHeader>

      <section className="card flex flex-col gap-4">
        {(
          [
            ['Chapters completed', stats.chaptersDone, stats.chaptersTotal],
            ['Lessons and concepts studied', stats.lessonsDone, stats.lessonsTotal],
            ['Concepts mastered', stats.conceptsMastered, stats.lessonsTotal],
            ['Matn passages memorised', stats.passagesMemorised, stats.passagesTotal],
            // Past, present and command for each verb.
            ['Verb tables known', stats.tablesKnown, verbs.length * 3],
          ] as const
        ).map(([label, value, max]) => (
          <div key={label} className="flex flex-col gap-1.5">
            <div className="flex justify-between text-sm">
              <span>{label}</span>
              <span className="text-soft tabular-nums">
                {value} of {max} ({percent(value, max)}%)
              </span>
            </div>
            <ProgressBar value={value} max={max} label={label} />
          </div>
        ))}
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat
          label="Answers correct"
          value={reviewAccuracy.attempts ? `${percent(reviewAccuracy.correct, reviewAccuracy.attempts)}%` : 'None yet'}
          note={reviewAccuracy.attempts ? `of ${reviewAccuracy.attempts}` : undefined}
        />
        <Stat label="Longest time remembered" value={`${progress.longestRetentionDays} days`} />
        <Stat label="Total study time" value={formatMinutes(stats.totalMinutes)} />
        <Stat label="Study streak" value={`${streak} day${streak === 1 ? '' : 's'}`} />
        <Stat label="Difficult topics" value={stats.difficult.length} note={<Link to="/bookmarks" className="underline">See them</Link>} />
        <Stat label="Forgotten, being relearned" value={stats.forgotten.length} />
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-medium">Iʿrāb accuracy</h2>
        {LEVELS.map((level) => {
          const { attempts, correct } = progress.irabSkillProgress[level]
          return (
            <div key={level} className="flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between">
                <span>
                  {level}. {LEVEL_DESCRIPTIONS[level].title}
                </span>
                <span className="text-soft tabular-nums">{attempts ? `${percent(correct, attempts)}% of ${attempts}` : 'Not started'}</span>
              </div>
              <ProgressBar value={correct} max={attempts} label={`Level ${level} accuracy`} />
            </div>
          )
        })}
      </section>

      <section className="card flex flex-col">
        <h2 className="pb-2 font-medium">Your study sessions</h2>
        {history.length === 0 && <p className="text-sm text-soft">Your finished sessions and reflections will appear here.</p>}
        {history
          .slice(-20)
          .reverse()
          .map((s) => (
            <div key={s.id} className="border-t border-line py-2.5 text-sm">
              <span className="text-soft">
                {new Date(s.completedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })} · {s.itemsCorrect} of{' '}
                {s.itemsReviewed} correct
              </span>
              {s.reflectionNote && (
                <p dir="auto" className="whitespace-pre-wrap">
                  {s.reflectionNote}
                </p>
              )}
            </div>
          ))}
      </section>
    </div>
  )
}

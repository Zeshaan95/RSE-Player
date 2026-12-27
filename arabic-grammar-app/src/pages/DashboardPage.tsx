import { Link } from 'react-router-dom'
import { ArabicText } from '@/components/ArabicText'
import { PageHeader, ProgressBar, Stat } from '@/components/ui'
import { useItems } from '@/hooks/useItems'
import { lessonItems } from '@/lib/cards'
import { getChapter, getLesson, getNextLesson } from '@/lib/content'
import { dateKey, daysBetween } from '@/lib/date'
import { LEVELS } from '@/lib/irabPractice'
import { currentStreak, minutesOn, percent, summarise } from '@/lib/progressStats'
import { dueByBucket, nextDueAt } from '@/lib/reviewQueue'
import { useProgressStore } from '@/store/progressStore'
import { isResumable, useSessionStore } from '@/store/sessionStore'

function describeDay(iso: string | undefined): string {
  if (!iso) return 'None yet'
  const days = daysBetween(dateKey(), dateKey(new Date(iso)))
  return days === 0 ? 'Later today' : days === 1 ? 'Tomorrow' : `In ${days} days`
}

export function DashboardPage() {
  const progress = useProgressStore()
  const items = useItems()
  const active = useSessionStore((s) => s.active)
  const resuming = isResumable(active)

  const next = resuming && active.lessonId ? getLesson(active.lessonId) : getNextLesson(progress.lessonsCompleted)
  const stats = summarise(progress, items)
  const due = dueByBucket(items)
  const minutes = minutesOn(progress)
  const irab = LEVELS.reduce(
    (sum, l) => ({
      attempts: sum.attempts + progress.irabSkillProgress[l].attempts,
      correct: sum.correct + progress.irabSkillProgress[l].correct,
    }),
    { attempts: 0, correct: 0 },
  )
  const streak = currentStreak(progress)

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Dashboard" />

      <section className="card flex flex-col gap-4">
        {next ? (
          <div className="flex flex-col gap-1">
            <span className="label">
              {resuming ? 'Session in progress' : 'Next lesson'} · Chapter {getChapter(next.chapterId)?.number}
            </span>
            <ArabicText size="xl" className="text-left">
              {next.titleArabic}
            </ArabicText>
            <span className="text-sm text-soft">{next.titleEnglish}</span>
          </div>
        ) : (
          <p>You have studied every lesson of the matn. Your sessions now keep it fresh.</p>
        )}
        <Link to="/study" className="btn-primary self-start px-6 py-3 text-base">
          Continue studying
        </Link>
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-sm">
            <span>Today's goal: {progress.dailyGoalMinutes} minutes</span>
            <span className="text-soft tabular-nums">{minutes} done</span>
          </div>
          <ProgressBar value={minutes} max={progress.dailyGoalMinutes} label="Today's goal" />
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Due for review today" value={due.total} note={due.total > 0 ? <Link to="/review" className="underline">Start review</Link> : 'Nothing waiting'} />
        <Stat label="Next scheduled review" value={<span className="text-lg">{describeDay(nextDueAt(items))}</span>} />
        <Stat label="New items in the next lesson" value={next ? lessonItems(next).length : 0} />
        <Stat label="Study streak" value={`${streak} day${streak === 1 ? '' : 's'}`} />
      </section>

      <section className="card flex flex-col gap-4">
        <h2 className="font-medium">Progress through al-Ājurrūmiyyah</h2>
        {(
          [
            ['Lessons studied', stats.lessonsDone, stats.lessonsTotal],
            ['Matn passages memorised', stats.passagesMemorised, stats.passagesTotal],
            ['Grammar concepts mastered', stats.conceptsMastered, stats.lessonsTotal],
          ] as const
        ).map(([label, value, max]) => (
          <div key={label} className="flex flex-col gap-1.5">
            <div className="flex justify-between text-sm">
              <span>{label}</span>
              <span className="text-soft tabular-nums">
                {value} of {max}
              </span>
            </div>
            <ProgressBar value={value} max={max} label={label} />
          </div>
        ))}
        <p className="text-sm text-soft">
          Iʿrāb practice:{' '}
          {irab.attempts ? `${percent(irab.correct, irab.attempts)}% correct over ${irab.attempts} answers` : 'not started'} ·{' '}
          <Link to="/irab" className="underline">
            Practise
          </Link>
        </p>
        <p className="text-sm text-soft">
          Verb tables: {stats.tablesKnown ? `${stats.tablesKnown} known` : 'none known yet'} ·{' '}
          <Link to="/verbs" className="underline">
            Practise
          </Link>
        </p>
      </section>
    </div>
  )
}

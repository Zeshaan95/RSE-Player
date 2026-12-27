import { Link } from 'react-router-dom'
import { PageHeader, ProgressBar } from '@/components/ui'
import { allExercises } from '@/lib/content'
import { LEVELS, LEVEL_DESCRIPTIONS, promptsForLevel } from '@/lib/irabPractice'
import { accuracy, percent } from '@/lib/progressStats'
import { useProgressStore } from '@/store/progressStore'
import type { IrabLevel, Tally } from '@/types'

/** The first level the student has not yet shown they can do. */
function recommendedLevel(skills: Record<IrabLevel, Tally>): IrabLevel {
  return LEVELS.find((l) => skills[l].attempts < 10 || (accuracy(skills[l]) ?? 0) < 0.8) ?? 5
}

export function IrabHubPage() {
  const skills = useProgressStore((s) => s.irabSkillProgress)
  const recommended = recommendedLevel(skills)

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Iʿrāb practice">
        Work up from naming the type of a word to giving its full iʿrāb. Each level is tracked separately.
      </PageHeader>
      {LEVELS.map((level) => {
        const skill = skills[level]
        return (
          <section key={level} className="card flex flex-col gap-3">
            <div>
              <span className="label">
                Level {level}
                {level === recommended && ' · recommended for you'}
              </span>
              <h2 className="font-medium">{LEVEL_DESCRIPTIONS[level].title}</h2>
              <p className="text-sm text-soft">{LEVEL_DESCRIPTIONS[level].description}</p>
            </div>
            {skill.attempts > 0 && (
              <div className="flex items-center gap-3 text-sm text-soft">
                <ProgressBar value={skill.correct} max={skill.attempts} label={`Level ${level} accuracy`} />
                <span className="tabular-nums">
                  {percent(skill.correct, skill.attempts)}% of {skill.attempts}
                </span>
              </div>
            )}
            <Link to={`/irab/${level}`} className={`${level === recommended ? 'btn-primary' : 'btn-secondary'} self-start`}>
              Practise ({promptsForLevel(allExercises, level).length} questions)
            </Link>
          </section>
        )
      })}
    </div>
  )
}

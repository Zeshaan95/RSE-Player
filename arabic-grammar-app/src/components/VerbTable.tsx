import { NUMBERS, PERSONS, cellsFor, conjugate } from '@/lib/verbs'
import type { Tense, Verb } from '@/types'

const PARTICLE: Partial<Record<Tense, string>> = { subjunctive: 'لَنْ ', jussive: 'لَمْ ' }

interface Props {
  verb: Verb
  tense: Tense
  /** Show only the pronouns, for reciting from memory. */
  hidden?: boolean
  /** Lets the student tap the forms they got wrong. */
  missed?: Set<string>
  onToggle?: (cellId: string) => void
}

/** The full conjugation table: masculine on the right, feminine on the left, as it is read in Arabic. */
export function VerbTable({ verb, tense, hidden = false, missed, onToggle }: Props) {
  const cells = cellsFor(tense)
  return (
    <div className="flex flex-col gap-4">
      {PERSONS.filter((p) => cells.some((c) => c.person === p.person)).map((p) => (
        <table key={p.person} dir="rtl" className="w-full table-fixed border-collapse">
          <caption className="pb-1 text-start text-sm text-soft">
            <span lang="ar" className="arabic text-base">
              {p.arabic}
            </span>{' '}
            <span dir="ltr">({p.english})</span>
          </caption>
          <thead>
            <tr className="text-xs text-soft">
              <th scope="col" className="pb-1 font-medium">
                Masculine
              </th>
              <th scope="col" className="pb-1 font-medium">
                Feminine
              </th>
            </tr>
          </thead>
          <tbody>
            {NUMBERS.map((number) => (
              <tr key={number}>
                {cells
                  .filter((c) => c.person === p.person && c.number === number)
                  .map((c) => {
                    const wrong = missed?.has(c.id) ?? false
                    const content = (
                      <>
                        <span lang="ar" className="arabic block text-sm text-soft">
                          {c.pronoun}
                          <span className="sr-only"> {c.english}</span>
                        </span>
                        <span lang="ar" className="arabic block text-xl sm:text-2xl">
                          {hidden ? '…' : (PARTICLE[tense] ?? '') + conjugate(verb, tense, c)}
                        </span>
                      </>
                    )
                    return (
                      <td key={c.id} className="border border-line p-0 text-center">
                        {onToggle ? (
                          <button
                            type="button"
                            aria-pressed={wrong}
                            onClick={() => onToggle(c.id)}
                            className={`w-full px-1 py-1.5 ${wrong ? 'bg-tint text-bad underline decoration-dotted underline-offset-8' : 'hover:bg-tint/60'}`}
                          >
                            {content}
                          </button>
                        ) : (
                          <div className="px-1 py-1.5">{content}</div>
                        )}
                      </td>
                    )
                  })}
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  )
}

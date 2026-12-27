import type { Tense, Verb, VerbPracticeMode } from '@/types'
import type { StudyCardData } from './cards'
import {
  TENSES,
  askableCells,
  cellsFor,
  commandOf,
  commandWith,
  conjugate,
  getPattern,
  getVerb,
  isTense,
  pastOf,
  presentOf,
  presentWith,
  verbs,
  type Cell,
} from './verbs'

const VOWELS = ['a', 'i', 'u'] as const
const unique = <T,>(list: T[]) => [...new Set(list)]

function shuffle<T>(list: T[], random: () => number): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const base = { itemType: 'verb' as const, chapterId: 'verbs', answerIsArabic: true }
const sameVerb = (v: Verb) => `${pastOf(v)} ${presentOf(v)} · ${getPattern(v).titleArabic}`

const TABLE_TOPIC: Record<Tense, string> = {
  past: 'verb-past',
  present: 'verb-present',
  subjunctive: 'verb-moods',
  jussive: 'verb-moods',
  command: 'verb-command',
}

/** Verb items that can be scheduled for review: a whole table, a pattern, or a command. */
export function buildVerbCard(refId: string): StudyCardData | undefined {
  const [kind, verbId, tense] = refId.split(':')
  const verb = getVerb(verbId)
  if (!verb) return undefined

  if (kind === 'table' && isTense(tense)) {
    return {
      ...base,
      refId,
      lessonId: TABLE_TOPIC[tense],
      kind: 'recite',
      title: `Verb table · ${TENSES.find((t) => t.id === tense)!.english}`,
      question: `Recite the whole table of this verb aloud (${verb.meaning}).`,
      answer: cellsFor(tense).map((c) => conjugate(verb, tense, c)).join('، '),
      table: { verb, tense },
    }
  }
  if (kind === 'pattern') {
    return {
      ...base,
      refId,
      lessonId: 'verb-patterns',
      kind: 'choice',
      title: 'Verb pattern',
      focusWord: pastOf(verb),
      question: `What is its present tense? (${verb.meaning})`,
      options: VOWELS.map((v) => presentWith(verb, v)),
      answer: presentOf(verb),
      alsoRight: verb.alsoPresent && [presentWith(verb, verb.alsoPresent)],
      detail: sameVerb(verb),
      hint: 'Say the pair aloud the way you learned it.',
    }
  }
  if (kind === 'command') {
    const { present } = getPattern(verb)
    const wrongHamza = present === 'u' ? 'i' : 'u'
    const wrongVowel = present === 'a' ? 'i' : 'a'
    const options = [commandOf(verb), commandWith(verb, wrongHamza, present), commandWith(verb, 'a', present), commandWith(verb, present === 'u' ? 'u' : 'i', wrongVowel)]
    // Moves the right answer around, but keeps it in one place for each verb.
    const turn = verbs.indexOf(verb) % options.length
    return {
      ...base,
      refId,
      lessonId: 'verb-command',
      kind: 'choice',
      title: 'Make the command',
      focusWord: conjugate(verb, 'present', askableCells('present').find((c) => c.id === '2-singular-m')!),
      question: `What is the command? (${verb.meaning})`,
      options: [...options.slice(turn), ...options.slice(0, turn)],
      answer: commandOf(verb),
      alsoRight: verb.alsoPresent && [commandWith(verb, 'i', verb.alsoPresent)],
      detail: sameVerb(verb),
      hint: 'Look at the vowel on the middle letter. It decides the vowel of the hamzah.',
    }
  }
  return undefined
}

const WHEN: Record<Tense, string> = { past: 'in the past', present: 'in the present', subjunctive: 'after لَنْ', jussive: 'after لَمْ', command: 'in the command' }

const DRILL_TENSES: Tense[] = ['past', 'present', 'subjunctive', 'jussive']

/** "I", "we" and "you two" are the same for men and women, so the gender is left out. */
const englishFor = (c: Cell) => (c.person === 1 || (c.person === 2 && c.number === 'dual') ? c.english.replace(' (m.)', '') : c.english)

function drill(verb: Verb, tense: Tense, cell: Cell, mode: 'form' | 'person', random: () => number): StudyCardData {
  const form = conjugate(verb, tense, cell)
  const particle = tense === 'subjunctive' ? 'لَنْ ' : tense === 'jussive' ? 'لَمْ ' : ''
  const others = shuffle(askableCells(tense).filter((c) => conjugate(verb, tense, c) !== form), random)
  const common = { ...base, lessonId: TABLE_TOPIC[tense], kind: 'choice' as const, practiceOnly: true, refId: `${mode}:${verb.id}:${tense}:${cell.id}` }

  if (mode === 'form') {
    const options = unique([form, ...others.map((c) => conjugate(verb, tense, c))]).slice(0, 4)
    return {
      ...common,
      title: 'Which form?',
      focusWord: cell.pronoun,
      question: `Which form of ${pastOf(verb)} (${verb.meaning}) goes with “${englishFor(cell)}” ${WHEN[tense]}?`,
      options: shuffle(options.map((o) => particle + o), random),
      answer: particle + form,
    }
  }
  const label = (c: Cell) => `${c.pronoun} · ${englishFor(c)}`
  return {
    ...common,
    title: 'Who is it?',
    focusWord: particle + form,
    question: `Who could this be? (${verb.meaning})`,
    options: shuffle([cell, ...others.slice(0, 3)].map(label), random),
    answer: label(cell),
  }
}

export const DRILL_SIZE = 10

/** A set of quick questions. `random` can be replaced so that tests are repeatable. */
export function verbPractice(mode: VerbPracticeMode, random: () => number = Math.random): StudyCardData[] {
  if (mode === 'pattern' || mode === 'command') {
    return shuffle(verbs, random)
      .slice(0, DRILL_SIZE)
      .flatMap((v) => buildVerbCard(`${mode}:${v.id}`) ?? [])
  }
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)]
  return Array.from({ length: DRILL_SIZE }, () => {
    const tense = pick(DRILL_TENSES)
    return drill(pick(verbs), tense, pick(askableCells(tense)), mode, random)
  })
}

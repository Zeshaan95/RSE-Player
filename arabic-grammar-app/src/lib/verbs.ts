import type { AynVowel, Tense, Verb, VerbPattern, VerbTopic } from '@/types'
import topicsJson from '../../content/verbs/topics.json'
import verbsJson from '../../content/verbs/verbs.json'

export const patterns = verbsJson.patterns as VerbPattern[]
export const verbs = verbsJson.verbs as Verb[]
export const verbTopics = topicsJson as VerbTopic[]

export const getVerb = (id: string | undefined) => verbs.find((v) => v.id === id)
export const getPattern = (verb: Verb) => patterns.find((p) => p.id === verb.pattern)!
export const getVerbTopic = (id: string | undefined) => verbTopics.find((t) => t.id === id)
export const getVerbQuestion = (id: string) => verbTopics.flatMap((t) => t.recallQuestions).find((q) => q.id === id)

type Person = 1 | 2 | 3
type GrammaticalNumber = 'singular' | 'dual' | 'plural'
type Gender = 'm' | 'f'

export interface Cell {
  id: string
  person: Person
  number: GrammaticalNumber
  gender: Gender
  pronoun: string
  english: string
}

const PRONOUNS: Record<Person, Record<GrammaticalNumber, Record<Gender, [string, string]>>> = {
  1: {
    singular: { m: ['أَنَا', 'I (m.)'], f: ['أَنَا', 'I (f.)'] },
    dual: { m: ['نَحْنُ', 'we two (m.)'], f: ['نَحْنُ', 'we two (f.)'] },
    plural: { m: ['نَحْنُ', 'we (m.)'], f: ['نَحْنُ', 'we (f.)'] },
  },
  2: {
    singular: { m: ['أَنْتَ', 'you (m.)'], f: ['أَنْتِ', 'you (f.)'] },
    dual: { m: ['أَنْتُمَا', 'you two (m.)'], f: ['أَنْتُمَا', 'you two (f.)'] },
    plural: { m: ['أَنْتُمْ', 'you all (m.)'], f: ['أَنْتُنَّ', 'you all (f.)'] },
  },
  3: {
    singular: { m: ['هُوَ', 'he'], f: ['هِيَ', 'she'] },
    dual: { m: ['هُمَا', 'they two (m.)'], f: ['هُمَا', 'they two (f.)'] },
    plural: { m: ['هُمْ', 'they (m.)'], f: ['هُنَّ', 'they (f.)'] },
  },
}

export const PERSONS: { person: Person; arabic: string; english: string }[] = [
  { person: 1, arabic: 'الْمُتَكَلِّمُ', english: 'The speaker' },
  { person: 2, arabic: 'الْمُخَاطَبُ', english: 'The one spoken to' },
  { person: 3, arabic: 'الْغَائِبُ', english: 'The one spoken about' },
]
export const NUMBERS: GrammaticalNumber[] = ['singular', 'dual', 'plural']

/** All eighteen places: speaker first, then singular to plural, masculine before feminine. */
export const CELLS: Cell[] = PERSONS.flatMap(({ person }) =>
  NUMBERS.flatMap((number) =>
    (['m', 'f'] as const).map((gender) => {
      const [pronoun, english] = PRONOUNS[person][number][gender]
      return { id: `${person}-${number}-${gender}`, person, number, gender, pronoun, english }
    }),
  ),
)

export const cellsFor = (tense: Tense) => (tense === 'command' ? CELLS.filter((c) => c.person === 2) : CELLS)

export const TENSES: { id: Tense; arabic: string; english: string }[] = [
  { id: 'past', arabic: 'الْمَاضِي', english: 'Past' },
  { id: 'present', arabic: 'الْمُضَارِعُ', english: 'Present' },
  { id: 'subjunctive', arabic: 'بَعْدَ لَنْ', english: 'After لن' },
  { id: 'jussive', arabic: 'بَعْدَ لَمْ', english: 'After لم' },
  { id: 'command', arabic: 'الْأَمْرُ', english: 'Command' },
]
export const isTense = (t: string | undefined): t is Tense => TENSES.some((x) => x.id === t)

const FATHA = '\u064E'
const DAMMA = '\u064F'
const KASRA = '\u0650'
const SHADDA = '\u0651'
const SUKUN = '\u0652'
export const VOWEL: Record<AynVowel, string> = { a: FATHA, i: KASRA, u: DAMMA }

/** Adds an ending that follows a silent last root letter. Two identical letters merge (حَسُنَّا). */
function withSilentLam(stem: string, ending: string): string {
  return stem.endsWith(ending[0]) ? stem + SHADDA + ending.slice(1) : stem + SUKUN + ending
}

const PAST_ENDINGS: Record<string, string> = {
  '1-singular-m': 'تُ', '1-singular-f': 'تُ', '1-dual-m': 'نَا', '1-dual-f': 'نَا', '1-plural-m': 'نَا', '1-plural-f': 'نَا',
  '2-singular-m': 'تَ', '2-singular-f': 'تِ', '2-dual-m': 'تُمَا', '2-dual-f': 'تُمَا', '2-plural-m': 'تُمْ', '2-plural-f': 'تُنَّ',
  '3-plural-f': 'نَ',
}
/** Endings that begin with the vowel of the last root letter. */
const PAST_VOWEL_ENDINGS: Record<string, string> = {
  '3-singular-m': FATHA, '3-singular-f': `${FATHA}تْ`, '3-dual-m': `${FATHA}ا`, '3-dual-f': `${FATHA}تَا`, '3-plural-m': `${DAMMA}وا`,
}

const LAST_VOWEL = { present: DAMMA, subjunctive: FATHA, jussive: SUKUN } as const

function presentEnding(cell: Cell, mood: keyof typeof LAST_VOWEL): string {
  const keepsNun = mood === 'present'
  if (cell.person !== 1) {
    if (cell.number === 'dual') return keepsNun ? `${FATHA}انِ` : `${FATHA}ا`
    if (cell.number === 'plural' && cell.gender === 'm') return keepsNun ? `${DAMMA}ونَ` : `${DAMMA}وا`
    if (cell.person === 2 && cell.number === 'singular' && cell.gender === 'f') return keepsNun ? `${KASRA}ينَ` : `${KASRA}ي`
  }
  return LAST_VOWEL[mood]
}

function prefix(cell: Cell): string {
  if (cell.person === 1) return cell.number === 'singular' ? 'أ' : 'ن'
  if (cell.person === 2) return 'ت'
  return cell.gender === 'm' || cell.number === 'plural' ? 'ي' : 'ت'
}

const isWomen = (cell: Cell) => cell.number === 'plural' && cell.gender === 'f' && cell.person !== 1

export function conjugate(verb: Verb, tense: Tense, cell: Cell): string {
  const [fa, ayn, lam] = [...verb.root]
  const pattern = getPattern(verb)

  if (tense === 'past') {
    const stem = fa + FATHA + ayn + VOWEL[pattern.past] + lam
    const vowelEnding = PAST_VOWEL_ENDINGS[cell.id]
    return vowelEnding ? stem + vowelEnding : withSilentLam(stem, PAST_ENDINGS[cell.id])
  }

  const stem = fa + SUKUN + ayn + VOWEL[pattern.present] + lam
  const mood = tense === 'command' ? 'jussive' : tense
  const body = isWomen(cell) ? withSilentLam(stem, 'نَ') : stem + presentEnding(cell, mood)
  if (tense === 'command') return `ا${pattern.present === 'u' ? DAMMA : KASRA}${body}`
  return prefix(cell) + FATHA + body
}

const HE = CELLS.find((c) => c.id === '3-singular-m')!
const YOU = CELLS.find((c) => c.id === '2-singular-m')!

export const pastOf = (v: Verb) => conjugate(v, 'past', HE)
export const presentOf = (v: Verb) => conjugate(v, 'present', HE)
export const commandOf = (v: Verb) => conjugate(v, 'command', YOU)
export const nameOf = (v: Verb) => `${pastOf(v)} ${presentOf(v)}`

/** The same present form with another vowel on the ʿayn: the mistakes a student might make. */
export function presentWith(verb: Verb, vowel: AynVowel): string {
  const [fa, ayn, lam] = [...verb.root]
  return `ي${FATHA}${fa}${SUKUN}${ayn}${VOWEL[vowel]}${lam}${DAMMA}`
}

export function commandWith(verb: Verb, hamza: AynVowel, vowel: AynVowel): string {
  const [fa, ayn, lam] = [...verb.root]
  return `ا${VOWEL[hamza]}${fa}${SUKUN}${ayn}${VOWEL[vowel]}${lam}${SUKUN}`
}

/** One cell per pronoun a student would name, without the masculine/feminine repeats of "I" and "we". */
export const askableCells = (tense: Tense) =>
  cellsFor(tense).filter((c) => (c.person === 1 ? c.gender === 'm' && c.number !== 'dual' : c.person !== 2 || c.number !== 'dual' || c.gender === 'm'))

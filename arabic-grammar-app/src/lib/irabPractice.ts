import type { GrammaticalCase, IrabExercise, IrabLevel, IrabToken, Lesson, ReviewItem } from '@/types'
import { getExercise } from './content'

export type IrabMode = 'wordType' | 'case' | 'sign' | 'role' | 'fullIrab'

export interface IrabPrompt {
  id: string
  exercise: IrabExercise
  token: IrabToken
  tokenIndex: number
  mode: IrabMode
  level: IrabLevel
}

export const LEVELS: IrabLevel[] = [1, 2, 3, 4, 5]

export const LEVEL_DESCRIPTIONS: Record<IrabLevel, { title: string; description: string }> = {
  1: { title: 'Identify the word type', description: 'Is each word اسم (noun), فعل (verb) or حرف (particle)?' },
  2: { title: 'Case and sign', description: 'Is the word مرفوع، منصوب، مجرور or مجزوم, and what shows it?' },
  3: { title: 'Grammatical role', description: 'What is the word doing in the sentence: فاعل، خبر، مفعول به?' },
  4: { title: 'Full iʿrāb', description: 'Give the complete iʿrāb of a word in your own writing.' },
  5: { title: 'Complex sentences', description: 'Full iʿrāb in longer sentences that combine several rules.' },
}

const MODES_BY_LEVEL: Record<IrabLevel, IrabMode[]> = {
  1: ['wordType'],
  2: ['case', 'sign'],
  3: ['role'],
  4: ['fullIrab'],
  5: ['fullIrab'],
}

export const WORD_TYPES = ['اسم', 'فعل', 'حرف']
export const CASES: GrammaticalCase[] = ['مرفوع', 'منصوب', 'مجرور', 'مجزوم']

/** The signs the matn lists for each type of iʿrāb. */
export const SIGNS: Record<string, string[]> = {
  مرفوع: ['الضمة', 'الواو', 'الألف', 'النون'],
  منصوب: ['الفتحة', 'الألف', 'الكسرة', 'الياء', 'حذف النون'],
  مجرور: ['الكسرة', 'الياء', 'الفتحة'],
  مجزوم: ['السكون', 'الحذف'],
}

export const NOUN_ROLES = [
  'فاعل', 'نائب فاعل', 'مبتدأ', 'خبر', 'اسم كان', 'خبر كان', 'اسم إن', 'خبر إن', 'نعت', 'معطوف', 'توكيد', 'بدل',
  'مفعول به', 'مفعول مطلق', 'ظرف زمان', 'ظرف مكان', 'حال', 'تمييز', 'مستثنى', 'اسم لا', 'منادى', 'مفعول لأجله',
  'مفعول معه', 'اسم مجرور', 'مضاف إليه',
]

const supports = (token: IrabToken, mode: IrabMode): boolean => {
  switch (mode) {
    case 'wordType':
      return true
    case 'case':
    case 'sign':
      return Boolean(token.grammaticalCase && token.sign)
    case 'role':
      return token.wordType === 'اسم' && NOUN_ROLES.includes(token.role ?? '')
    case 'fullIrab':
      return Boolean(token.fullIrab)
  }
}

function levelOf(exercise: IrabExercise, mode: IrabMode): IrabLevel {
  if (mode === 'fullIrab') return exercise.level === 5 ? 5 : 4
  return LEVELS.find((l) => MODES_BY_LEVEL[l].includes(mode)) ?? 1
}

function promptsFor(exercise: IrabExercise, modes: IrabMode[]): IrabPrompt[] {
  return exercise.tokens.flatMap((token, tokenIndex) =>
    modes
      .filter((mode) => supports(token, mode))
      .map((mode) => ({
        id: `${exercise.id}:${tokenIndex}:${mode}`,
        exercise,
        token,
        tokenIndex,
        mode,
        level: levelOf(exercise, mode),
      })),
  )
}

export function getPrompt(id: string): IrabPrompt | undefined {
  const [exerciseId, , mode] = id.split(':')
  const exercise = getExercise(exerciseId)
  return exercise && promptsFor(exercise, [mode as IrabMode]).find((p) => p.id === id)
}

/** Every sentence can be used at levels 1 to 4; level 5 is only for complex ones. */
export function promptsForLevel(exercises: IrabExercise[], level: IrabLevel): IrabPrompt[] {
  return exercises
    .filter((e) => (level === 5) === (e.level === 5))
    .flatMap((e) => promptsFor(e, MODES_BY_LEVEL[level]))
}

/** The prompts that enter the review schedule once a lesson has been studied. */
export function lessonPrompts(lesson: Lesson): IrabPrompt[] {
  return lesson.irabExercises.flatMap((e) => promptsFor(e, MODES_BY_LEVEL[e.level]).slice(-2))
}

/**
 * The questions for a lesson in the daily session. They build up on one word
 * (case, sign, role, then full iʿrāb) before moving to the next sentence.
 */
export function guidedPrompts(lesson: Lesson): IrabPrompt[] {
  return lesson.irabExercises.slice(0, 2).flatMap((e) => {
    if (e.level === 1) return promptsFor(e, ['wordType'])
    const all = promptsFor(e, ['case', 'sign', 'role', 'fullIrab'])
    // The last fully described word is the one that shows the rule being taught.
    const target = Math.max(...all.filter((p) => p.mode === 'case').map((p) => p.tokenIndex))
    return all.filter((p) => p.tokenIndex === target && (e.level > 2 || p.mode === 'case' || p.mode === 'sign'))
  })
}

const SESSION_SIZE = 10

/**
 * Chooses a short set for one level. Prompts the student got wrong come first,
 * then unseen ones: short sentences while accuracy is low, long ones when high.
 */
export function choosePractice(
  exercises: IrabExercise[],
  level: IrabLevel,
  items: Record<string, ReviewItem>,
  accuracy: number | null,
): IrabPrompt[] {
  const longFirst = accuracy !== null && accuracy >= 0.85
  const rank = (p: IrabPrompt) => {
    const item = items[`irab:${p.id}`]
    if (!item?.lastReviewedAt) return 1
    return item.lastConfidence === 'again' ? 0 : 2 + item.repetitions
  }
  return promptsForLevel(exercises, level)
    .sort(
      (a, b) =>
        rank(a) - rank(b) || (a.exercise.tokens.length - b.exercise.tokens.length) * (longFirst ? -1 : 1),
    )
    .slice(0, SESSION_SIZE)
}

/** A stable pseudo-random order, so the options do not jump around between renders. */
function shuffled<T extends string>(list: T[], seed: string): T[] {
  const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7)
  return [...list].sort((a, b) => hash(seed + a) - hash(seed + b))
}

export function promptQuestion(p: IrabPrompt): { question: string; answer: string; options?: string[] } {
  const { token } = p
  switch (p.mode) {
    case 'wordType':
      return { question: 'What type of word is this?', answer: token.wordType, options: WORD_TYPES }
    case 'case':
      return { question: 'What is its iʿrāb?', answer: token.grammaticalCase!, options: CASES }
    case 'sign':
      return {
        question: `This word is ${token.grammaticalCase}. What is the sign (علامة)?`,
        answer: token.sign!,
        options: SIGNS[token.grammaticalCase!],
      }
    case 'role': {
      const others = shuffled(NOUN_ROLES.filter((r) => r !== token.role), p.id).slice(0, 3)
      return { question: 'What is its role in the sentence?', answer: token.role!, options: shuffled([token.role!, ...others], p.id) }
    }
    case 'fullIrab':
      return { question: 'Give the full iʿrāb of this word.', answer: token.fullIrab! }
  }
}

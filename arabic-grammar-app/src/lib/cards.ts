import type { ConfidenceRating, Example, IrabLevel, IrabToken, Lesson, ReviewItemType, Tense, Verb } from '@/types'
import { getLesson, getQuestion, getSection } from './content'
import { getPrompt, lessonPrompts, promptQuestion, type IrabPrompt } from './irabPractice'
import { normaliseText } from './arabic'
import { buildVerbCard } from './verbCards'
import { getVerbQuestion, getVerbTopic } from './verbs'

/** Everything needed to ask one question, whatever kind of study item it is. */
export interface StudyCardData {
  itemType: ReviewItemType
  refId: string
  lessonId: string
  chapterId: string
  kind: 'memorise' | 'choice' | 'write' | 'recite'
  title: string
  promptArabic?: string
  promptNote?: string
  /** The word in the sentence being asked about. */
  focusWord?: string
  question: string
  options?: string[]
  answer: string
  /** Other options that are correct too. */
  alsoRight?: string[]
  answerIsArabic: boolean
  /** Shown after answering, to connect the answer to the rule. */
  detail?: string
  hint?: string
  irabLevel?: IrabLevel
  irabToken?: IrabToken
  table?: { verb: Verb; tense: Tense }
  /** Quick drill questions count towards statistics but are not scheduled for review. */
  practiceOnly?: boolean
}

/** What is being taught, for a card's heading and for going back over the rule. */
export function getTeaching(lessonId: string): { title: string; explanation: string; examples: Pick<Example, 'arabicSentence' | 'translation'>[]; path: string } | undefined {
  const lesson = getLesson(lessonId)
  if (lesson) {
    const examples = [...lesson.examples].sort((a, b) => a.difficulty - b.difficulty)
    return { title: lesson.titleEnglish, explanation: lesson.explanation, examples, path: `/lesson/${lesson.id}` }
  }
  const topic = getVerbTopic(lessonId)
  return topic && { title: topic.titleEnglish, explanation: topic.explanation.join(' '), examples: topic.examples, path: `/verbs/learn/${topic.id}` }
}

function irabCard(p: IrabPrompt, chapterId: string): StudyCardData {
  const { question, answer, options } = promptQuestion(p)
  return {
    itemType: 'irab',
    refId: p.id,
    lessonId: p.exercise.lessonId,
    chapterId,
    kind: options ? 'choice' : 'write',
    title: 'Iʿrāb',
    promptArabic: p.exercise.sentenceArabic,
    promptNote: p.exercise.translation,
    focusWord: p.token.word,
    question,
    options,
    answer,
    answerIsArabic: true,
    detail: options && p.mode !== 'wordType' ? p.token.fullIrab : undefined,
    hint:
      p.mode === 'fullIrab'
        ? 'Say its role, its case, the sign of that case, and why it takes that sign.'
        : p.mode === 'wordType'
          ? 'Try adding الـ or قد to it.'
          : p.mode === 'sign' || p.mode === 'case'
            ? 'Look at the end of the word, then at the word before it.'
            : 'Ask what the sentence would lose without this word.',
    irabLevel: p.level,
    irabToken: p.mode === 'fullIrab' ? p.token : undefined,
  }
}

/** Builds the card for a study item, or undefined if the content no longer exists. */
export function buildCard(itemType: ReviewItemType, refId: string): StudyCardData | undefined {
  if (itemType === 'verb') return buildVerbCard(refId)

  const base = (lessonId: string) => {
    const chapterId = getLesson(lessonId)?.chapterId ?? (getVerbTopic(lessonId) && 'verbs')
    return chapterId ? { itemType, refId, lessonId, chapterId } : undefined
  }

  if (itemType === 'memorisation') {
    const section = getSection(refId)
    const common = section && base(section.lessonId)
    if (!section || !common) return undefined
    return {
      ...common,
      kind: 'memorise',
      title: 'Matn',
      question: section.translation,
      answer: section.arabicText,
      answerIsArabic: true,
      hint: `${section.arabicText.split(' ').slice(0, 2).join(' ')} …`,
    }
  }

  if (itemType === 'recall') {
    const q = getQuestion(refId) ?? getVerbQuestion(refId)
    const common = q && base(q.lessonId)
    if (!q || !common) return undefined
    return {
      ...common,
      kind: q.type === 'mcq' ? 'choice' : 'write',
      title: 'Grammar',
      promptArabic: q.questionArabic,
      question: q.questionEnglish,
      options: q.options,
      answer: q.correctAnswer,
      answerIsArabic: /^\P{Script=Latin}*$/u.test(q.correctAnswer),
      hint: q.hint,
    }
  }

  if (itemType === 'explain') {
    const lesson = getLesson(refId)
    const common = lesson && base(lesson.id)
    if (!lesson || !common) return undefined
    return {
      ...common,
      kind: 'write',
      title: 'Explain it yourself',
      promptArabic: lesson.titleArabic,
      question: `Explain "${lesson.titleEnglish}" in your own words, as if teaching a beginner.`,
      answer: lesson.explanation,
      answerIsArabic: false,
      hint: `Try to use: ${lesson.keyTerms.map((t) => t.english.toLowerCase()).join(', ')}.`,
    }
  }

  const prompt = getPrompt(refId)
  const common = prompt && base(prompt.exercise.lessonId)
  return prompt && common ? irabCard(prompt, common.chapterId) : undefined
}

export const isCard = (c: StudyCardData | undefined): c is StudyCardData => c !== undefined

export const memorisationCards = (lesson: Lesson) =>
  lesson.memorisationSections.map((s) => buildCard('memorisation', s.id)).filter(isCard)
export const recallCards = (lesson: Pick<Lesson, 'recallQuestions'>) => lesson.recallQuestions.map((q) => buildCard('recall', q.id)).filter(isCard)
export const irabCards = (prompts: IrabPrompt[]) => prompts.map((p) => buildCard('irab', p.id)).filter(isCard)

/** All the study items that belong to a lesson. */
export function lessonItems(lesson: Lesson): { itemType: ReviewItemType; refId: string }[] {
  return [
    ...lesson.memorisationSections.map((s) => ({ itemType: 'memorisation' as const, refId: s.id })),
    ...lesson.recallQuestions.map((q) => ({ itemType: 'recall' as const, refId: q.id })),
    ...lessonPrompts(lesson).map((p) => ({ itemType: 'irab' as const, refId: p.id })),
    { itemType: 'explain' as const, refId: lesson.id },
  ]
}

/**
 * Limits how highly an answer can be rated, so that a wrong answer cannot be
 * marked "easy". `accuracy` is null when the student recited aloud.
 */
export function allowedRatings(card: StudyCardData, result: { correct?: boolean; accuracy?: number | null; usedHint: boolean; missed?: number; quick?: boolean }): ConfidenceRating[] {
  const all: ConfidenceRating[] = ['again', 'difficult', 'good', 'easy']
  if (card.kind === 'choice') {
    if (!result.correct) return ['again']
    return result.usedHint ? ['difficult', 'good'] : ['difficult', 'good', 'easy']
  }
  if (card.kind === 'recite') {
    const missed = result.missed ?? 0
    if (missed > 3) return ['again']
    if (missed > 0) return ['again', 'difficult']
    return result.quick ? all : all.filter((r) => r !== 'easy')
  }
  if (card.kind === 'memorise' && result.accuracy != null) {
    if (result.accuracy < 0.5) return ['again']
    if (result.accuracy < 0.85) return ['again', 'difficult']
  }
  return result.usedHint ? all.filter((r) => r !== 'easy') : all
}

/** Which parts of a full iʿrāb the student's answer mentions. */
export function checkFullIrab(token: IrabToken, attempt: string): { part: string; expected: string; found: boolean }[] {
  const text = normaliseText(attempt)
  const parts: [string, string | undefined][] = [
    ['Role', token.role],
    ['Case', token.grammaticalCase],
    ['Sign', token.sign],
  ]
  return parts.flatMap(([part, expected]) =>
    expected
      ? [{ part, expected, found: normaliseText(expected).split(' ').every((w) => text.includes(w.replace(/^ال/, ''))) }]
      : [],
  )
}

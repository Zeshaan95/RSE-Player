import type { Chapter, Example, IrabExercise, Lesson, MemorisationSection, RecallQuestion } from '@/types'
import { normaliseText } from './arabic'
import { CELLS, conjugate, getVerb, getVerbQuestion, nameOf, verbTopics, verbs } from './verbs'

// Every file in /content/chapters is picked up at build time.
const modules = import.meta.glob<{ default: Chapter }>('../../content/chapters/*.json', { eager: true })

export const chapters: Chapter[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.number - b.number)

export const lessons: Lesson[] = chapters.flatMap((c) => c.lessons)
export const studyLessons: Lesson[] = lessons.filter((l) => !l.isPlaceholder)

const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]))
const lessonMap = byId(lessons)
const chapterMap = byId(chapters)
const sectionMap = byId(lessons.flatMap((l) => l.memorisationSections))
const questionMap = byId(lessons.flatMap((l) => l.recallQuestions))
const exerciseMap = byId(lessons.flatMap((l) => l.irabExercises))
const exampleMap = byId(lessons.flatMap((l) => l.examples))

export const allSections: MemorisationSection[] = [...sectionMap.values()]
export const allExamples: Example[] = [...exampleMap.values()]
export const allExercises: IrabExercise[] = [...exerciseMap.values()]

export const getLesson = (id: string | null | undefined) => (id ? lessonMap.get(id) : undefined)
export const getChapter = (id: string | undefined) => (id ? chapterMap.get(id) : undefined)
export const getSection = (id: string) => sectionMap.get(id)
export const getQuestion = (id: string) => questionMap.get(id)
export const getExercise = (id: string) => exerciseMap.get(id)

/** The first lesson, in book order, that has not been completed. */
export function getNextLesson(completed: string[]): Lesson | undefined {
  return studyLessons.find((l) => !completed.includes(l.id))
}

/** A readable name for whatever a bookmark or review item points at. */
export function describeRef(refId: string, userExamples: Example[] = []): { label: string; to: string } | undefined {
  const at = (label: string, lessonId: string) => ({ label, to: `/lesson/${lessonId}` })
  const lesson = getLesson(refId)
  if (lesson) return at(lesson.titleArabic, lesson.id)
  const question: RecallQuestion | undefined = getQuestion(refId)
  if (question) return at(question.questionEnglish, question.lessonId)
  const verbQuestion = getVerbQuestion(refId)
  if (verbQuestion) return { label: verbQuestion.questionEnglish, to: `/verbs/learn/${verbQuestion.lessonId}` }
  const section = getSection(refId)
  if (section) {
    const start = section.arabicText.split(' ').slice(0, 8).join(' ')
    return at(`${start} …`, section.lessonId)
  }
  // Iʿrāb prompt ids are "<exercise id>:<word index>:<mode>".
  const exercise = getExercise(refId.split(':')[0])
  if (exercise) return at(exercise.sentenceArabic, exercise.lessonId)
  const example = exampleMap.get(refId) ?? userExamples.find((e) => e.id === refId)
  if (example) return { label: example.arabicSentence, to: `/examples?lesson=${example.lessonId}` }
  // Verb card ids are "<kind>:<verb id>:...".
  const verb = getVerb(refId.split(':')[1])
  if (verb) return { label: nameOf(verb), to: `/verbs/table/${verb.id}` }
  return undefined
}

export function searchContent(query: string, userExamples: Example[] = []) {
  const q = normaliseText(query)
  const hit = (...fields: (string | undefined)[]) => q !== '' && fields.some((f) => f && normaliseText(f).includes(q))
  return {
    chapters: chapters.filter((c) => hit(c.titleArabic, c.titleEnglish, c.description)),
    keyTerms: lessons.flatMap((lesson) =>
      lesson.keyTerms
        .filter((t) => hit(t.arabic, t.english, t.definition, t.transliteration))
        .map((term) => ({ term, lesson })),
    ),
    lessons: lessons.filter((l) => hit(l.titleArabic, l.titleEnglish, l.explanation, ...(l.goingDeeper ?? []).flatMap((g) => [g.title, g.body]))),
    sections: allSections.filter((s) => hit(s.arabicText, s.translation)),
    examples: [...allExamples, ...userExamples].filter((e) => hit(e.arabicSentence, e.translation, e.irabAnswer)),
    questions: [...questionMap.values()].filter((x) => hit(x.questionEnglish, x.questionArabic, x.correctAnswer)),
    verbTopics: verbTopics.filter((t) => hit(t.titleArabic, t.titleEnglish, ...t.explanation)),
    verbs: verbs.filter((v) => hit(v.meaning, v.root, ...CELLS.flatMap((c) => [conjugate(v, 'past', c), conjugate(v, 'present', c)]))),
    exercises: allExercises.filter((e) => hit(e.sentenceArabic, e.translation)),
  }
}

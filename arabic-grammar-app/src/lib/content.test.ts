import { describe, expect, it } from 'vitest'
import source from '../../content/source/ajrumiyyah-matn.txt?raw'
import { allExercises, chapters, getNextLesson, lessons, searchContent } from './content'
import { CASES, NOUN_ROLES, SIGNS, WORD_TYPES, guidedPrompts, lessonPrompts, promptQuestion, promptsForLevel, LEVELS } from './irabPractice'
import { buildCard, lessonItems } from './cards'

/** Letters only. Hamzas are kept, so a changed hamza fails the comparison too. */
const letters = (text: string) =>
  text
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')
    .replace(/(^| )و /g, '$1و')

describe('the matn', () => {
  it('matches the published source word for word, in order, with nothing missing', () => {
    const published = source
      .split('\n')
      .filter((line) => !line.startsWith('#'))
      .join(' ')
    const app = lessons.map((l) => l.matnArabic).join(' ')
    expect(letters(app).split(' ')).toEqual(letters(published).split(' '))
  })

  it('is covered completely by the passages to memorise', () => {
    for (const l of lessons) {
      expect(l.memorisationSections.map((s) => s.arabicText).join(' '), l.id).toBe(l.matnArabic)
      expect(l.memorisationSections.map((s) => s.translation).join(' '), l.id).toBe(l.translation)
    }
  })
})

describe('the curriculum files', () => {
  it('have unique ids and consistent references', () => {
    const ids = lessons.flatMap((l) => [l.id, ...[l.keyTerms, l.examples, l.recallQuestions, l.memorisationSections, l.irabExercises].flat().map((x) => x.id)])
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
    expect(chapters.map((c) => c.number)).toEqual(chapters.map((_, i) => i + 1))
    for (const c of chapters) for (const l of c.lessons) expect(l.chapterId).toBe(c.id)
  })

  it('give every lesson something to read, recall and apply', () => {
    for (const l of lessons) {
      for (const list of [l.keyTerms, l.examples, l.recallQuestions, l.memorisationSections, l.irabExercises]) expect(list.length, l.id).toBeGreaterThan(0)
      for (const q of l.recallQuestions) {
        expect(q.hint, q.id).toBeTruthy()
        if (q.type === 'mcq') expect(q.options, q.id).toContain(q.correctAnswer)
      }
    }
  })

  it('describe every word of the iʿrāb sentences with known terms', () => {
    for (const e of allExercises) {
      for (const t of e.tokens) {
        expect(WORD_TYPES).toContain(t.wordType)
        expect(letters(e.sentenceArabic), e.id).toContain(letters(t.word))
        if (t.wordType === 'اسم') expect(NOUN_ROLES, `${e.id} ${t.word}`).toContain(t.role)
        if (t.grammaticalCase) {
          expect(CASES).toContain(t.grammaticalCase)
          expect(SIGNS[t.grammaticalCase], `${e.id} ${t.word}`).toContain(t.sign)
          expect(t.fullIrab).toBeTruthy()
        }
      }
    }
  })
})

describe('iʿrāb prompts', () => {
  it('always include the right answer once among the options', () => {
    for (const p of LEVELS.flatMap((l) => promptsForLevel(allExercises, l))) {
      const { options, answer } = promptQuestion(p)
      if (options) expect(options.filter((o) => o === answer), p.id).toHaveLength(1)
    }
  })

  it('offer a real amount of practice at every level', () => {
    for (const level of LEVELS) expect(promptsForLevel(allExercises, level).length, `level ${level}`).toBeGreaterThanOrEqual(20)
  })

  it('can always be turned back into a card from their id', () => {
    for (const l of lessons) {
      expect(guidedPrompts(l).length, l.id).toBeGreaterThan(0)
      expect(lessonPrompts(l).length, l.id).toBeGreaterThan(0)
      for (const { itemType, refId } of lessonItems(l)) expect(buildCard(itemType, refId), refId).toBeDefined()
      for (const p of guidedPrompts(l)) expect(buildCard('irab', p.id)?.refId).toBe(p.id)
    }
  })
})

describe('getNextLesson', () => {
  it('follows the order of the book and ignores lessons completed out of order', () => {
    expect(getNextLesson([])?.id).toBe(lessons[0].id)
    expect(getNextLesson([lessons[5].id])?.id).toBe(lessons[0].id)
    expect(getNextLesson([lessons[0].id])?.id).toBe(lessons[1].id)
    expect(getNextLesson(lessons.map((l) => l.id))).toBeUndefined()
  })
})

describe('search', () => {
  it('finds فاعل in terms, lessons, matn, examples and questions, although the content is vowelled', () => {
    const r = searchContent('فاعل')
    for (const key of ['keyTerms', 'lessons', 'chapters', 'sections', 'examples', 'questions'] as const) expect(r[key].length, key).toBeGreaterThan(0)
  })

  it('ignores vowels, hamzas and transliteration marks', () => {
    expect(searchContent('الضمة').sections.length).toBeGreaterThan(0)
    expect(searchContent('الاعراب').chapters.length).toBe(searchContent('الإعراب').chapters.length)
    expect(searchContent('irab').chapters.length).toBeGreaterThan(0)
    expect(searchContent('جاء زيد').exercises.length).toBeGreaterThan(0)
  })

  it('returns nothing for an empty query', () => {
    expect(Object.values(searchContent('  ')).flat()).toEqual([])
  })
})

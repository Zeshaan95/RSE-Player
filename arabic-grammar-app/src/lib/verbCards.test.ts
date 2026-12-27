import { describe, expect, it } from 'vitest'
import { allowedRatings, buildCard } from './cards'
import { describeRef, searchContent } from './content'
import { verbPractice } from './verbCards'
import { verbTopics, verbs } from './verbs'

/** A repeatable stand-in for Math.random. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

describe('verb questions', () => {
  it.each(['pattern', 'command', 'form', 'person'] as const)('%s questions always have one right answer among different options', (mode) => {
    for (let seed = 1; seed <= 150; seed++) {
      for (const card of verbPractice(mode, seeded(seed))) {
        expect(new Set(card.options).size, card.refId).toBe(card.options!.length)
        expect(card.options!.length, card.refId).toBeGreaterThan(2)
        expect(card.options, card.refId).toContain(card.answer)
      }
    }
  })

  it('does not keep the right command in the same place', () => {
    const places = verbs.map((v) => { const c = buildCard('verb', `command:${v.id}`)!; return c.options!.indexOf(c.answer) })
    expect(new Set(places).size).toBe(4)
  })

  it('accepts both presents of حسب, and both commands', () => {
    const card = buildCard('verb', 'pattern:hasiba')!
    expect([card.answer, ...card.alsoRight!].map((a) => a.normalize('NFC'))).toEqual(['يَحْسِبُ', 'يَحْسَبُ'].map((a) => a.normalize('NFC')))
    const command = buildCard('verb', 'command:hasiba')!
    expect(command.alsoRight!.map((a) => a.normalize('NFC'))).toEqual(['اِحْسَبْ'.normalize('NFC')])
    expect(command.options).toContain(command.alsoRight![0])
  })

  it('does not build a card for an unknown verb or tense', () => {
    expect(buildCard('verb', 'table:nothing:past')).toBeUndefined()
    expect(buildCard('verb', 'table:nasara:future')).toBeUndefined()
  })

  it('limits the rating of a table by the mistakes in it', () => {
    const card = buildCard('verb', 'table:nasara:past')!
    expect(allowedRatings(card, { usedHint: false, missed: 5, quick: true })).toEqual(['again'])
    expect(allowedRatings(card, { usedHint: false, missed: 1, quick: true })).toEqual(['again', 'difficult'])
    expect(allowedRatings(card, { usedHint: false, missed: 0, quick: false })).not.toContain('easy')
    expect(allowedRatings(card, { usedHint: false, missed: 0, quick: true })).toContain('easy')
  })
})

describe('verb topics', () => {
  it('have complete questions with unique ids', () => {
    const questions = verbTopics.flatMap((t) => t.recallQuestions)
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length)
    for (const q of questions) {
      expect(q.hint, q.id).toBeTruthy()
      if (q.type === 'mcq') expect(q.options, q.id).toContain(q.correctAnswer)
      expect(buildCard('recall', q.id), q.id).toBeDefined()
    }
  })

  it('can be found by search and from saved items', () => {
    expect(searchContent('يكتبون').verbs.map((v) => v.id)).toContain('kataba')
    expect(searchContent('hamzat').verbTopics.map((t) => t.id)).toContain('verb-command')
    expect(describeRef('table:nasara:past')?.to).toBe('/verbs/table/nasara')
    expect(describeRef('verb-root-rq1')?.to).toBe('/verbs/learn/verb-root')
  })
})

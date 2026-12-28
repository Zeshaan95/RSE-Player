import { describe, expect, it } from 'vitest'
import { lessons } from './content'
import { getTeachingSteps, splitMarked, taughtLessonIds } from './teaching'
import type { TeachStep } from '@/types'

const all = lessons.map((l) => [l.id, getTeachingSteps(l.id)!] as const)
const teachSteps = all.flatMap(([id, t]) => t.steps.filter((s): s is TeachStep => s.kind === 'teach').map((s) => [id, s] as const))

describe('the guided teaching', () => {
  it('exists for every lesson and for nothing else', () => {
    expect([...taughtLessonIds].sort()).toEqual(lessons.map((l) => l.id).sort())
  })

  it('has a puzzle, teaching, a worked example and a summary in every lesson', () => {
    for (const [id, t] of all) {
      expect(t.steps[0].title, id).toBe('A puzzle to begin')
      expect(t.steps.filter((s) => s.kind === 'teach').length, id).toBeGreaterThanOrEqual(3)
      expect(t.steps.at(-1)!.kind, id).toBe('work')
      expect(t.takeaways.length, id).toBeGreaterThanOrEqual(2)
      expect(new Set(t.steps.slice(1).map((s) => s.title)).size, id).toBe(t.steps.length - 1)
    }
  })

  it('gives feedback on every option, with one right answer among different options', () => {
    for (const [id, { ask }] of teachSteps) {
      expect(new Set(ask.options.map((o) => o.text)).size, `${id} ${ask.question}`).toBe(ask.options.length)
      expect(ask.options.filter((o) => o.text === ask.answer), `${id} ${ask.question}`).toHaveLength(1)
      for (const o of ask.options) expect(o.feedback.length, `${id} ${o.text}`).toBeGreaterThan(10)
    }
  })

  it('does not keep the right answer in one place', () => {
    const places = teachSteps.map(([, { ask }]) => ask.options.findIndex((o) => o.text === ask.answer))
    for (const place of [0, 1, 2]) expect(places.filter((p) => p === place).length).toBeGreaterThan(teachSteps.length / 5)
  })

  it('marks whole words, so that the letters stay joined', () => {
    for (const [id, s] of teachSteps)
      for (const { arabic } of s.show ?? []) {
        expect(arabic.split('[[').length, id).toBe(arabic.split(']]').length)
        expect(arabic, id).not.toMatch(/[\p{L}\p{M}]\[\[|\]\][\p{L}\p{M}]/u)
      }
    expect(splitMarked('جَاءَ [[زَيْدٌ]]')).toEqual([{ text: 'جَاءَ ', marked: false }, { text: 'زَيْدٌ', marked: true }])
  })
})

import { describe, expect, it } from 'vitest'
import { allowedRatings, buildCard, checkFullIrab } from './cards'
import { lessons } from './content'

const choice = buildCard('recall', lessons[0].recallQuestions.find((q) => q.type === 'mcq')!.id)!
const passage = buildCard('memorisation', lessons[0].memorisationSections[0].id)!

describe('allowedRatings', () => {
  it('schedules a wrong choice again, whatever the student feels', () => {
    expect(allowedRatings(choice, { correct: false, usedHint: false })).toEqual(['again'])
    expect(allowedRatings(choice, { correct: true, usedHint: false })).toContain('easy')
  })

  it('limits the rating of a passage to how much was right', () => {
    expect(allowedRatings(passage, { accuracy: 0.3, usedHint: false })).toEqual(['again'])
    expect(allowedRatings(passage, { accuracy: 0.7, usedHint: false })).toEqual(['again', 'difficult'])
    expect(allowedRatings(passage, { accuracy: 1, usedHint: false })).toContain('easy')
    expect(allowedRatings(passage, { accuracy: null, usedHint: false })).toContain('easy')
  })

  it('does not allow "easy" after a hint', () => {
    expect(allowedRatings(passage, { accuracy: 1, usedHint: true })).not.toContain('easy')
  })
})

describe('checkFullIrab', () => {
  it('finds the parts of an answer without needing exact wording', () => {
    const token = { word: 'زَيْدٌ', wordType: 'اسم', role: 'فاعل', grammaticalCase: 'مرفوع' as const, sign: 'الضمة' }
    const found = (attempt: string) => checkFullIrab(token, attempt).map((p) => p.found)
    expect(found('فاعلٌ مرفوعٌ وعلامة رفعه الضمّة')).toEqual([true, true, true])
    expect(found('فاعل منصوب')).toEqual([true, false, false])
  })
})

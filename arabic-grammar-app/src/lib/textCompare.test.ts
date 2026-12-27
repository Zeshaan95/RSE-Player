import { describe, expect, it } from 'vitest'
import { allSections } from './content'
import { compareRecall, recallAccuracy } from './textCompare'

const REF = 'الْكَلَامُ: هُوَ اللَّفْظُ الْمُرَكَّبُ الْمُفِيدُ بِالْوَضْعِ.'

describe('recall checking', () => {
  it('accepts every passage typed without vowels, hamzas or punctuation', () => {
    for (const s of allSections) {
      const typed = s.arabicText.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\s]/gu, '')
      expect(recallAccuracy(typed, s.arabicText), s.id).toBe(1)
    }
  })

  it('does not accept the right words in the wrong order', () => {
    expect(recallAccuracy(REF.split(' ').reverse().join(' '), REF)).toBeLessThan(0.5)
  })

  it('shows which words were missing', () => {
    const result = compareRecall('الكلام هو المركب', REF)
    expect(result.filter((w) => w.matched).map((w) => w.word)).toEqual(['الْكَلَامُ:', 'هُوَ', 'الْمُرَكَّبُ'])
  })

  it('counts added words against the student', () => {
    expect(recallAccuracy('الكلام هو اللفظ المركب المفيد بالوضع وشيء آخر', REF)).toBeLessThan(1)
  })

  it('scores an empty attempt as zero', () => {
    expect(recallAccuracy('', REF)).toBe(0)
  })
})

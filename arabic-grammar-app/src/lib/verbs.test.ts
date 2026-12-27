import { describe, expect, it } from 'vitest'
import type { Tense } from '@/types'
import { CELLS, cellsFor, commandOf, conjugate, getPattern, getVerb, pastOf, patterns, presentOf, verbs } from './verbs'

const table = (id: string, tense: Tense) => cellsFor(tense).map((c) => conjugate(getVerb(id)!, tense, c))
const n = (list: string[]) => list.map((s) => s.normalize('NFC'))

describe('conjugation', () => {
  it('gives the past table, speaker first', () => {
    expect(n(table('nasara', 'past'))).toEqual(
      n(['نَصَرْتُ', 'نَصَرْتُ', 'نَصَرْنَا', 'نَصَرْنَا', 'نَصَرْنَا', 'نَصَرْنَا', 'نَصَرْتَ', 'نَصَرْتِ', 'نَصَرْتُمَا', 'نَصَرْتُمَا', 'نَصَرْتُمْ', 'نَصَرْتُنَّ', 'نَصَرَ', 'نَصَرَتْ', 'نَصَرَا', 'نَصَرَتَا', 'نَصَرُوا', 'نَصَرْنَ']),
    )
  })

  it('gives the present table, with تاء for "they two" (f.)', () => {
    expect(n(table('daraba', 'present'))).toEqual(
      n(['أَضْرِبُ', 'أَضْرِبُ', 'نَضْرِبُ', 'نَضْرِبُ', 'نَضْرِبُ', 'نَضْرِبُ', 'تَضْرِبُ', 'تَضْرِبِينَ', 'تَضْرِبَانِ', 'تَضْرِبَانِ', 'تَضْرِبُونَ', 'تَضْرِبْنَ', 'يَضْرِبُ', 'تَضْرِبُ', 'يَضْرِبَانِ', 'تَضْرِبَانِ', 'يَضْرِبُونَ', 'يَضْرِبْنَ']),
    )
  })

  it('changes the present after لن and لم as the matn describes', () => {
    const second = (t: Tense) => n(table('kataba', t).slice(6))
    expect(second('subjunctive')).toEqual(n(['تَكْتُبَ', 'تَكْتُبِي', 'تَكْتُبَا', 'تَكْتُبَا', 'تَكْتُبُوا', 'تَكْتُبْنَ', 'يَكْتُبَ', 'تَكْتُبَ', 'يَكْتُبَا', 'تَكْتُبَا', 'يَكْتُبُوا', 'يَكْتُبْنَ']))
    expect(second('jussive')).toEqual(n(['تَكْتُبْ', 'تَكْتُبِي', 'تَكْتُبَا', 'تَكْتُبَا', 'تَكْتُبُوا', 'تَكْتُبْنَ', 'يَكْتُبْ', 'تَكْتُبْ', 'يَكْتُبَا', 'تَكْتُبَا', 'يَكْتُبُوا', 'يَكْتُبْنَ']))
  })

  it('gives the command only for "you", with the right hamzah', () => {
    expect(n(table('kataba', 'command'))).toEqual(n(['اُكْتُبْ', 'اُكْتُبِي', 'اُكْتُبَا', 'اُكْتُبَا', 'اُكْتُبُوا', 'اُكْتُبْنَ']))
    expect(n([commandOf(getVerb('samia')!), commandOf(getVerb('jalasa')!)])).toEqual(n(['اِسْمَعْ', 'اِجْلِسْ']))
  })

  it('merges a root nūn with an ending that begins with nūn', () => {
    const past = n(table('hasuna', 'past'))
    expect(past[2]).toBe('حَسُنَّا'.normalize('NFC'))
    expect(past[17]).toBe('حَسُنَّ'.normalize('NFC'))
    expect(n(table('hasuna', 'present'))[17]).toBe('يَحْسُنَّ'.normalize('NFC'))
  })

  it('uses the vowels of each of the six patterns', () => {
    const pairs = ['nasara', 'daraba', 'fataha', 'alima', 'karuma', 'hasiba'].map((id) => `${pastOf(getVerb(id)!)} ${presentOf(getVerb(id)!)}`)
    expect(n(pairs)).toEqual(n(['نَصَرَ يَنْصُرُ', 'ضَرَبَ يَضْرِبُ', 'فَتَحَ يَفْتَحُ', 'عَلِمَ يَعْلَمُ', 'كَرُمَ يَكْرُمُ', 'حَسِبَ يَحْسِبُ']))
  })
})

describe('the verb list', () => {
  it('contains only regular three-letter roots with a known pattern', () => {
    expect(new Set(verbs.map((v) => v.id)).size).toBe(verbs.length)
    for (const v of verbs) {
      expect(v.root, v.id).toMatch(/^[^اأإآءؤئويى]{3}$/u)
      expect(v.root[1], v.id).not.toBe(v.root[2])
      expect(getPattern(v), v.id).toBeDefined()
    }
    for (const p of patterns) expect(verbs.filter((v) => v.pattern === p.id).length, p.id).toBeGreaterThan(1)
    expect(CELLS).toHaveLength(18)
  })

  it('follows the rule that fatḥah-fatḥah verbs have a throat letter second or third', () => {
    for (const v of verbs.filter((x) => x.pattern === 'a-a')) expect(v.root.slice(1), v.id).toMatch(/[ءهعحغخ]/u)
  })
})

import { normaliseText } from './arabic'

export interface WordComparison {
  word: string
  matched: boolean
}

function words(text: string): string[] {
  // "و الفعل" and "والفعل" are the same words, so join a stray wāw to what follows.
  return normaliseText(text).replace(/(^| )و /g, '$1و').split(' ').filter(Boolean)
}

/**
 * Marks each word of the reference as recalled or not. Uses the longest common
 * subsequence, so words only count when they were recalled in the right order.
 */
export function compareRecall(attempt: string, reference: string): WordComparison[] {
  // Quotation marks inside a word (وَ"لَا") must not split it.
  const bare = (word: string) => normaliseText(word).replace(/ /g, '')
  const display = reference.split(/\s+/).filter(bare)
  const ref = display.map(bare)
  const got = words(attempt)

  const table = Array.from({ length: ref.length + 1 }, () => new Array<number>(got.length + 1).fill(0))
  for (let i = ref.length - 1; i >= 0; i--) {
    for (let j = got.length - 1; j >= 0; j--) {
      table[i][j] = ref[i] === got[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }

  const matched = new Array<boolean>(ref.length).fill(false)
  let i = 0
  let j = 0
  while (i < ref.length && j < got.length) {
    if (ref[i] === got[j]) {
      matched[i] = true
      i++
      j++
    } else if (table[i + 1][j] >= table[i][j + 1]) i++
    else j++
  }
  return display.map((word, k) => ({ word, matched: matched[k] }))
}

/** 0 to 1. Missing words and added words both lower the score. */
export function recallAccuracy(attempt: string, reference: string): number {
  const comparison = compareRecall(attempt, reference)
  const total = comparison.length + words(attempt).length
  return total === 0 ? 0 : (2 * comparison.filter((c) => c.matched).length) / total
}

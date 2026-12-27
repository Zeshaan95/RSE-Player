import type { RecallQuestion } from './content'

export type AynVowel = 'a' | 'i' | 'u'

export interface VerbPattern {
  id: string
  titleArabic: string
  /** Vowel of the middle root letter in the past and in the present. */
  past: AynVowel
  present: AynVowel
  note: string
}

export interface Verb {
  id: string
  /** Three regular root letters. */
  root: string
  pattern: string
  meaning: string
  /** A second correct vowel in the present, as in يَحْسِبُ and يَحْسَبُ. */
  alsoPresent?: AynVowel
  note?: string
}

/** 'subjunctive' is the present after لن, 'jussive' the present after لم. */
export type Tense = 'past' | 'present' | 'subjunctive' | 'jussive' | 'command'

export type VerbPracticeMode = 'pattern' | 'command' | 'form' | 'person'

export interface VerbTopic {
  id: string
  titleArabic: string
  titleEnglish: string
  explanation: string[]
  examples: { arabicSentence: string; translation: string }[]
  recallQuestions: RecallQuestion[]
  /** What to practise after reading this topic. */
  practise?: { tense?: Tense; mode?: VerbPracticeMode }
}

export interface TeachingOption {
  text: string
  /** Says why this option is right, or what the student who chose it has missed. */
  feedback: string
}

/** One idea, followed by a question about it. The first step of a lesson asks before it explains. */
export interface TeachStep {
  kind: 'teach'
  title: string
  say: string[]
  /** Arabic to look at. [[Double brackets]] mark the words to notice. */
  show?: { arabic: string; english: string }[]
  ask: { question: string; options: TeachingOption[]; answer: string }
}

/** A sentence worked through question by question. */
export interface WorkStep {
  kind: 'work'
  title: string
  arabic: string
  english: string
  parts: { question: string; answer: string }[]
}

export type TeachingStep = TeachStep | WorkStep

/** The guided teaching of one lesson. */
export interface Teaching {
  steps: TeachingStep[]
  /** What the student should be able to say at the end. */
  takeaways: string[]
}

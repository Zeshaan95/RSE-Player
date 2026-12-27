export type ReviewItemType = 'memorisation' | 'recall' | 'irab' | 'explain' | 'verb'

export type ConfidenceRating = 'again' | 'difficult' | 'good' | 'easy'

export type MasteryStatus = 'new' | 'learning' | 'review' | 'mastered' | 'needs_review'

/** One schedulable unit of study. */
export interface ReviewItem {
  id: string
  itemType: ReviewItemType
  /** Memorisation section, recall question, lesson (explain), iʿrāb prompt or verb card id. */
  refId: string
  lessonId: string
  chapterId: string
  status: MasteryStatus
  /** Successful reviews in a row. */
  repetitions: number
  /** Times this has been forgotten. */
  lapses: number
  easeFactor: number
  intervalDays: number
  dueAt: string
  lastReviewedAt?: string
  lastConfidence?: ConfidenceRating
  createdAt: string
}

export interface AnswerLogEntry {
  itemId: string
  answeredAt: string
  rating: ConfidenceRating
  userAnswer?: string
}

import type { IrabLevel } from './content'
import type { ReviewItemType } from './srs'

export interface Tally {
  attempts: number
  correct: number
}

export interface UserProgress {
  streakDays: number
  /** Local date (yyyy-mm-dd) of the last day an answer was given. */
  lastStudyDate: string | null
  studyMinutesByDate: Record<string, number>
  lessonsCompleted: string[]
  /** Longest gap, in days, after which something was still remembered. */
  longestRetentionDays: number
  irabSkillProgress: Record<IrabLevel, Tally>
  reviewAccuracy: Tally
  dailyGoalMinutes: number
}

export type BookmarkType = ReviewItemType | 'example' | 'lesson'

export interface Bookmark {
  id: string
  itemType: BookmarkType
  refId: string
  lessonId: string
  createdAt: string
}

export type StudySessionStep = 'review' | 'new_lesson' | 'memorisation' | 'grammar_recall' | 'irab' | 'reflection'

export interface StudySession {
  id: string
  startedAt: string
  /** The lesson being taught. Fixed at the start so every step is about the same lesson. */
  lessonId: string | null
  step: StudySessionStep
  /** How far the student has come in the teaching of the new lesson. */
  teachingStep?: number
  itemsReviewed: number
  itemsCorrect: number
}

export interface StudySessionRecord extends StudySession {
  completedAt: string
  reflectionNote: string
}

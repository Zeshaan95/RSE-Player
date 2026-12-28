import type { Teaching } from '@/types'

const files = import.meta.glob<Record<string, Teaching>>('../../content/teaching/*.json', { eager: true, import: 'default' })

const teachings: Record<string, Teaching> = Object.assign({}, ...Object.values(files))

export const getTeachingSteps = (lessonId: string): Teaching | undefined => teachings[lessonId]
export const taughtLessonIds = Object.keys(teachings)

/** Splits text into plain and [[marked]] pieces. */
export const splitMarked = (text: string) =>
  text
    .split(/(\[\[.*?\]\])/)
    .filter(Boolean)
    .map((piece) => (piece.startsWith('[[') ? { text: piece.slice(2, -2), marked: true } : { text: piece, marked: false }))

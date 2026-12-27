import { useCallback } from 'react'
import type { StudyCardData } from '@/lib/cards'
import { dateKey, daysBetween } from '@/lib/date'
import { useProgressStore } from '@/store/progressStore'
import { itemId, useReviewStore } from '@/store/reviewStore'
import type { ConfidenceRating } from '@/types'

/** The single path by which an answer changes the schedule, the statistics and the streak. */
export function useGrade() {
  const rate = useReviewStore((s) => s.rate)
  const recordAnswer = useProgressStore((s) => s.recordAnswer)
  return useCallback(
    (card: StudyCardData, rating: ConfidenceRating, userAnswer?: string) => {
      const last = useReviewStore.getState().items[itemId(card)]?.lastReviewedAt
      const correct = rating !== 'again'
      if (!card.practiceOnly) rate(card, rating, userAnswer)
      recordAnswer({
        correct,
        irabLevel: card.irabLevel,
        rememberedDays: last ? daysBetween(dateKey(new Date(last)), dateKey()) : 0,
      })
      return correct
    },
    [rate, recordAnswer],
  )
}

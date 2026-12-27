import { useEffect } from 'react'
import { getLesson } from '@/lib/content'
import { useProgressStore } from '@/store/progressStore'
import { useReviewStore } from '@/store/reviewStore'

/** Schedules every completed lesson, including questions added to it by a later content update. */
export function useSyncCurriculum() {
  const completed = useProgressStore((s) => s.lessonsCompleted)
  const introduceLesson = useReviewStore((s) => s.introduceLesson)

  useEffect(() => {
    for (const id of completed) {
      const lesson = getLesson(id)
      if (lesson) introduceLesson(lesson)
    }
  }, [completed, introduceLesson])
}

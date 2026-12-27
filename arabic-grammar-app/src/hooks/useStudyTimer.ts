import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useProgressStore } from '@/store/progressStore'

const STUDY_ROUTES = /^\/(study|review|lesson|irab|verbs|explain|examples)(\/|$)/
const TICK_SECONDS = 10
const IDLE_AFTER_MS = 90_000

/** Counts time only while a study page is visible and the student is active. */
export function useStudyTimer() {
  const studying = STUDY_ROUTES.test(useLocation().pathname)
  const addStudyMinutes = useProgressStore((s) => s.addStudyMinutes)

  useEffect(() => {
    if (!studying) return
    let lastActive = Date.now()
    const touch = () => {
      lastActive = Date.now()
    }
    const events = ['pointerdown', 'pointermove', 'keydown', 'scroll'] as const
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastActive < IDLE_AFTER_MS) addStudyMinutes(TICK_SECONDS / 60)
    }, TICK_SECONDS * 1000)
    return () => {
      clearInterval(timer)
      events.forEach((e) => window.removeEventListener(e, touch))
    }
  }, [studying, addStudyMinutes])
}

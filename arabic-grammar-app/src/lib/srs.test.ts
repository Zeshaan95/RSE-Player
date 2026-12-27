import { describe, expect, it } from 'vitest'
import type { ConfidenceRating } from '@/types'
import { LADDER_DAYS, applyManualStatus, createReviewItem, isDue, scheduleReview, supportLevel } from './srs'

const NOW = new Date(2026, 0, 1, 21, 0)
const fresh = () => createReviewItem('recall', 'q', 'l', 'c', NOW)
const run = (...ratings: ConfidenceRating[]) => ratings.reduce((item, r) => scheduleReview(item, r, NOW), fresh())

describe('first rating', () => {
  it.each([
    ['again', 0],
    ['difficult', 1],
    ['good', 3],
    ['easy', 7],
  ] as const)('%s schedules %i days ahead', (rating, days) => {
    expect(run(rating).intervalDays).toBe(days)
  })

  it('brings a forgotten item back later the same day', () => {
    const item = run('again')
    expect(isDue(item, NOW)).toBe(false)
    expect(isDue(item, new Date(NOW.getTime() + 11 * 60_000))).toBe(true)
  })

  it('makes an item due from the morning, not from the hour it was last answered', () => {
    expect(isDue(run('difficult'), new Date(2026, 0, 2, 6, 0))).toBe(true)
  })
})

describe('interval changes', () => {
  it('climbs 1, 3, 7, 14, 30, 60, 90 days', () => {
    const seen: number[] = []
    let item = fresh()
    for (const r of ['difficult', 'good', 'good', 'good', 'good', 'good', 'good'] as const) {
      item = scheduleReview(item, r, NOW)
      seen.push(item.intervalDays)
    }
    expect(seen).toEqual([...LADDER_DAYS])
  })

  it('never goes beyond 180 days', () => {
    expect(run(...Array<ConfidenceRating>(20).fill('easy')).intervalDays).toBe(180)
  })

  it('steps back one rung when a review was difficult', () => {
    expect(run('good', 'good', 'difficult').intervalDays).toBe(3)
  })

  it('starts again from 1 day after forgetting, however long the interval was', () => {
    const item = run('good', 'good', 'good', 'good', 'again')
    expect(item.intervalDays).toBe(0)
    expect(scheduleReview(item, 'good', NOW).intervalDays).toBe(1)
  })

  it('reviews an item that keeps being forgotten more often', () => {
    const steady = run('good', 'easy', 'easy')
    const struggling = run('again', 'again', 'good', 'easy', 'easy')
    expect(struggling.intervalDays).toBeLessThan(steady.intervalDays)
  })
})

describe('status', () => {
  it('does not call something mastered after one easy answer', () => {
    expect(run('easy').status).toBe('learning')
  })

  it('needs three successes in a row and a gap of 30 days', () => {
    expect(run('easy', 'easy').status).toBe('review')
    expect(run('easy', 'easy', 'good').status).toBe('mastered')
    expect(run('good', 'good', 'good').status).toBe('review')
  })

  it('marks a forgotten item until it has been recalled twice', () => {
    const lapsed = run('easy', 'easy', 'good', 'again')
    expect(lapsed.status).toBe('needs_review')
    const once = scheduleReview(lapsed, 'good', NOW)
    expect(once.status).toBe('needs_review')
    expect(scheduleReview(once, 'good', NOW).status).toBe('review')
  })

  it('moves the schedule when the student sets a status by hand', () => {
    expect(applyManualStatus(fresh(), 'mastered', NOW).intervalDays).toBe(14)
    expect(isDue(applyManualStatus(run('easy'), 'needs_review', NOW), NOW)).toBe(true)
  })
})

describe('support', () => {
  it('gives more help after forgetting and none once well known', () => {
    expect(supportLevel(fresh())).toBe('normal')
    expect(supportLevel(run('good', 'good', 'again'))).toBe('extra')
    expect(supportLevel(run('good', 'good', 'good'))).toBe('none')
  })
})

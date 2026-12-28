import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AppRoutes } from './App'
import { lessons, studyLessons } from '@/lib/content'
import { getTeachingSteps } from '@/lib/teaching'
import { initialProgress, useProgressStore } from '@/store/progressStore'
import { useReviewStore } from '@/store/reviewStore'
import { useSessionStore } from '@/store/sessionStore'

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
const main = () => within(screen.getByRole('main'))
const click = (name: string | RegExp) => fireEvent.click(main().getByRole('button', { name }))
const has = (name: string | RegExp) => main().queryByRole('button', { name }) !== null

/** Answers whatever card is shown, the way a student who knows the answer would. */
function answerCard() {
  if (has('Hide it and recall')) click('Hide it and recall')
  if (has('I answered aloud')) click('I answered aloud')
  else {
    fireEvent.click(within(main().getByRole('group', { name: 'Options' })).getAllByRole('button')[0])
    click('Check my answer')
  }
  if (has(/this will come back today/)) click(/this will come back today/)
  else click(/^Easy/)
}

/** Whether a text is on the page, even when its Arabic words are in elements of their own. */
const shows = (text: string) => screen.getByRole('main').textContent!.includes(text)

/** Goes through the guided teaching, getting every question wrong once before getting it right. */
function takeLesson(id: string) {
  const { steps, takeaways } = getTeachingSteps(id)!
  for (const step of steps) {
    expect(main().getByRole('heading', { name: step.title })).toBeInTheDocument()
    if (step.kind === 'teach') {
      const pick = (text: string) => {
        const buttons = within(main().getByRole('group', { name: 'Options' })).getAllByRole('button')
        fireEvent.click(buttons.find((b) => b.textContent === text)!)
      }
      const wrong = step.ask.options.find((o) => o.text !== step.ask.answer)!
      const right = step.ask.options.find((o) => o.text === step.ask.answer)!
      pick(wrong.text)
      expect(shows(wrong.feedback)).toBe(true)
      expect(has('Continue')).toBe(false)
      pick(right.text)
      expect(shows(right.feedback)).toBe(true)
    } else {
      for (const part of step.parts) {
        expect(shows(part.question)).toBe(true)
        click('Show the answer')
        expect(shows(part.answer)).toBe(true)
      }
    }
    click('Continue')
  }
  for (const s of lessons.find((l) => l.id === id)!.memorisationSections) {
    expect(main().getByText(s.arabicText)).toBeInTheDocument()
    click('Show the meaning')
    expect(main().getByText(s.translation)).toBeInTheDocument()
  }
  click('Continue')
  expect(shows(takeaways[0])).toBe(false)
  click('I said it aloud')
  expect(takeaways.every(shows)).toBe(true)
}

function finishCards() {
  for (let i = 0; i < 80 && !has('Continue'); i++) answerCard()
  click('Continue')
}

beforeEach(() => {
  useProgressStore.setState(initialProgress())
  useReviewStore.setState({ items: {}, answerLog: [] })
  useSessionStore.setState({ history: [], active: null })
})

describe('daily session', () => {
  it.each(studyLessons.map((l, i) => [l.id, i] as const))('teaches and tests the same lesson from start to finish: %s', (id, index) => {
    useProgressStore.setState({ lessonsCompleted: studyLessons.slice(0, index).map((l) => l.id) })
    const lesson = lessons.find((l) => l.id === id)!
    open('/study')

    takeLesson(id)
    click('Now memorise it')

    expect(main().getByText(lesson.memorisationSections[0].arabicText)).toBeInTheDocument()
    finishCards()
    expect(main().getByText(lesson.recallQuestions[0].questionEnglish)).toBeInTheDocument()
    finishCards()
    expect(main().getByText(lesson.irabExercises[0].sentenceArabic)).toBeInTheDocument()
    finishCards()

    fireEvent.change(main().getByLabelText('What did you find difficult today?'), { target: { value: 'the signs' } })
    click('Finish session')
    expect(main().getByText("Today's session complete.")).toBeInTheDocument()

    expect(useProgressStore.getState().lessonsCompleted).toContain(id)
    const [record] = useSessionStore.getState().history
    expect(record).toMatchObject({ lessonId: id, reflectionNote: 'the signs' })
    expect(record.itemsReviewed).toBeGreaterThan(0)
  })

  it('continues where it stopped after a refresh', () => {
    const first = open('/study')
    fireEvent.click(main().getByRole('button', { name: /skip the teaching/ }))
    answerCard()
    first.unmount()
    open('/study')
    expect(main().getByText(lessons[0].memorisationSections[1].arabicText)).toBeInTheDocument()
  })

  it('is not affected by opening another lesson', () => {
    open(`/lesson/${lessons.at(-1)!.id}`).unmount()
    open('/study')
    expect(main().getByText(lessons[0].titleEnglish, { exact: false })).toBeInTheDocument()
  })

  it('continues the teaching at the same step after a refresh, and lets the student go back', () => {
    const [first, second] = getTeachingSteps(lessons[0].id)!.steps
    const page = open('/study')
    if (first.kind === 'teach') fireEvent.click(main().getByText(first.ask.answer))
    click('Continue')
    page.unmount()
    open('/study')
    expect(main().getByRole('heading', { name: second.title })).toBeInTheDocument()
    click('Go back a step')
    expect(main().getByRole('heading', { name: first.title })).toBeInTheDocument()
    expect(has('Continue')).toBe(true)
  })
})

describe('answering', () => {
  it('does not show the answer until there has been an attempt', () => {
    open(`/lesson/${lessons[0].id}/recall`)
    const { correctAnswer } = lessons[0].recallQuestions[0]
    expect(main().queryByText(correctAnswer)).not.toBeInTheDocument()
    expect(main().getByRole('button', { name: 'Check my answer' })).toBeDisabled()
    fireEvent.change(main().getByLabelText('Your answer'), { target: { value: 'اسم وفعل' } })
    click('Check my answer')
    expect(main().getByText(correctAnswer)).toBeInTheDocument()
  })

  it('checks a typed passage and saves the result', () => {
    const section = lessons[0].memorisationSections[0]
    open(`/lesson/${lessons[0].id}/memorise`)
    click('Hide it and recall')
    expect(main().queryByText(section.arabicText)).not.toBeInTheDocument()
    fireEvent.change(main().getByLabelText('Your answer'), { target: { value: 'الكلام هو اللفظ المركب المفيد بالوضع' } })
    click('Check my answer')
    expect(main().getByText('100% matches')).toBeInTheDocument()
    click(/^Easy/)
    expect(useReviewStore.getState().items[`memorisation:${section.id}`].intervalDays).toBe(7)
  })
})

describe('pages', () => {
  it.each(['/', '/review', '/curriculum', '/irab', '/irab/1', '/irab/5', '/explain', '/examples', '/bookmarks', '/progress', '/search?q=kana', '/settings'])('%s opens for a new student', (path) => {
    open(path)
    expect(main().getAllByRole('heading').length).toBeGreaterThan(0)
    expect(main().queryByText(/Something went wrong/)).not.toBeInTheDocument()
  })

  it('has nothing to review before the first lesson', () => {
    open('/review')
    expect(main().getByText('Reviews begin the day after your first lesson.')).toBeInTheDocument()
  })

  it.each(['/nope', '/lesson/nope', '/irab/9'])('%s shows a message, not a blank page', (path) => {
    open(path)
    expect(main().getByRole('heading')).toHaveTextContent(/not found|no such level/)
  })

  it('renders the matn right to left and marked as Arabic', () => {
    open(`/lesson/${lessons[0].id}`)
    const matn = main().getByText(lessons[0].matnArabic)
    expect(matn).toHaveAttribute('dir', 'rtl')
    expect(matn).toHaveAttribute('lang', 'ar')
  })
})

describe('verbs', () => {
  it.each(['/verbs', '/verbs/learn/verb-command', '/verbs/table/nasara', '/verbs/table/nasara?tense=command', '/verbs/practice/form', '/verbs/practice/nothing', '/verbs/table/nothing'])('%s opens', (path) => {
    open(path)
    expect(main().getAllByRole('heading').length + main().queryAllByRole('group').length).toBeGreaterThan(0)
    expect(main().queryByText(/Something went wrong/)).not.toBeInTheDocument()
  })

  it('shows a new table first, hides it while reciting, and schedules it', () => {
    open('/verbs/table/kataba?recite=past')
    expect(main().getByText('كَتَبَتَا')).toBeInTheDocument()
    click('Hide it and recite')
    click('Start reciting')
    expect(main().queryByText('كَتَبَتَا')).not.toBeInTheDocument()
    click('Finished, show the table')
    click(/كَتَبَتَا/)
    expect(main().getByRole('button', { name: /^Good/ })).toBeDisabled()
    click(/^Difficult/)
    expect(useReviewStore.getState().items['verb:table:kataba:past'].lastReviewedAt).toBeDefined()
  })

  it('counts quick drills without filling the review schedule', () => {
    open('/verbs/practice/person')
    fireEvent.click(within(main().getByRole('group', { name: 'Options' })).getAllByRole('button')[0])
    click('Check my answer')
    click(/^(Next|Continue)$/)
    expect(Object.keys(useReviewStore.getState().items)).toHaveLength(0)
    expect(useProgressStore.getState().streakDays).toBe(1)
  })

  it('never lets a wrong choice be rated as known', () => {
    open('/verbs/practice/pattern')
    const word = 'verb:pattern:'
    for (let i = 0; i < 4; i++) {
      fireEvent.click(within(main().getByRole('group', { name: 'Options' })).getAllByRole('button')[0])
      click('Check my answer')
      if (main().queryByText('Not quite')) {
        expect(main().queryByRole('button', { name: /^Good/ })).not.toBeInTheDocument()
        click(/this will come back today/)
      } else click(/^Good/)
    }
    expect(Object.keys(useReviewStore.getState().items).every((id) => id.startsWith(word))).toBe(true)
  })
})

import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AppRoutes } from './App'
import { lessons, studyLessons } from '@/lib/content'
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

    expect(main().getByText(lesson.matnArabic)).toBeInTheDocument()
    click('I understand it, test me')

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
    click('I understand it, test me')
    answerCard()
    first.unmount()
    open('/study')
    expect(main().getByText(lessons[0].memorisationSections[1].arabicText)).toBeInTheDocument()
  })

  it('is not affected by opening another lesson', () => {
    open(`/lesson/${lessons.at(-1)!.id}`).unmount()
    open('/study')
    expect(main().getByText(lessons[0].matnArabic)).toBeInTheDocument()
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

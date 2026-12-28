import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { Message } from '@/components/ui'
import { useApplyTheme } from '@/hooks/useApplyTheme'
import { useSyncCurriculum } from '@/hooks/useSyncCurriculum'
import { BookmarksPage } from '@/pages/BookmarksPage'
import { CurriculumPage } from '@/pages/CurriculumPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { ExampleBankPage } from '@/pages/ExampleBankPage'
import { ExplainHubPage } from '@/pages/ExplainHubPage'
import { IrabHubPage } from '@/pages/IrabHubPage'
import { IrabPracticePage } from '@/pages/IrabPracticePage'
import { LessonLearnPage } from '@/pages/LessonLearnPage'
import { LessonPage } from '@/pages/LessonPage'
import { LessonPracticePage } from '@/pages/LessonPracticePage'
import { ProgressPage } from '@/pages/ProgressPage'
import { SearchPage } from '@/pages/SearchPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { StudySessionPage } from '@/pages/StudySessionPage'
import { TodaysReviewPage } from '@/pages/TodaysReviewPage'
import { VerbPracticePage } from '@/pages/VerbPracticePage'
import { VerbTablePage } from '@/pages/VerbTablePage'
import { VerbTopicPage } from '@/pages/VerbTopicPage'
import { VerbsPage } from '@/pages/VerbsPage'

export function AppRoutes() {
  useSyncCurriculum()
  useApplyTheme()
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/study" element={<StudySessionPage />} />
        <Route path="/review" element={<TodaysReviewPage />} />
        <Route path="/curriculum" element={<CurriculumPage />} />
        <Route path="/lesson/:lessonId" element={<LessonPage />} />
        <Route path="/lesson/:lessonId/learn" element={<LessonLearnPage />} />
        <Route path="/lesson/:lessonId/memorise" element={<LessonPracticePage mode="memorise" />} />
        <Route path="/lesson/:lessonId/recall" element={<LessonPracticePage mode="recall" />} />
        <Route path="/explain" element={<ExplainHubPage />} />
        <Route path="/explain/:lessonId" element={<LessonPracticePage mode="explain" />} />
        <Route path="/irab" element={<IrabHubPage />} />
        <Route path="/irab/:level" element={<IrabPracticePage />} />
        <Route path="/verbs" element={<VerbsPage />} />
        <Route path="/verbs/learn/:topicId" element={<VerbTopicPage />} />
        <Route path="/verbs/table/:verbId" element={<VerbTablePage />} />
        <Route path="/verbs/practice/:mode" element={<VerbPracticePage />} />
        <Route path="/examples" element={<ExampleBankPage />} />
        <Route path="/bookmarks" element={<BookmarksPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route
          path="*"
          element={
            <Message title="Page not found" actions={<Link to="/" className="btn-primary">Back to the dashboard</Link>}>
              There is nothing at this address.
            </Message>
          }
        />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

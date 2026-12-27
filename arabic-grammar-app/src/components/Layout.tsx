import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary } from './ErrorBoundary'
import { useStudyTimer } from '@/hooks/useStudyTimer'
import { currentStreak } from '@/lib/progressStats'
import { useProgressStore } from '@/store/progressStore'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard' },
  { to: '/study', label: "Today's study" },
  { to: '/review', label: "Today's review" },
  { to: '/curriculum', label: 'Curriculum' },
  { to: '/irab', label: 'Iʿrāb practice' },
  { to: '/verbs', label: 'Verbs' },
  { to: '/explain', label: 'Explain it yourself' },
  { to: '/examples', label: 'Example bank' },
  { to: '/bookmarks', label: 'My difficult topics' },
  { to: '/progress', label: 'Progress' },
  { to: '/search', label: 'Search' },
  { to: '/settings', label: 'Settings' },
]

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            `rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-tint font-medium text-accent' : 'text-soft hover:bg-tint/60'}`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

function Brand() {
  return (
    <div>
      <p lang="ar" className="arabic text-2xl leading-snug">
        الآجرومية
      </p>
      <p className="text-xs text-soft">Study companion</p>
    </div>
  )
}

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const streak = useProgressStore((s) => currentStreak(s))
  const { pathname } = useLocation()
  useStudyTimer()
  useEffect(() => window.scrollTo(0, 0), [pathname])

  const streakLabel = `${streak} day${streak === 1 ? '' : 's'} in a row`

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-paper px-4 py-2 md:hidden">
        <Brand />
        <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} className="btn-secondary">
          {menuOpen ? 'Close' : 'Menu'}
        </button>
      </header>
      {menuOpen && (
        <div className="fixed inset-x-0 top-16 bottom-0 z-20 overflow-y-auto bg-paper p-4 md:hidden">
          <NavList onNavigate={() => setMenuOpen(false)} />
          <p className="mt-4 px-3 text-xs text-soft">{streakLabel}</p>
        </div>
      )}

      <div className="mx-auto flex max-w-5xl gap-8 px-4 py-5 md:px-6 md:py-8">
        <aside className="hidden w-48 shrink-0 md:block">
          <div className="sticky top-8 flex flex-col gap-5">
            <div className="px-3">
              <Brand />
            </div>
            <NavList />
            <p className="px-3 text-xs text-soft">{streakLabel}</p>
          </div>
        </aside>
        <main className="min-w-0 flex-1 pb-16">
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}

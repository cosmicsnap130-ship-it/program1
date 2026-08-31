import { Link, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/course', label: 'Course' },
  { to: '/live-classes', label: 'Live Classes' },
  { to: '/practice', label: 'Practice' },
  { to: '/quizzes', label: 'Quizzes' },
  { to: '/notes', label: 'Notes' },
  { to: '/pricing', label: 'Pricing' },
]

export function Navbar({ dark, toggleDark }: { dark: boolean; toggleDark: () => void }) {
  const { session, profile, signInWithGoogle, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur dark:bg-ink/90 dark:border-white/10">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link to="/" className="font-display text-xl font-semibold tracking-tight text-ink dark:text-paper">
          Pathway
        </Link>

        <nav className="hidden gap-6 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`text-sm transition-colors ${
                location.pathname === l.to
                  ? 'text-signal font-medium'
                  : 'text-ink/70 hover:text-ink dark:text-paper/70 dark:hover:text-paper'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleDark}
            aria-label="Toggle dark mode"
            className="rounded-full p-2 text-ink/60 hover:bg-ink/5 dark:text-paper/60 dark:hover:bg-white/10"
          >
            {dark ? '☀︎' : '☾'}
          </button>

          {session ? (
            <div className="hidden items-center gap-3 md:flex">
              <Link
                to="/dashboard"
                className="flex items-center gap-2 rounded-full border border-ink/10 py-1 pl-1 pr-3 text-sm dark:border-white/10"
              >
                {profile?.profile_photo && (
                  <img src={profile.profile_photo} alt="" className="h-6 w-6 rounded-full" />
                )}
                Dashboard
              </Link>
              <button onClick={signOut} className="text-sm text-ink/60 hover:text-ink dark:text-paper/60">
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={signInWithGoogle}
              className="hidden rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper hover:bg-ink/90 dark:bg-paper dark:text-ink md:block"
            >
              Sign in with Google
            </button>
          )}

          <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            <span className="block h-0.5 w-6 bg-ink dark:bg-paper" />
            <span className="mt-1.5 block h-0.5 w-6 bg-ink dark:bg-paper" />
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-ink/10 px-5 py-4 md:hidden dark:border-white/10">
          <nav className="flex flex-col gap-3">
            {LINKS.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="text-sm text-ink dark:text-paper">
                {l.label}
              </Link>
            ))}
            {session ? (
              <>
                <Link to="/dashboard" onClick={() => setOpen(false)} className="text-sm font-medium text-signal">
                  Dashboard
                </Link>
                <button onClick={signOut} className="text-left text-sm text-ink/60">
                  Sign out
                </button>
              </>
            ) : (
              <button onClick={signInWithGoogle} className="text-left text-sm font-medium text-signal">
                Sign in with Google
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}

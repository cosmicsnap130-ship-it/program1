import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const MODULES = [
  'Programming & DSA Basics', 'Arrays', 'Strings', 'Searching & Sorting', 'Linked List',
  'Stack & Queue', 'Recursion', 'Trees', 'Heap', 'Hashing', 'Graphs', 'Dynamic Programming',
]

export default function Home() {
  const { session, signInWithGoogle } = useAuth()

  return (
    <div>
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-16 md:pt-24">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <div>
            <p className="font-mono text-xs uppercase tracking-wide text-signal">12 modules · live classes · Kanpur</p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.1] text-ink dark:text-paper md:text-5xl">
              Learn DSA the way it actually clicks.
            </h1>
            <p className="mt-5 max-w-md text-ink/70 dark:text-paper/70">
              Structured modules, live doubt-clearing classes over Google Meet, and enough practice
              questions that patterns stop feeling like memorization.
            </p>
            <div className="mt-8 flex gap-3">
              {session ? (
                <Link to="/dashboard" className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper dark:bg-paper dark:text-ink">
                  Go to dashboard
                </Link>
              ) : (
                <button onClick={signInWithGoogle} className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper dark:bg-paper dark:text-ink">
                  Start with Google
                </button>
              )}
              <Link to="/pricing" className="rounded-full border border-ink/15 px-6 py-3 text-sm font-medium text-ink dark:border-white/20 dark:text-paper">
                See pricing
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-ink/10 bg-white/60 p-6 font-mono text-sm dark:border-white/10 dark:bg-white/5">
            <p className="text-ink/40 dark:text-paper/40">// two_pointer.cpp</p>
            <p className="mt-3 text-ink/80 dark:text-paper/80">int left = 0, right = n - 1;</p>
            <p className="text-ink/80 dark:text-paper/80">while (left {'<'} right) {'{'}</p>
            <p className="pl-4 text-signal">if (arr[left] + arr[right] == target)</p>
            <p className="pl-8 text-ink/80 dark:text-paper/80">return {'{'}left, right{'}'};</p>
            <p className="pl-4 text-ink/80 dark:text-paper/80">arr[left] {'<'} arr[right] ? left++ : right--;</p>
            <p className="text-ink/80 dark:text-paper/80">{'}'}</p>
          </div>
        </div>
      </section>

      <section className="border-t border-ink/10 bg-white/40 py-16 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-display text-2xl font-semibold text-ink dark:text-paper">Twelve modules, start to finish</h2>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {MODULES.map((m, i) => (
              <div key={m} className="rounded-xl border border-ink/10 p-4 dark:border-white/10">
                <p className="font-mono text-xs text-ink/40 dark:text-paper/40">{String(i + 1).padStart(2, '0')}</p>
                <p className="mt-1 text-sm font-medium text-ink dark:text-paper">{m}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

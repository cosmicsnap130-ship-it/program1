import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'

interface Quiz { id: string; title: string; module_id: string }

export default function Quizzes() {
  const { isPremiumActive } = useAuth()
  const [quizzes, setQuizzes] = useState<Quiz[]>([])

  useEffect(() => {
    supabase.from('quizzes').select('*').then(({ data }) => setQuizzes(data ?? []))
  }, [])

  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="font-display text-2xl font-semibold text-ink dark:text-paper">Quizzes</h1>

      {!isPremiumActive ? (
        <div className="mt-8 rounded-xl border border-premium bg-premiumSoft p-6 text-center dark:bg-premium/10">
          <p className="text-ink dark:text-paper">Quizzes are a Premium feature.</p>
          <Link to="/pricing" className="mt-3 inline-block rounded-full bg-premium px-5 py-2 text-sm font-medium text-white">
            Upgrade — ₹499/month
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {quizzes.length === 0 && <p className="text-sm text-ink/40 dark:text-paper/40">No quizzes published yet.</p>}
          {quizzes.map((q) => (
            <div key={q.id} className="flex items-center justify-between rounded-xl border border-ink/10 p-5 dark:border-white/10">
              <p className="font-medium text-ink dark:text-paper">{q.title}</p>
              <button className="rounded-full bg-signal px-4 py-2 text-sm font-medium text-white">Start</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

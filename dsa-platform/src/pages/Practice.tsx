import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

interface Question { id: string; title: string; difficulty: string; description: string; is_free_preview: boolean }

const DIFF_COLOR: Record<string, string> = {
  easy: 'text-green-600', medium: 'text-amber-600', hard: 'text-red-600',
}

export default function Practice() {
  const { isPremiumActive } = useAuth()
  const [questions, setQuestions] = useState<Question[]>([])

  useEffect(() => {
    supabase.from('practice_questions').select('*').then(({ data }) => setQuestions(data ?? []))
  }, [])

  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="font-display text-2xl font-semibold text-ink dark:text-paper">Practice Questions</h1>
      {!isPremiumActive && (
        <p className="mt-2 text-sm text-ink/60 dark:text-paper/60">Showing free preview questions only.</p>
      )}
      <div className="mt-8 space-y-3">
        {questions.length === 0 && <p className="text-sm text-ink/40 dark:text-paper/40">Nothing here yet.</p>}
        {questions.map((q) => (
          <div key={q.id} className="rounded-xl border border-ink/10 p-5 dark:border-white/10">
            <div className="flex items-center justify-between">
              <p className="font-medium text-ink dark:text-paper">{q.title}</p>
              <span className={`font-mono text-xs uppercase ${DIFF_COLOR[q.difficulty]}`}>{q.difficulty}</span>
            </div>
            <p className="mt-2 text-sm text-ink/60 dark:text-paper/60">{q.description}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

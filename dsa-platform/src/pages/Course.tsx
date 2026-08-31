import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'

interface Module { id: string; title: string; description: string | null; order_index: number }
interface Lesson { id: string; module_id: string; title: string; is_free_preview: boolean; order_index: number }

export default function Course() {
  const { isPremiumActive } = useAuth()
  const [modules, setModules] = useState<Module[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [openModule, setOpenModule] = useState<string | null>(null)

  useEffect(() => {
    supabase.from('modules').select('*').order('order_index').then(({ data }) => setModules(data ?? []))
    // RLS returns only free-preview lessons for non-premium users — the query
    // is identical regardless of plan, the database decides what comes back.
    supabase.from('lessons').select('*').order('order_index').then(({ data }) => setLessons(data ?? []))
  }, [])

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="font-display text-2xl font-semibold text-ink dark:text-paper">DSA Course</h1>
      {!isPremiumActive && (
        <p className="mt-2 text-sm text-ink/60 dark:text-paper/60">
          You're seeing free preview lessons.{' '}
          <Link to="/pricing" className="text-signal underline">Upgrade to Premium</Link> for the full course.
        </p>
      )}

      <div className="mt-8 space-y-3">
        {modules.map((m) => {
          const moduleLessons = lessons.filter((l) => l.module_id === m.id)
          const isOpen = openModule === m.id
          return (
            <div key={m.id} className="rounded-xl border border-ink/10 dark:border-white/10">
              <button
                onClick={() => setOpenModule(isOpen ? null : m.id)}
                className="flex w-full items-center justify-between px-5 py-4 text-left"
              >
                <div>
                  <p className="font-mono text-xs text-ink/40 dark:text-paper/40">
                    Module {String(m.order_index).padStart(2, '0')}
                  </p>
                  <p className="font-medium text-ink dark:text-paper">{m.title}</p>
                </div>
                <span className="text-ink/40 dark:text-paper/40">{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && (
                <div className="border-t border-ink/10 px-5 py-3 dark:border-white/10">
                  {moduleLessons.length === 0 && (
                    <p className="py-2 text-sm text-ink/40 dark:text-paper/40">
                      {isPremiumActive ? 'Lessons coming soon.' : 'No free preview lessons in this module yet.'}
                    </p>
                  )}
                  {moduleLessons.map((l) => (
                    <div key={l.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-ink/80 dark:text-paper/80">{l.title}</span>
                      {l.is_free_preview && <span className="text-xs text-signal">Free preview</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

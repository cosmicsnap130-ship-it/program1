import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'

interface LiveClass {
  id: string; title: string; topic: string; teacher: string
  scheduled_at: string; status: string; meet_link: string | null
}

export default function LiveClasses() {
  const { isPremiumActive } = useAuth()
  const [classes, setClasses] = useState<LiveClass[]>([])

  useEffect(() => {
    // Query the view, not the raw table — live_classes_public nulls out
    // meet_link server-side for anyone without an active premium plan.
    supabase.from('live_classes_public').select('*').order('scheduled_at').then(({ data }) => setClasses(data ?? []))
  }, [])

  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="font-display text-2xl font-semibold text-ink dark:text-paper">Live Classes</h1>
      <p className="mt-2 text-sm text-ink/60 dark:text-paper/60">All classes run on Google Meet.</p>

      <div className="mt-8 space-y-3">
        {classes.length === 0 && <p className="text-sm text-ink/40 dark:text-paper/40">No classes scheduled yet.</p>}
        {classes.map((c) => (
          <div key={c.id} className="flex items-center justify-between rounded-xl border border-ink/10 p-5 dark:border-white/10">
            <div>
              <p className="font-medium text-ink dark:text-paper">{c.title}</p>
              <p className="text-sm text-ink/60 dark:text-paper/60">{c.topic} · {c.teacher}</p>
              <p className="mt-1 font-mono text-xs text-ink/40 dark:text-paper/40">
                {new Date(c.scheduled_at).toLocaleString()} · {c.status}
              </p>
            </div>
            {c.meet_link ? (
              <a href={c.meet_link} target="_blank" rel="noreferrer" className="rounded-full bg-signal px-4 py-2 text-sm font-medium text-white">
                Join
              </a>
            ) : (
              <Link to="/pricing" className="rounded-full border border-premium px-4 py-2 text-sm font-medium text-premium">
                {isPremiumActive ? 'Unlocks soon' : 'Premium only'}
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

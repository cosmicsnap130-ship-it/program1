import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'

interface Note { id: string; title: string; file_url: string }

export default function Notes() {
  const { isPremiumActive } = useAuth()
  const [notes, setNotes] = useState<Note[]>([])

  useEffect(() => {
    supabase.from('notes').select('*').then(({ data }) => setNotes(data ?? []))
  }, [])

  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="font-display text-2xl font-semibold text-ink dark:text-paper">Notes</h1>

      {!isPremiumActive ? (
        <div className="mt-8 rounded-xl border border-premium bg-premiumSoft p-6 text-center dark:bg-premium/10">
          <p className="text-ink dark:text-paper">Notes are a Premium feature.</p>
          <Link to="/pricing" className="mt-3 inline-block rounded-full bg-premium px-5 py-2 text-sm font-medium text-white">
            Upgrade — ₹499/month
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {notes.length === 0 && <p className="text-sm text-ink/40 dark:text-paper/40">No notes uploaded yet.</p>}
          {notes.map((n) => (
            <a key={n.id} href={n.file_url} target="_blank" rel="noreferrer"
               className="flex items-center justify-between rounded-xl border border-ink/10 p-5 dark:border-white/10">
              <p className="font-medium text-ink dark:text-paper">{n.title}</p>
              <span className="text-sm text-signal">Download</span>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

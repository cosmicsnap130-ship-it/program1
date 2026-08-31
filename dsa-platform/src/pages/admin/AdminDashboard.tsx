import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

interface Stats { totalUsers: number; premiumUsers: number; freeUsers: number }

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({ totalUsers: 0, premiumUsers: 0, freeUsers: 0 })
  const [moduleTitle, setModuleTitle] = useState('')
  const [moduleDesc, setModuleDesc] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')

  useEffect(() => {
    // These reads only return real data if is_admin() is true server-side —
    // an ordinary user hitting this page via URL just gets empty results.
    async function load() {
      const { count: total } = await supabase.from('profiles').select('*', { count: 'exact', head: true })
      const { count: premium } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('plan', 'premium')
      setStats({ totalUsers: total ?? 0, premiumUsers: premium ?? 0, freeUsers: (total ?? 0) - (premium ?? 0) })
    }
    load()
  }, [])

  async function addModule(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const { count } = await supabase.from('modules').select('*', { count: 'exact', head: true })
    const { error } = await supabase.from('modules').insert({
      title: moduleTitle,
      description: moduleDesc,
      order_index: (count ?? 0) + 1,
    })
    setSaving(false)
    setSavedMsg(error ? `Error: ${error.message}` : 'Module added')
    if (!error) { setModuleTitle(''); setModuleDesc('') }
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="font-display text-2xl font-semibold text-ink dark:text-paper">Admin</h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-ink/10 p-5 dark:border-white/10">
          <p className="text-2xl font-semibold text-ink dark:text-paper">{stats.totalUsers}</p>
          <p className="text-xs text-ink/50 dark:text-paper/50">Total students</p>
        </div>
        <div className="rounded-xl border border-ink/10 p-5 dark:border-white/10">
          <p className="text-2xl font-semibold text-premium">{stats.premiumUsers}</p>
          <p className="text-xs text-ink/50 dark:text-paper/50">Premium</p>
        </div>
        <div className="rounded-xl border border-ink/10 p-5 dark:border-white/10">
          <p className="text-2xl font-semibold text-ink dark:text-paper">{stats.freeUsers}</p>
          <p className="text-xs text-ink/50 dark:text-paper/50">Free + Ads</p>
        </div>
      </div>

      <div className="mt-10 rounded-xl border border-ink/10 p-6 dark:border-white/10">
        <h2 className="font-medium text-ink dark:text-paper">Add a module</h2>
        <form onSubmit={addModule} className="mt-4 space-y-3">
          <input
            value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} required
            placeholder="Module title" className="w-full rounded-lg border border-ink/15 bg-transparent px-3 py-2 text-sm dark:border-white/15"
          />
          <textarea
            value={moduleDesc} onChange={(e) => setModuleDesc(e.target.value)}
            placeholder="Description" className="w-full rounded-lg border border-ink/15 bg-transparent px-3 py-2 text-sm dark:border-white/15"
          />
          <button disabled={saving} className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper dark:bg-paper dark:text-ink">
            {saving ? 'Saving…' : 'Add module'}
          </button>
          {savedMsg && <p className="text-xs text-ink/50 dark:text-paper/50">{savedMsg}</p>}
        </form>
      </div>

      <p className="mt-8 text-xs text-ink/40 dark:text-paper/40">
        Lesson/note/quiz/live-class management follows the same pattern — inserting into their tables
        directly, protected by the "admin write" RLS policies in schema.sql. This panel intentionally
        ships with the module form as a working reference; extend it module-by-module rather than
        building all six admin forms speculatively.
      </p>
    </div>
  )
}

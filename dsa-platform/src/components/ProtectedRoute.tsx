import { Navigate } from 'react-router-dom'
import { ReactNode } from 'react'
import { useAuth } from '../contexts/AuthContext'

// Client-side routing convenience only. This decides what UI to *show*,
// not what data the user can *fetch* — Supabase RLS is the real gate.
// A user forcing this route open with modified JS still can't read
// premium rows; the query just comes back empty/denied.
export function ProtectedRoute({ children, requireAdmin = false }: { children: ReactNode; requireAdmin?: boolean }) {
  const { session, profile, loading } = useAuth()

  if (loading) return <div className="p-12 text-center text-ink/50">Loading…</div>
  if (!session) return <Navigate to="/login" replace />
  if (requireAdmin && !profile?.is_admin) return <Navigate to="/dashboard" replace />

  return <>{children}</>
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { RewardedAdModal } from '../components/RewardedAdModal'

export default function Dashboard() {
  const { profile, isPremiumActive } = useAuth()
  const [showAdModal, setShowAdModal] = useState(false)

  if (!profile) return null

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-ink/50 dark:text-paper/50">Welcome back</p>
          <h1 className="font-display text-2xl font-semibold text-ink dark:text-paper">{profile.name || profile.google_email}</h1>
        </div>
        {isPremiumActive ? (
          <span className="rounded-full bg-premiumSoft px-4 py-2 text-sm font-medium text-premium dark:bg-premium/20">
            💎 Premium active — no ads
          </span>
        ) : (
          <button
            onClick={() => setShowAdModal(true)}
            className="rounded-full bg-signal px-4 py-2 text-sm font-medium text-white"
          >
            ▶ Watch ad & continue learning
          </button>
        )}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Current plan" value={isPremiumActive ? 'Premium' : 'Free + Ads'} icon="💎" />
        <StatCard
          label={isPremiumActive ? 'Access' : 'Remaining learning time'}
          value={isPremiumActive ? 'Unlimited' : `${profile.learning_minutes} min`}
          icon="⏱️"
        />
        <StatCard label="Course progress" value="Module 1 of 12" icon="🎯" />
        <StatCard
          label="Premium expiry"
          value={profile.premium_expiry ? new Date(profile.premium_expiry).toLocaleDateString() : '—'}
          icon="📅"
        />
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        <DashCard to="/live-classes" icon="🎥" title="Join Live Class" desc="See today's schedule and jump into the next session." />
        <DashCard to="/practice" icon="📝" title="Practice Questions" desc="Work through problems by module and difficulty." />
        <DashCard to="/quizzes" icon="🧠" title="Quizzes" desc="Check your understanding module by module." />
        <DashCard to="/notes" icon="📖" title="Notes" desc="Reference notes for every module, downloadable." />
        <DashCard to="/course" icon="📚" title="Current DSA Course" desc="Continue where you left off." />
        {!isPremiumActive && (
          <DashCard to="/pricing" icon="💳" title="Upgrade to Premium" desc="₹499/month — full access, no ads." highlight />
        )}
      </div>

      {showAdModal && <RewardedAdModal onClose={() => setShowAdModal(false)} />}
    </div>
  )
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="rounded-2xl border border-ink/10 p-5 dark:border-white/10">
      <p className="text-xl">{icon}</p>
      <p className="mt-3 text-lg font-semibold text-ink dark:text-paper">{value}</p>
      <p className="text-xs text-ink/50 dark:text-paper/50">{label}</p>
    </div>
  )
}

function DashCard({ to, icon, title, desc, highlight }: { to: string; icon: string; title: string; desc: string; highlight?: boolean }) {
  return (
    <Link
      to={to}
      className={`rounded-2xl border p-6 transition-colors ${
        highlight
          ? 'border-premium bg-premiumSoft hover:bg-premiumSoft/70 dark:bg-premium/10'
          : 'border-ink/10 hover:bg-ink/5 dark:border-white/10 dark:hover:bg-white/5'
      }`}
    >
      <p className="text-xl">{icon}</p>
      <p className="mt-3 font-medium text-ink dark:text-paper">{title}</p>
      <p className="mt-1 text-sm text-ink/60 dark:text-paper/60">{desc}</p>
    </Link>
  )
}

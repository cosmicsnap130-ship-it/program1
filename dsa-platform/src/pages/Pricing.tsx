import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

declare global {
  interface Window { Razorpay: any }
}

export default function Pricing() {
  const { session, profile, signInWithGoogle, refreshProfile } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function upgradeToPremium() {
    if (!session) {
      await signInWithGoogle()
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-order`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const order = await res.json()
      if (!res.ok) throw new Error(order.error ?? 'Could not start payment')

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: 'INR',
        name: 'Pathway — DSA Learning',
        description: 'Premium — 1 month',
        order_id: order.orderId,
        handler: async () => {
          // The webhook is what actually activates Premium — this just
          // refreshes the profile a moment later so the UI catches up.
          setTimeout(refreshProfile, 2500)
        },
        theme: { color: '#3D5AFE' },
      })
      rzp.on('payment.failed', () => setError('Payment failed. Premium was not activated.'))
      rzp.open()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-16">
      <h1 className="font-display text-3xl font-semibold text-ink dark:text-paper">Pricing</h1>
      <p className="mt-2 text-ink/60 dark:text-paper/60">Straightforward, cancel anytime.</p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {/* Free plan */}
        <div className="rounded-2xl border border-ink/10 p-8 dark:border-white/10">
          <p className="font-mono text-xs uppercase text-ink/40 dark:text-paper/40">Free + Ads</p>
          <p className="mt-2 font-display text-3xl font-semibold text-ink dark:text-paper">₹0</p>
          <ul className="mt-6 space-y-3 text-sm text-ink/70 dark:text-paper/70">
            <li>Limited learning time, topped up by watching rewarded ads</li>
            <li>Preview lessons from every module</li>
            <li>Free-tier access rules for live classes, set by admin</li>
            <li>Ads shown between sessions</li>
          </ul>
          {!session && (
            <button onClick={signInWithGoogle} className="mt-8 w-full rounded-full border border-ink/15 py-3 text-sm font-medium dark:border-white/20 dark:text-paper">
              Start free
            </button>
          )}
        </div>

        {/* Premium plan — visually highlighted */}
        <div className="relative overflow-hidden rounded-2xl border-2 border-premium bg-premiumSoft p-8 dark:bg-ink dark:border-premium">
          <span className="absolute right-6 top-6 rounded-full bg-premium px-3 py-1 text-xs font-medium text-white">Most popular</span>
          <p className="font-mono text-xs uppercase text-premium">Premium</p>
          <p className="mt-2 font-display text-3xl font-semibold text-ink dark:text-paper">
            ₹499 <span className="text-base font-normal text-ink/50 dark:text-paper/50">/ month</span>
          </p>
          <ul className="mt-6 space-y-3 text-sm text-ink/80 dark:text-paper/80">
            <li>Full DSA course — all 12 modules</li>
            <li>Live classes on Google Meet</li>
            <li>Notes, practice questions, quizzes</li>
            <li>Progress tracking and class schedule</li>
            <li>No ads, no time restrictions</li>
          </ul>

          {profile?.plan === 'premium' ? (
            <div className="mt-8 rounded-full bg-ink py-3 text-center text-sm font-medium text-paper dark:bg-paper dark:text-ink">
              Premium active
              {profile.premium_expiry && (
                <span className="block text-xs font-normal opacity-70">
                  until {new Date(profile.premium_expiry).toLocaleDateString()}
                </span>
              )}
            </div>
          ) : (
            <button
              onClick={upgradeToPremium}
              disabled={loading}
              className="mt-8 w-full rounded-full bg-premium py-3 text-sm font-medium text-white hover:bg-premium/90 disabled:opacity-60"
            >
              {loading ? 'Starting payment…' : 'Upgrade to Premium'}
            </button>
          )}
          {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
        </div>
      </div>

      <p className="mt-8 max-w-2xl text-xs text-ink/40 dark:text-paper/40">
        Premium access activates automatically once payment is verified by our backend — this can take
        a few seconds after checkout. If a payment fails, no charge is made and your plan does not change.
      </p>
    </div>
  )
}

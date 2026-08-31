import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

const AD_SECONDS = 30

type Phase = 'idle' | 'playing' | 'verifying' | 'done' | 'error'

export function RewardedAdModal({ onClose }: { onClose: () => void }) {
  const { refreshProfile } = useAuth()
  const [phase, setPhase] = useState<Phase>('idle')
  const [secondsLeft, setSecondsLeft] = useState(AD_SECONDS)
  const [message, setMessage] = useState('')
  const tokenRef = useRef<string | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => () => { if (timerRef.current) window.clearInterval(timerRef.current) }, [])

  async function startAd() {
    setPhase('playing')
    setSecondsLeft(AD_SECONDS)

    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ad-reward`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({ action: 'start' }),
    })
    const data = await res.json()
    if (!res.ok) {
      setPhase('error')
      setMessage(data.error ?? 'Could not start ad')
      return
    }
    tokenRef.current = data.token

    timerRef.current = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current)
          completeAd()
          return 0
        }
        return s - 1
      })
    }, 1000)
  }

  async function completeAd() {
    setPhase('verifying')
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ad-reward`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({ action: 'complete', token: tokenRef.current }),
    })
    const data = await res.json()
    if (!res.ok) {
      setPhase('error')
      setMessage(data.error ?? 'Reward could not be verified')
      return
    }
    setMessage(`+${data.granted} minutes added.`)
    setPhase('done')
    await refreshProfile()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-paper p-6 dark:bg-ink dark:border dark:border-white/10">
        {phase === 'idle' && (
          <>
            <h3 className="font-display text-lg font-semibold text-ink dark:text-paper">Watch an ad, earn learning time</h3>
            <p className="mt-2 text-sm text-ink/60 dark:text-paper/60">
              One completed ad adds learning minutes to your account. Daily and monthly limits apply.
            </p>
            <div className="mt-5 flex gap-3">
              <button onClick={startAd} className="flex-1 rounded-full bg-signal py-2.5 text-sm font-medium text-white">
                Watch ad
              </button>
              <button onClick={onClose} className="rounded-full px-4 py-2.5 text-sm text-ink/60 dark:text-paper/60">
                Cancel
              </button>
            </div>
          </>
        )}

        {phase === 'playing' && (
          <>
            <div className="flex aspect-video items-center justify-center rounded-xl bg-ink/90 text-paper">
              <span className="font-mono text-3xl">{secondsLeft}s</span>
            </div>
            <p className="mt-3 text-center text-xs text-ink/50 dark:text-paper/50">
              Ad in progress — stay on this screen to complete it
            </p>
          </>
        )}

        {phase === 'verifying' && <p className="py-6 text-center text-sm text-ink/60 dark:text-paper/60">Verifying…</p>}

        {phase === 'done' && (
          <>
            <p className="text-center font-display text-lg text-ink dark:text-paper">Reward added</p>
            <p className="mt-1 text-center text-sm text-ink/60 dark:text-paper/60">{message}</p>
            <button onClick={onClose} className="mt-5 w-full rounded-full bg-ink py-2.5 text-sm font-medium text-paper dark:bg-paper dark:text-ink">
              Continue learning
            </button>
          </>
        )}

        {phase === 'error' && (
          <>
            <p className="text-center text-sm text-red-600">{message}</p>
            <button onClick={onClose} className="mt-5 w-full rounded-full border border-ink/10 py-2.5 text-sm dark:border-white/10 dark:text-paper">
              Close
            </button>
          </>
        )}
      </div>
    </div>
  )
}

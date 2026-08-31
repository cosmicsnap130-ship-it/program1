// supabase/functions/ad-reward/index.ts
//
// CAVEAT (be honest with users about this): this is a client-side-timer ad
// system, not true server-side-verified (SSV) rewarded ads like AdMob on
// mobile. There is no ad network in the loop confirming completion. What
// this function DOES guarantee, server-side:
//   1. A reward can only be claimed after a session was started AND at least
//      `ad_duration_seconds` has genuinely elapsed in server time — a user
//      can't just call "grant reward" instantly from devtools.
//   2. Daily and monthly minute caps are enforced against the database, not
//      trusted from the client.
//   3. Each session token can only be consumed once.
// It does NOT guarantee the video actually played, was visible, or wasn't
// muted/backgrounded — closing that gap requires a real rewarded-ad network
// (Google Ad Manager) or moving this feature into the Flutter/AdMob app.
//
// POST body: { action: "start" } -> { token }
// POST body: { action: "complete", token } -> { granted: number, learning_minutes: number }

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const AD_DURATION_SECONDS = 28 // slightly under the 30s ad to allow for network jitter

Deno.serve(async (req) => {
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Missing auth' }, 401)

    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: userData, error: userErr } = await supabaseAuth.auth.getUser()
    if (userErr || !userData.user) return json({ error: 'Invalid session' }, 401)
    const userId = userData.user.id

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const body = await req.json()

    if (body.action === 'start') {
      const { data, error } = await admin
        .from('ad_sessions')
        .insert({ user_id: userId })
        .select('token')
        .single()
      if (error) return json({ error: error.message }, 500)
      return json({ token: data.token })
    }

    if (body.action === 'complete') {
      const { data: config } = await admin.from('ad_reward_config').select('*').single()
      const { data: session, error: sessErr } = await admin
        .from('ad_sessions')
        .select('*')
        .eq('token', body.token)
        .eq('user_id', userId)
        .single()

      if (sessErr || !session) return json({ error: 'Unknown ad session' }, 400)
      if (session.consumed) return json({ error: 'Session already used' }, 400)

      const elapsedSeconds = (Date.now() - new Date(session.started_at).getTime()) / 1000
      if (elapsedSeconds < AD_DURATION_SECONDS) {
        return json({ error: 'Ad not yet complete' }, 400)
      }

      // Enforce daily cap
      const startOfDay = new Date()
      startOfDay.setHours(0, 0, 0, 0)
      const { count: todayCount } = await admin
        .from('ad_reward_events')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', startOfDay.toISOString())

      if ((todayCount ?? 0) >= config.max_ads_per_day) {
        return json({ error: 'Daily ad limit reached' }, 429)
      }

      // Enforce monthly minutes cap
      const startOfMonth = new Date()
      startOfMonth.setDate(1)
      startOfMonth.setHours(0, 0, 0, 0)
      const { data: monthEvents } = await admin
        .from('ad_reward_events')
        .select('minutes_granted')
        .eq('user_id', userId)
        .gte('created_at', startOfMonth.toISOString())
      const monthTotal = (monthEvents ?? []).reduce((sum, e) => sum + e.minutes_granted, 0)

      if (monthTotal >= config.max_minutes_per_month) {
        return json({ error: 'Monthly learning-time limit reached' }, 429)
      }

      const grant = config.minutes_per_ad

      await admin.from('ad_sessions').update({ consumed: true }).eq('token', body.token)
      await admin.from('ad_reward_events').insert({
        user_id: userId,
        minutes_granted: grant,
        ad_session_token: body.token,
      })

      const { data: profile } = await admin
        .from('profiles')
        .select('learning_minutes')
        .eq('id', userId)
        .single()

      const newTotal = (profile?.learning_minutes ?? 0) + grant
      await admin.from('profiles').update({ learning_minutes: newTotal }).eq('id', userId)

      return json({ granted: grant, learning_minutes: newTotal })
    }

    return json({ error: 'Unknown action' }, 400)
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

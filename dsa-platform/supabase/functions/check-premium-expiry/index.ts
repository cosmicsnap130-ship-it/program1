// supabase/functions/check-premium-expiry/index.ts
//
// Schedule this to run hourly via Supabase's built-in Cron (Dashboard →
// Edge Functions → check-premium-expiry → Cron, e.g. "0 * * * *").
// It's a safety net, not the primary gate: is_premium_active() in schema.sql
// already checks premium_expiry live on every RLS-protected query, so a user
// can never access premium content past expiry even before this cron runs.
// This job just flips `plan` back to 'free' so the dashboard/UI reflects it.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

Deno.serve(async () => {
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const { data, error } = await admin
    .from('profiles')
    .update({ plan: 'free' })
    .lt('premium_expiry', new Date().toISOString())
    .eq('plan', 'premium')
    .select('id')

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  return new Response(JSON.stringify({ downgraded: data?.length ?? 0 }), { status: 200 })
})

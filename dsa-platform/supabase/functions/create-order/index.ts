// supabase/functions/create-order/index.ts
// Called by the frontend right before opening Razorpay checkout.
// Creates an order server-side so the amount can never be tampered with
// from the client (a user editing frontend JS cannot pay ₹1 for Premium).
//
// Deploy: supabase functions deploy create-order
// Secrets needed (set via `supabase secrets set`):
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const PREMIUM_AMOUNT_PAISE = 49900 // ₹499.00 — fixed server-side, never trust a client-sent amount

Deno.serve(async (req) => {
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Missing auth' }, 401)

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Verify the caller's JWT and get their user id
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: userData, error: userErr } = await supabaseAuth.auth.getUser()
    if (userErr || !userData.user) return json({ error: 'Invalid session' }, 401)
    const userId = userData.user.id

    const keyId = Deno.env.get('RAZORPAY_KEY_ID')!
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET')!
    const auth = btoa(`${keyId}:${keySecret}`)

    const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: PREMIUM_AMOUNT_PAISE,
        currency: 'INR',
        notes: { user_id: userId, plan: 'premium_monthly' },
      }),
    })

    if (!orderRes.ok) {
      const err = await orderRes.text()
      return json({ error: 'Razorpay order creation failed', detail: err }, 502)
    }

    const order = await orderRes.json()

    // Record the pending order so the webhook has something to match against
    await supabaseAdmin.from('payment_orders').insert({
      user_id: userId,
      razorpay_order_id: order.id,
      amount_paise: PREMIUM_AMOUNT_PAISE,
      status: 'created',
    })

    return json({ orderId: order.id, amount: PREMIUM_AMOUNT_PAISE, keyId })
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

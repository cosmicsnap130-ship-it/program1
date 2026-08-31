// supabase/functions/razorpay-webhook/index.ts
//
// This is the ONLY place in the whole system that ever sets plan='premium'.
// The frontend NEVER writes plan/premium_expiry directly (blocked by both
// RLS and the guard_privileged_profile_fields trigger in schema.sql), so a
// user editing frontend JS or replaying API calls cannot grant themselves
// Premium — only a verified webhook signature from Razorpay can.
//
// Configure this URL in the Razorpay Dashboard → Webhooks:
//   https://<project-ref>.functions.supabase.co/razorpay-webhook
// Subscribe to event: payment.captured
//
// Secrets needed:
//   RAZORPAY_WEBHOOK_SECRET, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

Deno.serve(async (req) => {
  const rawBody = await req.text()
  const signature = req.headers.get('x-razorpay-signature')
  const secret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET')!

  if (!signature || !(await validSignature(rawBody, signature, secret))) {
    // Reject anything that isn't provably from Razorpay. This is the crux of
    // "verify the payment using a secure backend before changing the plan" —
    // without this check, anyone could POST a fake "payment succeeded" body.
    return new Response('Invalid signature', { status: 401 })
  }

  const event = JSON.parse(rawBody)
  if (event.event !== 'payment.captured') {
    return new Response('Ignored', { status: 200 })
  }

  const payment = event.payload.payment.entity
  const orderId = payment.order_id as string
  const paymentId = payment.id as string

  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const { data: order, error: orderErr } = await supabaseAdmin
    .from('payment_orders')
    .select('*')
    .eq('razorpay_order_id', orderId)
    .single()

  if (orderErr || !order) {
    return new Response('Unknown order', { status: 404 })
  }

  // Idempotency: if this order was already verified, don't double-extend expiry
  if (order.status === 'paid') {
    return new Response('Already processed', { status: 200 })
  }

  const now = new Date()
  const oneMonthFromNow = new Date(now.setMonth(now.getMonth() + 1))

  await supabaseAdmin
    .from('payment_orders')
    .update({ status: 'paid', razorpay_payment_id: paymentId, verified_at: new Date().toISOString() })
    .eq('razorpay_order_id', orderId)

  await supabaseAdmin
    .from('profiles')
    .update({ plan: 'premium', premium_expiry: oneMonthFromNow.toISOString() })
    .eq('id', order.user_id)

  return new Response('OK', { status: 200 })
})

async function validSignature(body: string, signature: string, secret: string): Promise<boolean> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(body))
  const expected = Array.from(new Uint8Array(mac)).map(b => b.toString(16).padStart(2, '0')).join('')
  return timingSafeEqual(expected, signature)
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let result = 0
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return result === 0
}

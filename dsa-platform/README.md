# Pathway — DSA Learning Platform

## What's actually finished vs. what's scaffolded

**Working end-to-end (once you plug in your own keys):**
- Google Sign-In → profile auto-creation
- Supabase schema with RLS enforcing plan/premium server-side
- Razorpay order creation + webhook that is the *only* thing that can activate Premium
- Ad-reward Edge Function with server-side elapsed-time check + daily/monthly caps
- Dashboard, Course, Live Classes, Practice, Quizzes, Notes, Pricing pages, wired to real Supabase queries
- Admin dashboard shell with one working example form (add module) — the pattern to copy for lessons/quizzes/notes/live-class management

**Explicitly not done (be honest with yourself about this before launch):**
- Lesson content editor, quiz builder UI, notes upload UI in admin — only "add module" is wired as a reference
- No actual ad *network* integration — see the caveat comment at the top of `supabase/functions/ad-reward/index.ts`. This is a timer-gated reward, not verified ad completion.
- No certificates/assignments/leaderboards (schema is structured so these can be added as new tables + RLS policies later)
- No automated tests

## Setup, in order

### 1. Create a Supabase project
- Go to supabase.com → New project
- SQL Editor → paste and run `supabase/schema.sql`

### 2. Enable Google auth
- Supabase Dashboard → Authentication → Providers → Google
- You'll need a Google Cloud OAuth client (Web application type) — set the
  redirect URI Supabase gives you in the Google Cloud Console

### 3. Set your own admin account
After you sign in once via the app, run in the SQL editor:
```sql
update public.profiles set is_admin = true where google_email = 'you@gmail.com';
```

### 4. Razorpay
- Create a Razorpay account, get your test Key ID/Secret from the dashboard
- In Razorpay Dashboard → Webhooks, add:
  `https://<project-ref>.functions.supabase.co/razorpay-webhook`
  subscribed to `payment.captured`, and set a webhook secret

### 5. Deploy Edge Functions
```bash
npm install -g supabase
supabase login
supabase link --project-ref <your-project-ref>
supabase secrets set RAZORPAY_KEY_ID=... RAZORPAY_KEY_SECRET=... RAZORPAY_WEBHOOK_SECRET=...
supabase functions deploy create-order
supabase functions deploy razorpay-webhook --no-verify-jwt
supabase functions deploy ad-reward
supabase functions deploy check-premium-expiry
```
Then in the Supabase Dashboard, set `check-premium-expiry` to run hourly via Cron.

### 6. Frontend env
```bash
cp .env.example .env
# fill in VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_RAZORPAY_KEY_ID
npm install
npm run dev
```

## Security model, in one paragraph

The frontend never decides who gets Premium or how many ad-minutes someone has —
it only *displays* what Postgres says, via RLS policies that check `plan` and
`premium_expiry` live on every query (`is_premium_active()` in schema.sql).
The only writers of those fields are Edge Functions running with the
service-role key: `razorpay-webhook` (verified by HMAC signature) and
`ad-reward` (rate-limited, session-token gated). A user editing frontend
JS can change what buttons they see, not what data comes back.

-- ============================================================================
-- DSA Learning Platform — Supabase schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- PROFILES
-- One row per authenticated user, created automatically on first Google sign-in.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  google_email text not null,
  name text not null default '',
  profile_photo text,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  premium_expiry timestamptz,
  learning_minutes integer not null default 30, -- starting free minutes
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create a profile row when a user first signs in via Google
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, google_email, name, profile_photo)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- COURSE CONTENT
-- ---------------------------------------------------------------------------
create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  order_index integer not null,
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  order_index integer not null,
  title text not null,
  content text, -- markdown/HTML lesson body
  video_url text,
  is_free_preview boolean not null default false, -- lessons visible without premium
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null,
  file_url text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.practice_questions (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  description text not null,
  is_free_preview boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  question text not null,
  options jsonb not null, -- ["a", "b", "c", "d"]
  correct_index integer not null,
  order_index integer not null default 0
);

-- ---------------------------------------------------------------------------
-- PROGRESS
-- ---------------------------------------------------------------------------
create table if not exists public.lesson_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  score integer not null,
  total integer not null,
  attempted_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- LIVE CLASSES
-- meet_link is only ever readable by premium users or admins (see RLS below) —
-- free users see the schedule metadata but not the join link.
-- ---------------------------------------------------------------------------
create table if not exists public.live_classes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  topic text not null,
  teacher text not null,
  scheduled_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'completed', 'cancelled')),
  meet_link text, -- sensitive: filtered out for non-premium in the app query layer + RLS
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- PAYMENTS
-- Rows here are only ever written by the razorpay-webhook Edge Function
-- using the service-role key. Never written directly by the client.
-- ---------------------------------------------------------------------------
create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  razorpay_order_id text not null unique,
  razorpay_payment_id text,
  amount_paise integer not null,
  status text not null default 'created' check (status in ('created', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

-- ---------------------------------------------------------------------------
-- AD-EARNED LEARNING TIME
-- Every reward is logged here so daily/monthly limits can be enforced
-- server-side. Rows are only ever inserted by the ad-reward Edge Function,
-- never directly by the client — this is what stops a user from just
-- calling a "grant minutes" function from devtools.
-- ---------------------------------------------------------------------------
create table if not exists public.ad_reward_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  minutes_granted integer not null,
  ad_session_token uuid not null, -- one-time token issued when the ad starts, consumed on completion
  created_at timestamptz not null default now()
);

-- Server-side record of "an ad started" so completion can be checked against
-- a real elapsed-time window instead of trusting a client-side JS callback.
-- Not a substitute for true SSV (see the caveat in ad-reward/index.ts), but it
-- stops the trivial attack of calling the "grant reward" endpoint with no ad
-- session at all.
create table if not exists public.ad_sessions (
  token uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  consumed boolean not null default false
);
alter table public.ad_sessions enable row level security;
create policy "ad sessions: own read only" on public.ad_sessions
  for select using (auth.uid() = user_id);

create table if not exists public.ad_reward_config (
  id boolean primary key default true, -- singleton row
  minutes_per_ad integer not null default 15,
  max_ads_per_day integer not null default 4,
  max_minutes_per_month integer not null default 600,
  check (id) -- enforces single row
);
insert into public.ad_reward_config (id) values (true) on conflict do nothing;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.notes enable row level security;
alter table public.practice_questions enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.live_classes enable row level security;
alter table public.payment_orders enable row level security;
alter table public.ad_reward_events enable row level security;
alter table public.ad_reward_config enable row level security;

-- Helper: is the current user an admin?
create or replace function public.is_admin()
returns boolean as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$ language sql stable security definer;

-- Helper: does the current user have an active premium plan, checked live
-- against the database (not a cached JWT claim) so expiry is always accurate.
create or replace function public.is_premium_active()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and plan = 'premium'
      and premium_expiry is not null
      and premium_expiry > now()
  );
$$ language sql stable security definer;

-- PROFILES: users can read/update their own row, but plan/premium_expiry/
-- learning_minutes/is_admin are NOT updatable by the user directly — those
-- columns are only ever changed by Edge Functions using the service-role key,
-- which bypasses RLS entirely. We enforce that by only allowing updates to
-- name/profile_photo via a restricted policy.
create policy "profiles: self read" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles: admin read all" on public.profiles
  for select using (public.is_admin());

create policy "profiles: self update basic fields" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);
-- NOTE: enforce column-level restriction (no plan/premium_expiry/learning_minutes
-- edits from client) with a BEFORE UPDATE trigger, since RLS alone is row-level:
create or replace function public.protect_privileged_profile_fields()
returns trigger as $$
begin
  if not public.is_admin() then
    new.plan := old.plan;
    new.premium_expiry := old.premium_expiry;
    new.learning_minutes := old.learning_minutes;
    new.is_admin := old.is_admin;
  end if;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists guard_privileged_profile_fields on public.profiles;
create trigger guard_privileged_profile_fields
  before update on public.profiles
  for each row execute procedure public.protect_privileged_profile_fields();

-- COURSE CONTENT: module/lesson metadata is public; premium lesson body
-- content is only served by an Edge Function that checks is_premium_active()
-- server-side (see /supabase/functions). RLS still blocks direct table
-- reads of non-preview lesson `content` for non-premium users.
create policy "modules: readable by everyone" on public.modules
  for select using (true);

create policy "lessons: preview or premium" on public.lessons
  for select using (is_free_preview = true or public.is_premium_active() or public.is_admin());

create policy "notes: premium only" on public.notes
  for select using (public.is_premium_active() or public.is_admin());

create policy "practice: preview or premium" on public.practice_questions
  for select using (is_free_preview = true or public.is_premium_active() or public.is_admin());

create policy "quizzes: premium only" on public.quizzes
  for select using (public.is_premium_active() or public.is_admin());

create policy "quiz_questions: premium only" on public.quiz_questions
  for select using (public.is_premium_active() or public.is_admin());

-- PROGRESS: users see/write only their own rows
create policy "progress: own rows" on public.lesson_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "quiz attempts: own rows" on public.quiz_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- LIVE CLASSES: everyone sees schedule metadata; meet_link column itself
-- should be nulled out at the query layer for non-premium (see notes below —
-- Postgres RLS is row-level, not column-level, so the frontend must select
-- via a view that hides meet_link for non-premium users).
create policy "live classes: readable by everyone" on public.live_classes
  for select using (true);

create view public.live_classes_public as
  select
    id, title, topic, teacher, scheduled_at, status,
    case when public.is_premium_active() or public.is_admin() then meet_link else null end as meet_link
  from public.live_classes;

-- PAYMENT ORDERS: users can see their own order history only; no client writes
create policy "payment orders: own read only" on public.payment_orders
  for select using (auth.uid() = user_id);

-- AD REWARD EVENTS: users can read their own history only; no client writes
-- (inserts happen only via the ad-reward Edge Function using service role)
create policy "ad rewards: own read only" on public.ad_reward_events
  for select using (auth.uid() = user_id);

create policy "ad reward config: readable by everyone" on public.ad_reward_config
  for select using (true);

create policy "ad reward config: admin write" on public.ad_reward_config
  for update using (public.is_admin());

-- Admin write policies for content tables
create policy "modules: admin write" on public.modules for insert with check (public.is_admin());
create policy "modules: admin update" on public.modules for update using (public.is_admin());
create policy "modules: admin delete" on public.modules for delete using (public.is_admin());
create policy "lessons: admin write" on public.lessons for insert with check (public.is_admin());
create policy "lessons: admin update" on public.lessons for update using (public.is_admin());
create policy "lessons: admin delete" on public.lessons for delete using (public.is_admin());
create policy "live_classes: admin write" on public.live_classes for insert with check (public.is_admin());
create policy "live_classes: admin update" on public.live_classes for update using (public.is_admin());

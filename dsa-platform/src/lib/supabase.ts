import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill in your project values.'
  )
}

// IMPORTANT: this file must only ever use the ANON key.
// The service-role key must never be imported into frontend code —
// it belongs only inside Supabase Edge Function secrets.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

export type Plan = 'free' | 'premium'

export interface Profile {
  id: string
  google_email: string
  name: string
  profile_photo: string | null
  plan: Plan
  premium_expiry: string | null
  learning_minutes: number
  is_admin: boolean
  created_at: string
  updated_at: string
}

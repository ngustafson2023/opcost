import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.generated'

// Only use in Next.js API routes and cron jobs — never client-side
export function createSupabaseAdmin() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Missing Supabase server env vars')
  return createClient<Database>(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

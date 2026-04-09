import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.generated'

export function createSupabaseBrowserClient(url: string, anonKey: string) {
  return createClient<Database>(url, anonKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  })
}

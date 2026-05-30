import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/types'

/** Cliente com service_role — bypassa RLS. Usar apenas em API routes server-to-server. */
export function createServiceClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )
}

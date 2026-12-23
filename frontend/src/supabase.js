import { createClient } from '@supabase/supabase-js'

// Both values are public by design. Row level security (supabase/schema.sql) protects the data.
// Never put the secret key or the Google client secret in the frontend.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL ?? 'https://oymqprpzwumyhoqleukx.supabase.co',
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_x59ecqeSnOXTLM8Saw4x4g_64eXmjR6',
)

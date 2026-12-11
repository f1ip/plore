import { createClient } from "@supabase/supabase-js"

// Same publishable key the app ships with; the demo tables are open to it.
export const db = createClient("https://xucereijpvrfppjzunhh.supabase.co", "sb_publishable_Qe0-d7iIBobkDA1tQ1TBHQ_n9q6DSB7", {
  auth: { persistSession: false, autoRefreshToken: false },
})

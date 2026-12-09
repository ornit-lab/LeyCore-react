import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = 'https://grvwpbrovluwvokscjbf.supabase.co'
const KEY = 'sb_publishable_Ej9FIc-8wZbxxOGRjBvapw_s4u9rYtc'

export let supabase = null
try {
  supabase = createClient(SUPABASE_URL, KEY, { auth: { persistSession: true } })
} catch (e) {
  console.error('Supabase init:', e)
}
export const db = () => supabase
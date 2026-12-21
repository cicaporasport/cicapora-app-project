import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

console.log('=== SUPABASE DEBUG ===')
console.log('URL:', supabaseUrl)
console.log('KEY exists:', !!supabaseAnonKey)
console.log('KEY length:', supabaseAnonKey?.length)

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase URL or Anon Key is missing')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
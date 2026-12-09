import { createClient } from '@supabase/supabase-js'

// せとむすびと同じデータベースを使う（OPS_APP_PLAN.md: データの置き場所はせとむすびと同じ）。
// ログイン状態の保存先の名前は、せとむすびと分けておく（同じ端末で両方を使っても混ざらないように）。
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anonKey) {
  throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY が設定されていません（caretaku/.env.local）')
}

export const supabase = createClient(url, anonKey, {
  auth: {
    storageKey: 'caretaku-auth',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

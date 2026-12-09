import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { MemberRole } from '../lib/roles'

export type Membership = {
  memberId: string
  businessId: string
  businessName: string
  role: MemberRole
  displayName: string
}

type AuthState = {
  session: Session | null
  user: User | null
  /** ログイン状態と所属を確認中 */
  loading: boolean
  /** いまログインしている人の所属を読み終えたか（ログイン直後は少し遅れて届く） */
  membershipsReady: boolean
  /** 所属している事業所（ふつうは1つ） */
  memberships: Membership[]
  /** いま操作している事業所（最初の所属） */
  current: Membership | null
  refreshMemberships: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [loading, setLoading] = useState(true)
  // 所属を読み終えた相手のユーザーID。ログイン中の人と一致すれば「読み終えた」
  const [loadedFor, setLoadedFor] = useState<string | null | undefined>(undefined)

  const loadMemberships = useCallback(async (s: Session | null) => {
    if (!s) {
      setMemberships([])
      setLoadedFor(null)
      return
    }
    const { data, error } = await supabase.rpc('ct_my_memberships')
    if (error) {
      console.error('[ct_my_memberships]', error)
      setMemberships([])
      setLoadedFor(s.user.id)
      return
    }
    setMemberships(
      (data ?? []).map((r: { member_id: string; business_id: string; business_name: string; role: MemberRole; display_name: string }) => ({
        memberId: r.member_id,
        businessId: r.business_id,
        businessName: r.business_name,
        role: r.role,
        displayName: r.display_name,
      })),
    )
    setLoadedFor(s.user.id)
  }, [])

  useEffect(() => {
    let cancelled = false
    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled) return
      setSession(data.session)
      await loadMemberships(data.session)
      if (!cancelled) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      // 認証イベントの処理中に別のSupabase呼び出しを待つと固まることがあるため、少し後で読む
      setTimeout(() => { void loadMemberships(s) }, 0)
    })
    return () => {
      cancelled = true
      sub.subscription.unsubscribe()
    }
  }, [loadMemberships])

  const refreshMemberships = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    await loadMemberships(data.session)
  }, [loadMemberships])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setMemberships([])
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        membershipsReady: loadedFor === (session?.user.id ?? null),
        memberships,
        current: memberships[0] ?? null,
        refreshMemberships,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth は AuthProvider の中で使ってください')
  return ctx
}

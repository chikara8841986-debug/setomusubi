import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { MemberRole } from './roles'

export type VehicleRow = {
  id: string
  name: string
  active: boolean
  has_wheelchair: boolean
  has_reclining_wheelchair: boolean
  has_stretcher: boolean
  companion_capacity: number | null
}

export type MemberRow = {
  id: string
  display_name: string
  role: MemberRole
  active: boolean
}

/** 事業所の車両と従業員（予定の登録・表示で使う） */
export function useTeam(businessId: string | undefined) {
  const [vehicles, setVehicles] = useState<VehicleRow[]>([])
  const [members, setMembers] = useState<MemberRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    if (!businessId) return
    setError('')
    const [v, m] = await Promise.all([
      supabase
        .from('vehicles')
        .select('id, name, active, has_wheelchair, has_reclining_wheelchair, has_stretcher, companion_capacity')
        .eq('business_id', businessId)
        .order('sort_order')
        .order('created_at'),
      supabase
        .from('ct_members')
        .select('id, display_name, role, active')
        .eq('business_id', businessId)
        .order('created_at'),
    ])
    if (v.error || m.error) setError('車両と従業員を読み込めませんでした。画面を再読み込みしてください。')
    setVehicles((v.data ?? []) as VehicleRow[])
    setMembers((m.data ?? []) as MemberRow[])
    setLoading(false)
  }, [businessId])

  useEffect(() => { void reload() }, [reload])

  return { vehicles, members, loading, error, reload }
}

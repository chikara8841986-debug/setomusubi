import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useTeam } from '../lib/useTeam'
import { equipmentLabel } from '../lib/equipment'
import { fmtDay, hm, shiftDate, todayJst, weekDates } from '../lib/dates'
import { bookerLabel, serviceLabel } from '../lib/rideOptions'

export type RideRow = {
  id: string
  ride_date: string
  start_time: string
  end_time: string
  vehicle_id: string | null
  driver_member_id: string | null
  service_type: string
  booker_type: string
  booker_org: string | null
  booker_name: string | null
  round_trip: boolean
  dest_escort: string | null
  care_level: string | null
  companion_count: number
  customer_name: string
  pickup: string | null
  destination: string | null
  equipment: string | null
  notes: string | null
  status: 'scheduled' | 'done' | 'cancelled'
}

const ONLY_MINE_KEY = 'caretaku-only-mine'

// 予定表（ホーム）。週の7日から日を選び、その日の予定を時間順に並べる。
export default function Schedule() {
  const { current } = useAuth()
  const businessId = current?.businessId
  const { vehicles, members, loading: teamLoading } = useTeam(businessId)
  const [params, setParams] = useSearchParams()
  const date = params.get('date') ?? todayJst()
  const week = useMemo(() => weekDates(date), [date])

  const [rides, setRides] = useState<RideRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCancelled, setShowCancelled] = useState(false)
  // ドライバーは最初「自分の担当だけ」を表示（切り替えた状態は端末に覚えておく）
  const [onlyMine, setOnlyMine] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(ONLY_MINE_KEY)
      if (saved !== null) return saved === '1'
    } catch { /* 保存できない端末では既定値 */ }
    return current?.role === 'driver'
  })

  const setDate = (d: string) => setParams({ date: d }, { replace: true })

  const load = useCallback(async () => {
    if (!businessId) return
    setError('')
    const { data, error: err } = await supabase
      .from('ct_rides')
      .select('id, ride_date, start_time, end_time, vehicle_id, driver_member_id, customer_name, pickup, destination, equipment, notes, status, service_type, booker_type, booker_org, booker_name, round_trip, dest_escort, care_level, companion_count')
      .eq('business_id', businessId)
      .gte('ride_date', week[0])
      .lte('ride_date', week[6])
      .order('ride_date')
      .order('start_time')
    if (err) setError('予定を読み込めませんでした。画面を再読み込みしてください。')
    setRides((data ?? []) as RideRow[])
    setLoading(false)
  }, [businessId, week])

  useEffect(() => { void load() }, [load])

  const vehicleName = (id: string | null) => (id ? vehicles.find((v) => v.id === id)?.name ?? '（不明な車）' : '使わない')
  const memberName = (id: string | null) => (id ? members.find((m) => m.id === id)?.display_name ?? '（不明）' : null)

  const visible = (r: RideRow) =>
    (showCancelled || r.status !== 'cancelled') && (!onlyMine || r.driver_member_id === current?.memberId)

  const countByDay = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of rides) if (r.status !== 'cancelled' && (!onlyMine || r.driver_member_id === current?.memberId)) {
      map.set(r.ride_date, (map.get(r.ride_date) ?? 0) + 1)
    }
    return map
  }, [rides, onlyMine, current?.memberId])

  const dayRides = rides.filter((r) => r.ride_date === date && visible(r))
  const today = todayJst()
  const activeVehicles = vehicles.filter((v) => v.active)

  if (!teamLoading && activeVehicles.length === 0) {
    return (
      <div className="card space-y-3">
        <h1 className="text-lg font-bold text-slate-800">まず、車両を登録してください</h1>
        <p className="text-sm text-slate-600">予定は「どの車で運ぶか」と一緒に登録します。車両が1台もないと、予定を登録できません。</p>
        {current?.role === 'admin'
          ? <Link to="/vehicles" className="btn-primary">車両を登録する</Link>
          : <p className="text-sm text-slate-600">管理者に、車両の登録を頼んでください。</p>}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* 週の切り替え */}
      <section className="card p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <button type="button" onClick={() => setDate(shiftDate(date, -7))} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100" aria-label="前の週">◀ 前の週</button>
          <button type="button" onClick={() => setDate(today)} className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50" disabled={date === today}>今日</button>
          <button type="button" onClick={() => setDate(shiftDate(date, 7))} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100" aria-label="次の週">次の週 ▶</button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {week.map((d) => {
            const selected = d === date
            const n = countByDay.get(d) ?? 0
            const dow = new Date(`${d}T00:00:00`).getDay()
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDate(d)}
                aria-pressed={selected}
                aria-label={`${fmtDay(d)}、予定${n}件`}
                className={`flex flex-col items-center rounded-xl py-2 transition-colors ${
                  selected ? 'bg-brand-700 text-white' : 'hover:bg-slate-100'
                } ${d === today && !selected ? 'ring-1 ring-brand-500' : ''}`}
              >
                <span className={`text-xs ${selected ? 'text-brand-100' : dow === 0 ? 'text-red-500' : dow === 6 ? 'text-blue-500' : 'text-slate-500'}`}>
                  {fmtDay(d, 'E')}
                </span>
                <span className="text-lg font-bold leading-tight">{fmtDay(d, 'd')}</span>
                <span className={`mt-0.5 h-5 min-w-5 rounded-full px-1.5 text-xs font-semibold leading-5 ${
                  n === 0 ? 'opacity-0' : selected ? 'bg-white text-brand-700' : 'bg-brand-100 text-brand-700'
                }`}>
                  {n}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* その日の予定 */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-bold text-slate-800">{fmtDay(date)}の予定</h1>
          <Link to={`/rides/new?date=${date}`} className="btn-primary px-4 py-2.5 text-sm">＋ 予定を追加</Link>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4 accent-brand-700"
              checked={onlyMine}
              onChange={(e) => {
                setOnlyMine(e.target.checked)
                try { localStorage.setItem(ONLY_MINE_KEY, e.target.checked ? '1' : '0') } catch { /* 無視 */ }
              }}
            />
            自分の担当だけ
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} />
            取り消した予定も表示
          </label>
        </div>

        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

        {loading || teamLoading ? (
          <p className="text-sm text-slate-500" role="status">読み込み中…</p>
        ) : dayRides.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-4 py-8 text-center text-sm text-slate-500">
            この日の予定はありません
          </div>
        ) : (
          <ul className="space-y-2">
            {dayRides.map((r) => {
              const driver = memberName(r.driver_member_id)
              return (
                <li key={r.id}>
                  <Link
                    to={`/rides/${r.id}`}
                    className={`block rounded-2xl border bg-white p-4 shadow-sm transition-colors hover:border-brand-200 ${
                      r.status === 'cancelled' ? 'border-slate-200 opacity-60' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold tabular-nums text-brand-700">
                          {hm(r.start_time)}〜{hm(r.end_time)}
                          {r.status === 'done' && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">運行済み</span>}
                          {r.status === 'cancelled' && <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-700">取り消し</span>}
                        </p>
                        <p className="mt-0.5 truncate text-base font-bold text-slate-800">
                          {r.service_type !== 'transport' && <span className="mr-1.5 rounded bg-violet-100 px-1.5 py-0.5 align-middle text-xs font-semibold text-violet-800">{serviceLabel(r.service_type)}</span>}
                          {r.customer_name} 様
                        </p>
                        {(r.pickup || r.destination) && (
                          <p className="mt-0.5 text-sm text-slate-600">
                            {r.pickup || '（お迎え場所未入力）'} → {r.destination || '（行き先未入力）'}
                          </p>
                        )}
                      </div>
                      {r.equipment && (
                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {equipmentLabel(r.equipment, true)}
                        </span>
                      )}
                    </div>
                    {(r.round_trip || r.dest_escort === 'escort' || r.care_level === 'physical' || r.companion_count > 0) && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {r.round_trip && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">往復</span>}
                        {r.dest_escort === 'escort' && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">院内付き添い</span>}
                        {r.care_level === 'physical' && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">身体介護</span>}
                        {r.companion_count > 0 && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">付き添い{r.companion_count}人</span>}
                      </div>
                    )}
                    {r.booker_type !== 'self' && (
                      <p className="mt-1.5 text-sm text-slate-600">
                        依頼: {[r.booker_org, r.booker_name].filter(Boolean).join(' ') || '—'}（{bookerLabel(r.booker_type)}）
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      <span className="text-slate-600">車: {vehicleName(r.vehicle_id)}</span>
                      {driver
                        ? <span className="text-slate-600">担当: {driver}</span>
                        : <span className="font-semibold text-amber-700">担当: 未割り当て</span>}
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

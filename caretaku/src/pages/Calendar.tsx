import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { addDays, format, parseISO } from 'date-fns'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useTeam } from '../lib/useTeam'
import { fromMinutes, toMinutes, todayJst } from '../lib/dates'

type Busy = { date: string; start: number; end: number }

const SLOT_MIN = 30 // 〇×のマス = 30分
const DAY_START = 8 * 60
const DAY_END = 18 * 60 // 最後のマスは 17:30
const WIDE_START = 6 * 60
const WIDE_END = 22 * 60
const LAST_VEHICLE_KEY = 'caretaku-last-vehicle'
const DOW = ['日', '月', '火', '水', '木', '金', '土']

function nowJstMinutes() {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date())
  const h = Number(p.find((x) => x.type === 'hour')?.value ?? 0)
  const m = Number(p.find((x) => x.type === 'minute')?.value ?? 0)
  return (h % 24) * 60 + m
}

// カレンダー（〇×表）: ①車を選ぶ → ②空いている「〇」を押す → 予定の入力へ。
// 〇×は「その車がその30分ふさがっているか」。ケアタクの予定・せとむすびの予約・
// 手で入れたふさがり時間をまとめて見る（中身は出さない）。
export default function Calendar() {
  const { current } = useAuth()
  const businessId = current?.businessId
  const navigate = useNavigate()
  const { vehicles, loading: teamLoading } = useTeam(businessId)
  const [params, setParams] = useSearchParams()
  const today = todayJst()

  const activeVehicles = useMemo(() => vehicles.filter((v) => v.active), [vehicles])
  const vehicleParam = params.get('vehicle')
  const vehicleId = useMemo(() => {
    if (vehicleParam && activeVehicles.some((v) => v.id === vehicleParam)) return vehicleParam
    let last = ''
    try { last = localStorage.getItem(LAST_VEHICLE_KEY) ?? '' } catch { /* 無視 */ }
    return activeVehicles.find((v) => v.id === last)?.id ?? activeVehicles[0]?.id ?? ''
  }, [vehicleParam, activeVehicles])

  // 表示する週（指定した日から7日間。最初は今日から）
  const weekStart = params.get('from') ?? today
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => format(addDays(parseISO(weekStart), i), 'yyyy-MM-dd')), [weekStart])

  const [wide, setWide] = useState(false)
  const [busy, setBusy] = useState<Busy[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const nowRowRef = useRef<HTMLTableRowElement>(null)

  const setQuery = (next: Record<string, string>) => {
    const q = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) q.set(k, v)
    setParams(q, { replace: true })
  }

  const chooseVehicle = (id: string) => {
    try { localStorage.setItem(LAST_VEHICLE_KEY, id) } catch { /* 無視 */ }
    setQuery({ vehicle: id })
  }

  useEffect(() => {
    if (!vehicleId) return // 車が無いときは上で別の表示にしている
    let cancelled = false
    setLoading(true)
    setError('')
    supabase
      .from('occupied_slots')
      .select('date, start_time, end_time')
      .eq('vehicle_id', vehicleId)
      .gte('date', days[0])
      .lte('date', days[6])
      .then(({ data, error: err }) => {
        if (cancelled) return
        if (err) setError('空き状況を読み込めませんでした。画面を再読み込みしてください。')
        setBusy((data ?? []).map((b) => ({ date: b.date, start: toMinutes(b.start_time), end: toMinutes(b.end_time) })))
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [vehicleId, days])

  const start = wide ? WIDE_START : DAY_START
  const end = wide ? WIDE_END : DAY_END
  const rows = useMemo(() => {
    const r: number[] = []
    for (let t = start; t < end; t += SLOT_MIN) r.push(t)
    return r
  }, [start, end])

  const nowMin = nowJstMinutes()
  const isBusy = (d: string, t: number) => busy.some((b) => b.date === d && t < b.end && t + SLOT_MIN > b.start)
  const isPast = (d: string, t: number) => d < today || (d === today && t + SLOT_MIN <= nowMin)

  // 今日が表示されているときは、今の時刻の行まで表をスクロールしておく
  const nowRow = days.includes(today) ? rows.find((t) => t + SLOT_MIN > nowMin) : undefined
  useEffect(() => {
    if (!loading) nowRowRef.current?.scrollIntoView({ block: 'nearest' })
  }, [loading])

  const pick = (d: string, t: number) => {
    navigate(`/rides/new?${new URLSearchParams({ vehicle: vehicleId, date: d, time: fromMinutes(t) }).toString()}`)
  }

  const shiftWeek = (n: number) => setQuery({ from: format(addDays(parseISO(weekStart), n * 7), 'yyyy-MM-dd') })
  const monthLabel = days[0].slice(0, 7) === days[6].slice(0, 7)
    ? format(parseISO(days[0]), 'yyyy年M月')
    : `${format(parseISO(days[0]), 'yyyy年M月')}〜${format(parseISO(days[6]), 'M月')}`

  if (teamLoading) return <p className="text-sm text-slate-500" role="status">読み込み中…</p>
  if (activeVehicles.length === 0) {
    return <div className="card text-sm text-slate-600">使っている車両がありません。{current?.role === 'admin' ? '「車両」から登録してください。' : '管理者に登録を頼んでください。'}</div>
  }

  return (
    <div className="space-y-3">
      <section className="card space-y-2 p-3">
        <p className="text-sm font-bold text-slate-800">① 車を選ぶ</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="車">
          {activeVehicles.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={v.id === vehicleId}
              onClick={() => chooseVehicle(v.id)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold ${v.id === vehicleId ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-200 bg-white text-slate-700'}`}
            >
              {v.name}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <p className="px-1 text-sm font-bold text-slate-800">② 空いている「<span className="text-pink-600">○</span>」を押す</p>
        <div className="flex items-center justify-between gap-2">
          <button type="button" className="btn-secondary px-3 py-2 text-sm" onClick={() => shiftWeek(-1)} disabled={weekStart <= today}>＜ 前の週</button>
          {weekStart !== today && <button type="button" className="text-sm font-semibold text-brand-700 hover:underline" onClick={() => setQuery({ from: today })}>今日へ</button>}
          <button type="button" className="btn-secondary px-3 py-2 text-sm" onClick={() => shiftWeek(1)}>次の週 ＞</button>
        </div>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

        <div className="max-h-[65vh] overflow-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full table-fixed border-collapse text-center text-xs" aria-busy={loading}>
            <colgroup>
              <col className="w-11" />
              {days.map((d) => <col key={d} />)}
            </colgroup>
            <thead className="sticky top-0 z-10">
              <tr>
                <th colSpan={8} className="border border-slate-200 bg-slate-50 py-1 text-xs font-bold text-slate-700">{monthLabel}</th>
              </tr>
              <tr>
                <th className="border border-slate-200 bg-slate-100 py-1.5 text-[10px] font-semibold text-slate-500">時刻</th>
                {days.map((d) => {
                  const dow = parseISO(d).getDay()
                  const isToday = d === today
                  const tone = isToday ? 'bg-brand-700 text-white' : dow === 0 ? 'bg-pink-50 text-pink-600' : dow === 6 ? 'bg-blue-50 text-blue-700' : 'bg-slate-50 text-slate-800'
                  return (
                    <th key={d} className={`border border-slate-200 py-1 ${tone}`}>
                      <div className="text-sm font-bold leading-tight">{Number(d.slice(8))}</div>
                      <div className="text-[10px] font-semibold">({DOW[dow]})</div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t} ref={t === nowRow ? nowRowRef : undefined}>
                  <td className={`border border-slate-200 py-1.5 text-[11px] font-bold tabular-nums ${t === nowRow ? 'bg-amber-100 text-amber-900' : 'bg-slate-50 text-slate-700'}`}>
                    {fromMinutes(t)}
                  </td>
                  {days.map((d) => {
                    if (loading) return <td key={d} className="border border-slate-200 bg-slate-50" />
                    if (isPast(d, t)) return <td key={d} className="border border-slate-200 bg-slate-50 text-slate-300" title="過去">×</td>
                    if (isBusy(d, t)) return <td key={d} className="border border-slate-200 font-bold text-red-500" title="ほかの予定・予約が入っています">×</td>
                    return (
                      <td key={d} className="border border-slate-200 p-0">
                        <button
                          type="button"
                          onClick={() => pick(d, t)}
                          className="block h-full w-full py-1.5 text-sm font-bold text-pink-600 hover:bg-pink-50 focus-visible:bg-pink-50"
                          aria-label={`${Number(d.slice(5, 7))}月${Number(d.slice(8))}日 ${fromMinutes(t)} の予定を入れる`}
                        >
                          ○
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button type="button" onClick={() => setWide((v) => !v)} className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700">
          {wide ? '▲ 8時〜18時だけにする' : '▼ 早朝・夜の枠も見る（6時〜22時）'}
        </button>
        <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span><span className="font-bold text-pink-600">○</span> 空き（押すと予定を入れる）</span>
          <span><span className="font-bold text-red-500">×</span> ほかの予定・予約あり</span>
          <span><span className="font-bold text-slate-300">×</span> 過去</span>
        </p>
        <p className="text-center text-xs text-slate-500">○を押したあと、5分単位で時刻を直せます。</p>
      </section>

      <Link to={`/rides/new?${new URLSearchParams({ date: weekStart, novehicle: '1' }).toString()}`} className="block rounded-xl border border-dashed border-slate-300 py-3 text-center text-sm font-semibold text-slate-600 hover:bg-slate-50">
        車を使わない予定を入れる（お手伝い支援・安否確認など）
      </Link>
    </div>
  )
}

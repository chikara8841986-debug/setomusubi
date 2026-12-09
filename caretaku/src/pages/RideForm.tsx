import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useTeam } from '../lib/useTeam'
import { EQUIPMENT_OPTIONS, equipmentLabel } from '../lib/equipment'
import type { Equipment } from '../lib/equipment'
import { fmtDay, fromMinutes, hm, toMinutes, todayJst } from '../lib/dates'
import { ctErrorMessage, roleLabel } from '../lib/roles'
import { BOOKER_TYPES, CARE_LEVELS, DEST_ESCORTS, SERVICE_TYPES } from '../lib/rideOptions'
import type { BookerType, CareLevel, DestEscort, ServiceType } from '../lib/rideOptions'

type Customer = {
  id: string
  name: string
  kana: string | null
  phone: string | null
  address: string | null
  equipment: Equipment | null
  notes: string | null
}

type Form = {
  service_type: ServiceType
  booker_type: BookerType
  booker_org: string
  booker_name: string
  booker_phone: string
  ride_date: string
  start_time: string
  end_time: string
  vehicle_id: string
  driver_member_id: string
  customer_id: string | null
  customer_name: string
  customer_phone: string
  pickup: string
  destination: string
  equipment: Equipment | ''
  equipment_rental: boolean
  companion_count: number
  pickup_ward: string
  waypoints: string
  round_trip: boolean
  care_level: CareLevel | ''
  dest_escort: DestEscort | ''
  notes: string
}

const DURATIONS = [30, 60, 90, 120, 180, 240] as const
const LAST_VEHICLE_KEY = 'caretaku-last-vehicle'

function durationLabel(min: number) {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h === 0) return `${m}分`
  return m === 0 ? `${h}時間` : `${h}時間${m}分`
}

function normName(s: string) {
  return s.replace(/[\s　]/g, '')
}

// 予定の追加（/rides/new?date=）と変更（/rides/:id）
export default function RideForm() {
  const { id } = useParams()
  const isNew = !id
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { current } = useAuth()
  const businessId = current?.businessId ?? ''
  const myMemberId = current?.memberId ?? ''
  const isDriver = current?.role === 'driver'
  const { vehicles, members, loading: teamLoading } = useTeam(businessId)

  const [form, setForm] = useState<Form>(() => {
    let lastVehicle = ''
    try { lastVehicle = localStorage.getItem(LAST_VEHICLE_KEY) ?? '' } catch { /* 無視 */ }
    const noVehicle = params.get('novehicle') === '1'
    return {
      // 「車を使わない予定」から来たときは、お手伝い支援で始める
      service_type: noVehicle ? 'assist' : 'transport',
      booker_type: 'self',
      booker_org: '',
      booker_name: '',
      booker_phone: '',
      ride_date: params.get('date') ?? todayJst(),
      // カレンダーの空いている所を押して来たときは、その時刻と車を入れておく
      start_time: params.get('time') ?? '09:00',
      end_time: fromMinutes(toMinutes(params.get('time') ?? '09:00') + 60),
      vehicle_id: noVehicle ? '' : params.get('vehicle') ?? lastVehicle,
      // 自分で入れるときは本人が最初から選ばれた状態（入力の手間を増やさない）
      driver_member_id: myMemberId,
      customer_id: null,
      customer_name: '',
      customer_phone: '',
      pickup: '',
      destination: '',
      equipment: '',
      equipment_rental: false,
      companion_count: 0,
      pickup_ward: '',
      waypoints: '',
      round_trip: false,
      care_level: '',
      dest_escort: '',
      notes: '',
    }
  })
  const [status, setStatus] = useState<'scheduled' | 'done' | 'cancelled'>('scheduled')
  const [rideDriverId, setRideDriverId] = useState<string | null>(null)
  const [loadingRide, setLoadingRide] = useState(!isNew)
  const [notFound, setNotFound] = useState(false)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [showSuggest, setShowSuggest] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  // 5分刻みの時刻の基準（カレンダーで押した時刻。変更のときは今の時刻）
  const [baseTime, setBaseTime] = useState(() => params.get('time') ?? '09:00')
  const [freeTime, setFreeTime] = useState(false)
  // 選んだ車・日にちの、ほかの予定・予約でふさがっている時間（自分の予定は除く）
  const [busy, setBusy] = useState<Array<{ start: number; end: number }>>([])

  const activeVehicles = vehicles.filter((v) => v.active || v.id === form.vehicle_id)
  const activeMembers = members.filter((m) => m.active || m.id === form.driver_member_id)

  // 前回使った車が今は無い場合は、最初の車にする（画面を開いたときに1回だけ。
  // あとで「車を使わない」を選んだときに勝手に戻さないため）
  const vehicleDefaulted = useRef(false)
  useEffect(() => {
    if (teamLoading || !isNew || vehicleDefaulted.current) return
    vehicleDefaulted.current = true
    if (params.get('novehicle') === '1') return
    setForm((f) => {
      if (vehicles.some((v) => v.id === f.vehicle_id && v.active)) return f
      const first = vehicles.find((v) => v.active)
      return first ? { ...f, vehicle_id: first.id } : f
    })
  }, [teamLoading, vehicles, isNew, params])

  useEffect(() => {
    // 車を使わないときは busy を使わない（timeBusy・時刻の選択肢は車があるときだけ）
    if (!form.vehicle_id || !form.ride_date) return
    let q = supabase
      .from('occupied_slots')
      .select('start_time, end_time')
      .eq('vehicle_id', form.vehicle_id)
      .eq('date', form.ride_date)
    if (!isNew) q = q.or(`ride_id.is.null,ride_id.neq.${id}`)
    let cancelled = false
    q.then(({ data }) => {
      if (!cancelled) setBusy((data ?? []).map((b) => ({ start: toMinutes(b.start_time), end: toMinutes(b.end_time) })))
    })
    return () => { cancelled = true }
  }, [form.vehicle_id, form.ride_date, isNew, id])

  // 利用者台帳（名前の候補に使う）
  useEffect(() => {
    if (!businessId) return
    supabase
      .from('ct_customers')
      .select('id, name, kana, phone, address, equipment, notes')
      .eq('business_id', businessId)
      .eq('active', true)
      .order('name')
      .then(({ data }) => setCustomers((data ?? []) as Customer[]))
  }, [businessId])

  // 変更のときは予定を読み込む
  useEffect(() => {
    if (isNew || !businessId) return
    supabase
      .from('ct_rides')
      .select('*')
      .eq('id', id)
      .eq('business_id', businessId)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) { setNotFound(true); setLoadingRide(false); return }
        setForm({
          service_type: data.service_type ?? 'transport',
          booker_type: data.booker_type ?? 'self',
          booker_org: data.booker_org ?? '',
          booker_name: data.booker_name ?? '',
          booker_phone: data.booker_phone ?? '',
          ride_date: data.ride_date,
          start_time: hm(data.start_time),
          end_time: hm(data.end_time),
          vehicle_id: data.vehicle_id,
          driver_member_id: data.driver_member_id ?? '',
          customer_id: data.customer_id,
          customer_name: data.customer_name,
          customer_phone: data.customer_phone ?? '',
          pickup: data.pickup ?? '',
          destination: data.destination ?? '',
          equipment: data.equipment ?? '',
          equipment_rental: !!data.equipment_rental,
          companion_count: data.companion_count ?? 0,
          pickup_ward: data.pickup_ward ?? '',
          waypoints: data.waypoints ?? '',
          round_trip: !!data.round_trip,
          care_level: data.care_level ?? '',
          dest_escort: data.dest_escort ?? '',
          notes: data.notes ?? '',
        })
        setBaseTime(hm(data.start_time))
        setStatus(data.status)
        setRideDriverId(data.driver_member_id)
        setLoadingRide(false)
      })
  }, [id, isNew, businessId])

  // ドライバーは、自分が担当の予定だけ変更できる（DBの決まりと同じ）
  const readOnly = !isNew && isDriver && rideDriverId !== myMemberId

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }))

  const suggestions = useMemo(() => {
    const q = normName(form.customer_name)
    if (!q || form.customer_id) return []
    return customers
      .filter((c) => normName(c.name).includes(q) || (c.kana && normName(c.kana).includes(q)) || (c.phone && c.phone.replace(/\D/g, '').includes(q.replace(/\D/g, '') || '#')))
      .slice(0, 5)
  }, [form.customer_name, form.customer_id, customers])

  const pickCustomer = (c: Customer) => {
    setForm((f) => ({
      ...f,
      customer_id: c.id,
      customer_name: c.name,
      customer_phone: c.phone ?? f.customer_phone,
      pickup: f.pickup || c.address || '',
      // 先に選んだ「車椅子の要否」は上書きしない（違うときは画面で知らせる）
      equipment: f.equipment || c.equipment || '',
    }))
    setShowSuggest(false)
  }

  const selectedCustomer = customers.find((c) => c.id === form.customer_id) ?? null
  const isTransport = form.service_type === 'transport'
  const selectedVehicle = vehicles.find((v) => v.id === form.vehicle_id) ?? null
  const capacity = selectedVehicle?.companion_capacity ?? null
  const duration = toMinutes(form.end_time) - toMinutes(form.start_time)
  const overlaps = (s: number, e: number) => busy.some((b) => s < b.end && e > b.start)
  const timeBusy = !!form.vehicle_id && overlaps(toMinutes(form.start_time), toMinutes(form.end_time))
  const timeOptions = useMemo(() => {
    const b = toMinutes(baseTime)
    const out: Array<{ value: string; label: string; disabled: boolean }> = []
    for (let off = -30; off <= 30; off += 5) {
      const m = b + off
      if (m < 0 || m > 23 * 60 + 55) continue
      const busyHere = busy.some((x) => m < x.end && m + 30 > x.start)
      out.push({ value: fromMinutes(m), label: `${fromMinutes(m)}${off === 0 ? (isNew ? '（選んだ時刻）' : '（今の時刻）') : ''}${busyHere ? '（ほかの予定あり）' : ''}`, disabled: busyHere })
    }
    return out
  }, [baseTime, busy, isNew])
  const setStart = (v: string) => {
    const keep = Math.max(duration, 30)
    setForm((f) => ({ ...f, start_time: v, end_time: v ? fromMinutes(toMinutes(v) + keep) : f.end_time }))
  }
  const ledgerEquipMismatch = !!(selectedCustomer?.equipment && form.equipment && selectedCustomer.equipment !== form.equipment)

  const save = async (nextStatus?: 'scheduled' | 'done' | 'cancelled') => {
    setError('')
    // 入力欄の上から順に確かめる
    if (isTransport && !form.vehicle_id) { setError('送迎の予定には、車を選んでください。'); return }
    if (timeBusy && (nextStatus ?? status) !== 'cancelled') { setError('この時間、この車にはほかの予定・予約があります。時刻・かかる時間・車のどれかを変えてください。'); return }
    if (isTransport && !form.equipment && (nextStatus ?? status) !== 'cancelled') {
      setError('車椅子の要否を選んでください。')
      return
    }
    if (!form.customer_name.trim()) { setError('利用者のお名前を入れてください。'); return }
    if (toMinutes(form.end_time) <= toMinutes(form.start_time)) { setError('終わる時刻は、始まる時刻より後にしてください。'); return }

    const finalStatus = nextStatus ?? status

    // 同じドライバーの重なりは注意だけ出す（登録はできる）
    if (form.driver_member_id && finalStatus !== 'cancelled') {
      let q = supabase
        .from('ct_rides')
        .select('start_time, end_time, customer_name')
        .eq('business_id', businessId)
        .eq('driver_member_id', form.driver_member_id)
        .eq('ride_date', form.ride_date)
        .neq('status', 'cancelled')
        .lt('start_time', form.end_time)
        .gt('end_time', form.start_time)
      if (!isNew) q = q.neq('id', id!)
      const { data: overlaps } = await q
      if (overlaps && overlaps.length > 0) {
        const who = members.find((m) => m.id === form.driver_member_id)?.display_name ?? '担当者'
        const list = overlaps.map((o) => `${hm(o.start_time)}〜${hm(o.end_time)} ${o.customer_name}様`).join('\n')
        if (!window.confirm(`${who}さんは、この時間に別の予定があります。\n${list}\n\nこのまま保存しますか？`)) return
      }
    }

    setSaving(true)
    const isSelf = form.booker_type === 'self'
    const row = {
      business_id: businessId,
      service_type: form.service_type,
      booker_type: form.booker_type,
      booker_org: isSelf ? null : form.booker_org.trim() || null,
      booker_name: isSelf ? null : form.booker_name.trim() || null,
      booker_phone: isSelf ? null : form.booker_phone.trim() || null,
      ride_date: form.ride_date,
      start_time: form.start_time,
      end_time: form.end_time,
      vehicle_id: form.vehicle_id || null,
      driver_member_id: form.driver_member_id || null,
      customer_id: form.customer_id,
      customer_name: form.customer_name.trim(),
      customer_phone: form.customer_phone.trim() || null,
      pickup: form.pickup.trim() || null,
      destination: form.destination.trim() || null,
      equipment: form.equipment || null,
      equipment_rental: form.equipment_rental,
      companion_count: form.companion_count,
      pickup_ward: form.pickup_ward.trim() || null,
      waypoints: form.waypoints.trim() || null,
      round_trip: form.round_trip,
      care_level: form.care_level || null,
      dest_escort: form.dest_escort || null,
      notes: form.notes.trim() || null,
      status: finalStatus,
    }
    const { error: err } = isNew
      ? await supabase.from('ct_rides').insert(row)
      : await supabase.from('ct_rides').update(row).eq('id', id!)
    setSaving(false)
    if (err) {
      setError(ctErrorMessage(err, '保存できませんでした。もう一度お試しください。'))
      return
    }
    try { localStorage.setItem(LAST_VEHICLE_KEY, form.vehicle_id) } catch { /* 無視 */ }
    navigate(`/?date=${form.ride_date}`)
  }

  const onSubmit = (e: FormEvent) => { e.preventDefault(); void save() }

  if (loadingRide || teamLoading) return <p className="text-slate-500" role="status">読み込み中…</p>
  if (notFound) {
    return (
      <div className="card space-y-3">
        <p className="font-semibold text-slate-800">この予定は見つかりませんでした。</p>
        <Link to="/" className="btn-secondary">予定表に戻る</Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold text-slate-800">{isNew ? '予定を追加' : readOnly ? '予定の内容' : '予定を変更'}</h1>
        <Link to={`/?date=${form.ride_date}`} className="text-sm text-slate-500 hover:underline">予定表に戻る</Link>
      </div>

      {status === 'cancelled' && <p className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700">この予定は取り消されています。</p>}
      {status === 'done' && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">この予定は運行済みです。</p>}
      {readOnly && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">ほかの人が担当の予定なので、見るだけです。</p>}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <fieldset disabled={readOnly || saving} className="space-y-4">
          {/* 1. 車と日時（カレンダーで選んだ車・時刻が入っている） */}
          <section className="card space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-slate-800">車と日時</h2>
              {form.vehicle_id && (
                <Link to={`/calendar?${new URLSearchParams({ vehicle: form.vehicle_id, from: form.ride_date }).toString()}`} className="text-sm font-semibold text-brand-700 hover:underline">
                  カレンダーで選び直す
                </Link>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ride-vehicle" className="label">車 {isTransport && <span className="text-red-600">*</span>}</label>
                <select id="ride-vehicle" className="input" value={form.vehicle_id} onChange={(e) => set('vehicle_id', e.target.value)}>
                  {!isTransport && <option value="">車を使わない</option>}
                  {activeVehicles.map((v) => <option key={v.id} value={v.id}>{v.name}{!v.active ? '（使っていない車）' : ''}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="ride-date" className="label">日にち</label>
                <input id="ride-date" type="date" className="input" value={form.ride_date} onChange={(e) => set('ride_date', e.target.value)} />
                <p className="mt-1 text-xs text-slate-500">{form.ride_date && fmtDay(form.ride_date)}</p>
              </div>
            </div>
            <div>
              <label htmlFor="ride-start" className="label">お迎えの時刻（5分単位）</label>
              {form.vehicle_id && !freeTime ? (
                <>
                  <select id="ride-start" className="input font-semibold" value={form.start_time} onChange={(e) => setStart(e.target.value)}>
                    {!timeOptions.some((o) => o.value === form.start_time) && <option value={form.start_time}>{form.start_time}</option>}
                    {timeOptions.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
                  </select>
                  <p className="mt-1 text-xs text-slate-500">
                    前後30分まで直せます。ほかの予定と重なる時刻は選べません。
                    <button type="button" className="ml-1 font-semibold text-brand-700 hover:underline" onClick={() => setFreeTime(true)}>時刻を直接入れる</button>
                  </p>
                </>
              ) : (
                <input id="ride-start" type="time" step={300} className="input" value={form.start_time} onChange={(e) => setStart(e.target.value)} />
              )}
            </div>
            <div>
              <p className="label">かかる時間</p>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="かかる時間">
                {DURATIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={duration === m}
                    onClick={() => set('end_time', fromMinutes(toMinutes(form.start_time) + m))}
                    className={`rounded-lg border py-2 text-sm font-medium ${duration === m ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-200 bg-white text-slate-700'}`}
                  >
                    {durationLabel(m)}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <label htmlFor="ride-end" className="shrink-0 text-sm text-slate-600">終わり（目安）</label>
                <input id="ride-end" type="time" step={300} className="input max-w-[10rem]" value={form.end_time} onChange={(e) => set('end_time', e.target.value)} />
              </div>
            </div>
            {timeBusy && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                この時間、この車にはほかの予定・予約があります。このままでは保存できません。時刻・かかる時間・車のどれかを変えてください。
              </p>
            )}
          </section>

          {/* 2. 車椅子の要否（名前より先に確認する） */}
          <section className="card space-y-3">
            <h2 className="font-bold text-slate-800">車椅子の要否 {isTransport && <span className="text-red-600">*</span>}</h2>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="車椅子の要否">
              {EQUIPMENT_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={form.equipment === o.value}
                  onClick={() => set('equipment', form.equipment === o.value ? '' : o.value)}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold ${form.equipment === o.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-200 bg-white text-slate-700'}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={form.equipment_rental} onChange={(e) => set('equipment_rental', e.target.checked)} />
              車椅子などを貸し出す
            </label>
          </section>

          {/* 3. 利用者 */}
          <section className="card space-y-4">
            <h2 className="font-bold text-slate-800">利用者</h2>
            <div className="relative">
              <label htmlFor="ride-customer" className="label">お名前 <span className="text-red-600">*</span></label>
              <input
                id="ride-customer"
                className="input"
                autoComplete="off"
                value={form.customer_name}
                onChange={(e) => { setForm((f) => ({ ...f, customer_name: e.target.value, customer_id: null })); setShowSuggest(true) }}
                onFocus={() => setShowSuggest(true)}
                onBlur={() => setTimeout(() => setShowSuggest(false), 150)}
                placeholder="名前を入れると台帳から候補が出ます"
                maxLength={60}
              />
              {showSuggest && suggestions.length > 0 && (
                <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg" role="listbox">
                  {suggestions.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pickCustomer(c)}
                        className="block w-full px-4 py-2.5 text-left hover:bg-brand-50"
                      >
                        <span className="font-semibold text-slate-800">{c.name}</span>
                        <span className="ml-2 text-xs text-slate-500">{[c.phone, c.address, c.equipment && equipmentLabel(c.equipment)].filter(Boolean).join('・')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-1 text-xs text-slate-500">
                {selectedCustomer ? '台帳の利用者です。' : '台帳にない名前は、保存すると自動で台帳に追加されます。'}
              </p>
              {ledgerEquipMismatch && (
                <p className="mt-2 rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900" role="alert">
                  台帳では「{equipmentLabel(selectedCustomer!.equipment!)}」です（要確認）
                </p>
              )}
              {selectedCustomer?.notes && (
                <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  <span className="font-semibold">台帳の注意点:</span> {selectedCustomer.notes}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="ride-phone" className="label">電話番号</label>
              <input id="ride-phone" type="tel" className="input" value={form.customer_phone} onChange={(e) => set('customer_phone', e.target.value)} maxLength={30} />
            </div>
          </section>

          {/* 4. 予約者 */}
          <section className="card space-y-3">
            <h2 className="font-bold text-slate-800">予約者（誰からの依頼か）</h2>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="予約者">
              {BOOKER_TYPES.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={form.booker_type === o.value}
                  onClick={() => set('booker_type', o.value)}
                  className={`rounded-full border px-3.5 py-2 text-sm font-medium ${form.booker_type === o.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-200 bg-white text-slate-700'}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            {form.booker_type !== 'self' && (
              <div className="grid gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="ride-booker-org" className="label">所属（病院・施設・事業所名）</label>
                  <input id="ride-booker-org" className="input" value={form.booker_org} onChange={(e) => set('booker_org', e.target.value)} maxLength={100} />
                </div>
                <div>
                  <label htmlFor="ride-booker-name" className="label">担当者のお名前</label>
                  <input id="ride-booker-name" className="input" value={form.booker_name} onChange={(e) => set('booker_name', e.target.value)} maxLength={60} placeholder={form.booker_type === 'family' ? '例: 山田 次郎（息子）' : '例: 鈴木 一郎'} />
                </div>
                <div>
                  <label htmlFor="ride-booker-phone" className="label">担当者の連絡先</label>
                  <input id="ride-booker-phone" type="tel" className="input" value={form.booker_phone} onChange={(e) => set('booker_phone', e.target.value)} maxLength={30} />
                </div>
              </div>
            )}
          </section>

          {/* 5. 迎え先・送り先 */}
          <section className="card space-y-4">
            <h2 className="font-bold text-slate-800">迎え先・送り先</h2>
            <div>
              <label htmlFor="ride-pickup" className="label">迎え先</label>
              <input id="ride-pickup" className="input" value={form.pickup} onChange={(e) => set('pickup', e.target.value)} maxLength={300} placeholder="ご自宅の住所、病院名など" />
            </div>
            <div>
              <label htmlFor="ride-ward" className="label">迎え先の病棟・部屋</label>
              <input id="ride-ward" className="input" value={form.pickup_ward} onChange={(e) => set('pickup_ward', e.target.value)} maxLength={100} placeholder="例: 3階東病棟 305号室" />
            </div>
            <div>
              <label htmlFor="ride-dest" className="label">送り先</label>
              <input id="ride-dest" className="input" value={form.destination} onChange={(e) => set('destination', e.target.value)} maxLength={300} placeholder="病院名、ご自宅など" />
            </div>
            <div>
              <label htmlFor="ride-waypoints" className="label">経由地</label>
              <input id="ride-waypoints" className="input" value={form.waypoints} onChange={(e) => set('waypoints', e.target.value)} maxLength={300} placeholder="例: 〇〇薬局" />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={form.round_trip} onChange={(e) => set('round_trip', e.target.checked)} />
              往復（帰りも乗る）
            </label>
          </section>

          {/* 6. 備考 */}
          <section className="card space-y-2">
            <label htmlFor="ride-notes" className="block font-bold text-slate-800">備考</label>
            <textarea id="ride-notes" rows={3} className="input" value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={2000} placeholder="気をつけること、伝えておきたいことなど" />
          </section>

          {/* 7. そのほか（必要なときだけ変える） */}
          <section className="card space-y-4">
            <div>
              <h2 className="font-bold text-slate-800">そのほか</h2>
              <p className="text-xs text-slate-500">必要なときだけ変えてください。</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ride-driver" className="label">担当（ドライバー）</label>
                <select id="ride-driver" className="input" value={form.driver_member_id} onChange={(e) => set('driver_member_id', e.target.value)} disabled={isDriver}>
                  {!isDriver && <option value="">未割り当て</option>}
                  {activeMembers.map((m) => <option key={m.id} value={m.id}>{m.display_name}（{roleLabel(m.role)}）</option>)}
                </select>
                {isDriver && <p className="mt-1 text-xs text-slate-500">ドライバーは、自分が担当の予定を登録できます。</p>}
              </div>
              <div>
                <label htmlFor="ride-service" className="label">サービス</label>
                <select
                  id="ride-service"
                  className="input"
                  value={form.service_type}
                  onChange={(e) => set('service_type', e.target.value as ServiceType)}
                >
                  {SERVICE_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                {!isTransport && <p className="mt-1 text-xs text-slate-500">送迎以外は、上の「車」で「車を使わない」を選べます。</p>}
              </div>
            </div>
            <fieldset>
              <legend className="label">介助の程度</legend>
              <div className="grid grid-cols-2 gap-2">
                {CARE_LEVELS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={form.care_level === o.value}
                    onClick={() => set('care_level', form.care_level === o.value ? '' : o.value)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium ${form.care_level === o.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-200 bg-white text-slate-700'}`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="label">目的地での付き添い</legend>
              <div className="grid grid-cols-2 gap-2">
                {DEST_ESCORTS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={form.dest_escort === o.value}
                    onClick={() => set('dest_escort', form.dest_escort === o.value ? '' : o.value)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium ${form.dest_escort === o.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-200 bg-white text-slate-700'}`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <p className="label">一緒に乗る付き添いの人数</p>
              <div className="flex gap-1.5" role="group" aria-label="一緒に乗る付き添いの人数">
                {[0, 1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={form.companion_count === n}
                    onClick={() => set('companion_count', n)}
                    className={`flex-1 rounded-lg border py-2 text-sm font-medium ${form.companion_count === n ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-200 bg-white text-slate-700'}`}
                  >
                    {n === 0 ? 'なし' : `${n}人`}
                  </button>
                ))}
              </div>
              {capacity != null && form.companion_count > capacity && (
                <p className="mt-1 text-sm text-amber-800">選んだ車は、付き添いが{capacity}人までです。</p>
              )}
            </div>
          </section>
        </fieldset>

        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

        {!readOnly && (
          <div className="space-y-2">
            <button type="submit" className="btn-primary w-full" disabled={saving}>
              {saving ? '保存中…' : isNew ? 'この内容で予定を追加' : '変更を保存'}
            </button>
            {!isNew && status === 'scheduled' && (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn-secondary" disabled={saving} onClick={() => save('done')}>運行済みにする</button>
                <button
                  type="button"
                  className="btn-danger justify-center py-3"
                  disabled={saving}
                  onClick={() => { if (window.confirm('この予定を取り消しますか？ 取り消すと、この時間の車は空きに戻ります。')) void save('cancelled') }}
                >
                  予定を取り消す
                </button>
              </div>
            )}
            {!isNew && status !== 'scheduled' && (
              <button type="button" className="btn-secondary w-full" disabled={saving} onClick={() => save('scheduled')}>
                {status === 'cancelled' ? '取り消しを元に戻す' : '運行済みを元に戻す'}
              </button>
            )}
          </div>
        )}
        {readOnly && form.equipment && <p className="text-sm text-slate-600">乗り方: {equipmentLabel(form.equipment)}</p>}
      </form>
    </div>
  )
}

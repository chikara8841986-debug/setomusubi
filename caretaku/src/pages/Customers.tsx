import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { EQUIPMENT_OPTIONS, equipmentLabel } from '../lib/equipment'
import type { Equipment } from '../lib/equipment'
import { ctErrorMessage } from '../lib/roles'

type Customer = {
  id: string
  name: string
  kana: string | null
  phone: string | null
  address: string | null
  equipment: Equipment | null
  notes: string | null
  active: boolean
}

type Draft = Omit<Customer, 'id' | 'equipment'> & { equipment: Equipment | '' }

const EMPTY: Draft = { name: '', kana: '', phone: '', address: '', equipment: '', notes: '', active: true }

function norm(s: string | null | undefined) {
  return (s ?? '').replace(/[\s　]/g, '').toLowerCase()
}

// 利用者台帳。予定を登録すると自動で追加される。管理者・事務員は追加・修正できる（ドライバーは見るだけ）。
export default function Customers() {
  const { current } = useAuth()
  const businessId = current?.businessId ?? ''
  const canEdit = current?.role === 'admin' || current?.role === 'clerk'

  const [rows, setRows] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [editingId, setEditingId] = useState<string | 'new' | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!businessId) return
    const { data, error: err } = await supabase
      .from('ct_customers')
      .select('id, name, kana, phone, address, equipment, notes, active')
      .eq('business_id', businessId)
      .order('kana', { nullsFirst: false })
      .order('name')
    if (err) setLoadError('台帳を読み込めませんでした。画面を再読み込みしてください。')
    setRows((data ?? []) as Customer[])
    setLoading(false)
  }, [businessId])

  useEffect(() => { void load() }, [load])

  const filtered = useMemo(() => {
    const q = norm(query)
    const digits = query.replace(/\D/g, '')
    return rows.filter((r) =>
      (showInactive || r.active) &&
      (!q || norm(r.name).includes(q) || norm(r.kana).includes(q) || norm(r.address).includes(q) || (digits.length >= 3 && (r.phone ?? '').replace(/\D/g, '').includes(digits))),
    )
  }, [rows, query, showInactive])

  const startEdit = (c: Customer | null) => {
    setError('')
    if (c) {
      setEditingId(c.id)
      setDraft({ name: c.name, kana: c.kana ?? '', phone: c.phone ?? '', address: c.address ?? '', equipment: c.equipment ?? '', notes: c.notes ?? '', active: c.active })
    } else {
      setEditingId('new')
      setDraft(EMPTY)
    }
  }

  const save = async () => {
    if (!draft.name?.trim()) { setError('お名前を入れてください。'); return }
    setSaving(true)
    setError('')
    const row = {
      name: draft.name.trim(),
      kana: draft.kana?.trim() || null,
      phone: draft.phone?.trim() || null,
      address: draft.address?.trim() || null,
      equipment: draft.equipment || null,
      notes: draft.notes?.trim() || null,
      active: draft.active,
    }
    const { error: err } = editingId === 'new'
      ? await supabase.from('ct_customers').insert({ ...row, business_id: businessId })
      : await supabase.from('ct_customers').update(row).eq('id', editingId!)
    setSaving(false)
    if (err) { setError(ctErrorMessage(err, '保存できませんでした。もう一度お試しください。')); return }
    setEditingId(null)
    void load()
  }

  const editor = (
    <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/50 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="cu-name" className="label">お名前 <span className="text-red-600">*</span></label>
          <input id="cu-name" className="input" value={draft.name ?? ''} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={60} />
        </div>
        <div>
          <label htmlFor="cu-kana" className="label">ふりがな</label>
          <input id="cu-kana" className="input" value={draft.kana ?? ''} onChange={(e) => setDraft({ ...draft, kana: e.target.value })} maxLength={60} />
        </div>
        <div>
          <label htmlFor="cu-phone" className="label">電話番号</label>
          <input id="cu-phone" type="tel" className="input" value={draft.phone ?? ''} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} maxLength={30} />
        </div>
        <div>
          <label htmlFor="cu-eq" className="label">いつもの乗り方</label>
          <select id="cu-eq" className="input" value={draft.equipment} onChange={(e) => setDraft({ ...draft, equipment: e.target.value as Equipment | '' })}>
            <option value="">未設定</option>
            {EQUIPMENT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="cu-address" className="label">住所（いつものお迎え場所）</label>
        <input id="cu-address" className="input" value={draft.address ?? ''} onChange={(e) => setDraft({ ...draft, address: e.target.value })} maxLength={300} />
      </div>
      <div>
        <label htmlFor="cu-notes" className="label">介助の注意点</label>
        <textarea id="cu-notes" rows={3} className="input" value={draft.notes ?? ''} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} maxLength={2000} placeholder="玄関に段差あり、右側から介助 など" />
      </div>
      {editingId !== 'new' && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
          台帳に表示する（外すと、名前の候補に出なくなります）
        </label>
      )}
      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn-primary px-4 py-2 text-sm" onClick={save} disabled={saving}>{saving ? '保存中…' : '保存'}</button>
        <button type="button" className="btn-secondary px-4 py-2 text-sm" onClick={() => setEditingId(null)}>やめる</button>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-bold text-slate-800">利用者台帳</h1>
        {canEdit && editingId !== 'new' && <button type="button" className="btn-primary px-4 py-2.5 text-sm" onClick={() => startEdit(null)}>＋ 利用者を追加</button>}
      </div>
      <p className="text-sm text-slate-600">予定を登録すると、新しい利用者は自動でここに追加されます。</p>

      {editingId === 'new' && editor}

      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="cu-search" className="sr-only">台帳を探す</label>
        <input id="cu-search" className="input max-w-sm" placeholder="名前・ふりがな・電話・住所で探す" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          表示しない利用者も出す
        </label>
      </div>

      {loadError && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{loadError}</p>}

      {loading ? (
        <p className="text-sm text-slate-500" role="status">読み込み中…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-4 py-8 text-center text-sm text-slate-500">
          {rows.length === 0 ? 'まだ利用者はいません。予定を登録すると、ここに追加されます。' : '当てはまる利用者はいません。'}
        </div>
      ) : (
        <ul className="space-y-2">
          {filtered.map((c) => (
            <li key={c.id} className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${c.active ? '' : 'opacity-60'}`}>
              {editingId === c.id ? editor : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-slate-800">
                      {c.name} 様
                      {c.kana && <span className="ml-2 text-xs font-normal text-slate-500">{c.kana}</span>}
                    </p>
                    {(c.phone || c.equipment) && (
                      <p className="text-sm text-slate-600">{[c.phone, equipmentLabel(c.equipment)].filter(Boolean).join('・')}</p>
                    )}
                    {c.address && <p className="text-sm text-slate-600">{c.address}</p>}
                    {c.notes && <p className="text-sm text-amber-800">注意点: {c.notes}</p>}
                  </div>
                  {canEdit && <button type="button" className="btn-secondary shrink-0 px-4 py-2 text-sm" onClick={() => startEdit(c)}>変更</button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useTeam } from '../lib/useTeam'
import type { VehicleRow } from '../lib/useTeam'
import { ctErrorMessage } from '../lib/roles'

type Draft = Omit<VehicleRow, 'id'>

const CAPABILITIES: ReadonlyArray<{ key: 'has_wheelchair' | 'has_reclining_wheelchair' | 'has_stretcher'; label: string }> = [
  { key: 'has_wheelchair', label: '車椅子' },
  { key: 'has_reclining_wheelchair', label: 'リクライニング車椅子' },
  { key: 'has_stretcher', label: 'ストレッチャー' },
]

const EMPTY: Draft = {
  name: '',
  active: true,
  has_wheelchair: false,
  has_reclining_wheelchair: false,
  has_stretcher: false,
  companion_capacity: null,
}

// 車両の管理（管理者だけ）。予定は車ごとに登録するので、まずここで車を登録する。
export default function Vehicles() {
  const { current } = useAuth()
  const businessId = current?.businessId ?? ''
  const { vehicles, loading, error: loadError, reload } = useTeam(businessId)

  const [editingId, setEditingId] = useState<string | 'new' | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const start = (v: VehicleRow | null) => {
    setError('')
    setEditingId(v ? v.id : 'new')
    setDraft(v ? { ...v } : EMPTY)
  }

  const save = async () => {
    if (!draft.name.trim()) { setError('車の名前を入れてください。'); return }
    setSaving(true)
    setError('')
    const row = {
      name: draft.name.trim(),
      active: draft.active,
      has_wheelchair: draft.has_wheelchair,
      has_reclining_wheelchair: draft.has_reclining_wheelchair,
      has_stretcher: draft.has_stretcher,
      companion_capacity: draft.companion_capacity,
    }
    const { error: err } = editingId === 'new'
      ? await supabase.from('vehicles').insert({ ...row, business_id: businessId, sort_order: vehicles.length })
      : await supabase.from('vehicles').update(row).eq('id', editingId!)
    setSaving(false)
    if (err) { setError(ctErrorMessage(err, '保存できませんでした。もう一度お試しください。')); return }
    setEditingId(null)
    void reload()
  }

  const editor = (
    <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/50 p-4">
      <div>
        <label htmlFor="ve-name" className="label">車の名前</label>
        <input id="ve-name" className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={100} placeholder="例: 1号車（ハイエース）" />
      </div>
      <fieldset>
        <legend className="label">乗せられる方（歩ける方は、どの車にも乗れます）</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {CAPABILITIES.map((c) => (
            <label key={c.key} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${draft[c.key] ? 'border-brand-500 bg-white' : 'border-slate-200 bg-white'}`}>
              <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={draft[c.key]} onChange={(e) => setDraft({ ...draft, [c.key]: e.target.checked })} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="ve-cap" className="label">付き添いが乗れる人数（運転手とご本人を除く）</label>
        <select
          id="ve-cap"
          className="input sm:w-48"
          value={draft.companion_capacity ?? ''}
          onChange={(e) => setDraft({ ...draft, companion_capacity: e.target.value === '' ? null : Number(e.target.value) })}
        >
          <option value="">未設定</option>
          {[0, 1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n === 0 ? '乗れない（0人）' : `${n}人まで`}</option>)}
        </select>
      </div>
      {editingId !== 'new' && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
          使っている（外すと、予定の車の候補に出なくなります）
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
        <h1 className="text-lg font-bold text-slate-800">車両</h1>
        {editingId !== 'new' && <button type="button" className="btn-primary px-4 py-2.5 text-sm" onClick={() => start(null)}>＋ 車両を追加</button>}
      </div>

      {editingId === 'new' && editor}
      {loadError && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{loadError}</p>}

      {loading ? (
        <p className="text-sm text-slate-500" role="status">読み込み中…</p>
      ) : vehicles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-4 py-8 text-center text-sm text-slate-500">
          まだ車両はありません。「車両を追加」から登録してください。
        </div>
      ) : (
        <ul className="space-y-2">
          {vehicles.map((v) => (
            <li key={v.id} className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${v.active ? '' : 'opacity-60'}`}>
              {editingId === v.id ? editor : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800">{v.name}{!v.active && <span className="ml-2 text-xs font-normal text-slate-500">使っていない</span>}</p>
                    <p className="text-sm text-slate-600">
                      {CAPABILITIES.filter((c) => v[c.key]).map((c) => c.label).join('・') || '歩ける方のみ'}
                    </p>
                    <p className="text-sm text-slate-600">
                      付き添い: {v.companion_capacity == null ? '未設定' : v.companion_capacity === 0 ? '乗れない' : `${v.companion_capacity}人まで`}
                    </p>
                  </div>
                  <button type="button" className="btn-secondary shrink-0 px-4 py-2 text-sm" onClick={() => start(v)}>変更</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { format } from 'date-fns'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { ROLE_OPTIONS, ctErrorMessage, roleLabel } from '../lib/roles'
import type { MemberRole } from '../lib/roles'
import QrCode from '../components/QrCode'

type MemberRow = {
  id: string
  user_id: string
  role: MemberRole
  display_name: string
  active: boolean
}

type InviteRow = {
  id: string
  role: MemberRole
  display_name: string
  token: string
  expires_at: string
}

function inviteUrl(token: string) {
  return `${window.location.origin}/join/${token}`
}

function inviteMessage(businessName: string, name: string, token: string) {
  return `${name}さん\n${businessName}の業務アプリ「ケアタク」への招待です。\n下のリンクを開いて登録してください（7日以内・1回だけ使えます）。\n${inviteUrl(token)}`
}

// 従業員の画面（管理者だけ）: 招待リンクを作る・従業員の役割や名前を変える・無効にする
export default function Members() {
  const { current, user } = useAuth()
  const businessId = current?.businessId ?? ''
  const businessName = current?.businessName ?? ''

  const [members, setMembers] = useState<MemberRow[]>([])
  const [invites, setInvites] = useState<InviteRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [newName, setNewName] = useState('')
  const [newRole, setNewRole] = useState<MemberRole>('driver')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [justCreated, setJustCreated] = useState<InviteRow | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  // QRコードを開いている招待（トークン）。作った直後の招待は最初から開いておく
  const [qrOpen, setQrOpen] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editRole, setEditRole] = useState<MemberRole>('driver')
  const [editActive, setEditActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState('')

  const load = useCallback(async () => {
    if (!businessId) return
    setLoadError('')
    const [m, i] = await Promise.all([
      supabase
        .from('ct_members')
        .select('id, user_id, role, display_name, active')
        .eq('business_id', businessId)
        .order('created_at'),
      supabase
        .from('ct_invites')
        .select('id, role, display_name, token, expires_at')
        .eq('business_id', businessId)
        .is('accepted_at', null)
        .is('revoked_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false }),
    ])
    if (m.error || i.error) {
      setLoadError('従業員の一覧を読み込めませんでした。画面を再読み込みしてください。')
    } else {
      setMembers((m.data ?? []) as MemberRow[])
      setInvites((i.data ?? []) as InviteRow[])
    }
    setLoading(false)
  }, [businessId])

  useEffect(() => { void load() }, [load])

  const copy = async (token: string) => {
    try {
      await navigator.clipboard.writeText(inviteMessage(businessName, invites.find((x) => x.token === token)?.display_name ?? justCreated?.display_name ?? '', token))
      setCopied(token)
      setTimeout(() => setCopied((c) => (c === token ? null : c)), 2000)
    } catch {
      setCopied(null)
      window.prompt('この文をコピーして送ってください', inviteUrl(token))
    }
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setCreateError('')
    setCreating(true)
    const { data, error } = await supabase.rpc('ct_create_invite', {
      p_business_id: businessId,
      p_role: newRole,
      p_display_name: newName.trim(),
    })
    setCreating(false)
    if (error || !data) {
      setCreateError(ctErrorMessage(error, '招待リンクを作れませんでした。もう一度お試しください。'))
      return
    }
    setQrOpen(data as string)
    setJustCreated({
      id: 'new',
      role: newRole,
      display_name: newName.trim(),
      token: data as string,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    })
    setNewName('')
    setNewRole('driver')
    void load()
  }

  const revoke = async (id: string) => {
    if (!window.confirm('この招待リンクを取り消しますか？ 取り消すと、このリンクからは登録できなくなります。')) return
    const { error } = await supabase.rpc('ct_revoke_invite', { p_invite_id: id })
    if (error) {
      window.alert(ctErrorMessage(error, '取り消せませんでした。もう一度お試しください。'))
      return
    }
    if (justCreated && invites.find((x) => x.id === id)?.token === justCreated.token) setJustCreated(null)
    void load()
  }

  const startEdit = (m: MemberRow) => {
    setEditingId(m.id)
    setEditName(m.display_name)
    setEditRole(m.role)
    setEditActive(m.active)
    setEditError('')
  }

  const saveEdit = async () => {
    if (!editingId) return
    setSaving(true)
    setEditError('')
    const { error } = await supabase.rpc('ct_update_member', {
      p_member_id: editingId,
      p_role: editRole,
      p_display_name: editName.trim(),
      p_active: editActive,
    })
    setSaving(false)
    if (error) {
      setEditError(ctErrorMessage(error, '保存できませんでした。もう一度お試しください。'))
      return
    }
    setEditingId(null)
    void load()
  }

  const InviteQr = ({ inv }: { inv: InviteRow }) =>
    qrOpen === inv.token ? (
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <QrCode
          text={inviteUrl(inv.token)}
          label={`${inv.display_name}さんへの招待リンクのQRコード`}
          downloadName={`ケアタク招待_${inv.display_name}.gif`}
        />
        <p className="mt-2 text-center text-sm text-slate-600">
          {inv.display_name}さんのスマホのカメラで読み取ってもらうと、登録の画面が開きます。
        </p>
      </div>
    ) : null

  const InviteActions = ({ inv }: { inv: InviteRow }) => (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="btn-secondary px-4 py-2 text-sm"
        aria-expanded={qrOpen === inv.token}
        onClick={() => setQrOpen((cur) => (cur === inv.token ? null : inv.token))}
      >
        {qrOpen === inv.token ? 'QRコードを閉じる' : 'QRコードを表示'}
      </button>
      <button type="button" className="btn-secondary px-4 py-2 text-sm" onClick={() => copy(inv.token)}>
        {copied === inv.token ? 'コピーしました' : '案内文をコピー'}
      </button>
      <a
        className="btn-secondary px-4 py-2 text-sm"
        href={`https://line.me/R/share?text=${encodeURIComponent(inviteMessage(businessName, inv.display_name, inv.token))}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        LINEで送る
      </a>
    </div>
  )

  return (
    <div className="space-y-6">
      <section className="card space-y-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">従業員を招待する</h1>
          <p className="mt-1 text-sm text-slate-600">
            名前と役割を決めて招待リンクを作り、本人にLINEなどで送ってください。リンクは<strong>7日間・1回だけ</strong>使えます。
          </p>
        </div>
        <form onSubmit={handleCreate} className="space-y-4" noValidate>
          <div>
            <label htmlFor="invite-name" className="label">名前（アプリの中での表示名）</label>
            <input
              id="invite-name"
              className="input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={50}
              placeholder="例: 山田 太郎"
            />
          </div>
          <fieldset>
            <legend className="label">役割</legend>
            <div className="grid gap-2">
              {ROLE_OPTIONS.map((r) => (
                <label
                  key={r.value}
                  className={`flex cursor-pointer gap-3 rounded-xl border px-4 py-3 ${
                    newRole === r.value ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="invite-role"
                    value={r.value}
                    checked={newRole === r.value}
                    onChange={() => setNewRole(r.value)}
                    className="mt-1 h-4 w-4 accent-brand-700"
                  />
                  <span>
                    <span className="block font-semibold text-slate-800">{r.label}</span>
                    <span className="block text-sm text-slate-600">{r.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {createError && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{createError}</p>}
          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={creating || !newName.trim()}>
            {creating ? '作成中…' : '招待リンクを作る'}
          </button>
        </form>

        {justCreated && (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4" role="status">
            <p className="font-semibold text-emerald-900">
              {justCreated.display_name} さん（{roleLabel(justCreated.role)}）への招待リンクを作りました
            </p>
            <InviteQr inv={justCreated} />
            <p className="break-all rounded-lg bg-white px-3 py-2 font-mono text-xs text-slate-700">{inviteUrl(justCreated.token)}</p>
            <InviteActions inv={justCreated} />
          </div>
        )}
      </section>

      {invites.length > 0 && (
        <section className="card space-y-3">
          <h2 className="font-bold text-slate-800">まだ使われていない招待</h2>
          <ul className="divide-y divide-slate-100">
            {invites.map((inv) => (
              <li key={inv.id} className="space-y-2 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-slate-800">
                    {inv.display_name} <span className="text-sm font-normal text-slate-500">（{roleLabel(inv.role)}）</span>
                  </p>
                  <p className="text-xs text-slate-500">期限: {format(new Date(inv.expires_at), 'M/d HH:mm')}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <InviteActions inv={inv} />
                  <button type="button" className="btn-danger" onClick={() => revoke(inv.id)}>取り消す</button>
                </div>
                {/* 作った直後の招待は上の枠にQRを出しているので、一覧では重ねて出さない */}
                {inv.token !== justCreated?.token && <InviteQr inv={inv} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card space-y-3">
        <h2 className="font-bold text-slate-800">従業員の一覧</h2>
        {loading ? (
          <p className="text-sm text-slate-500" role="status">読み込み中…</p>
        ) : loadError ? (
          <p className="text-sm text-red-700" role="alert">{loadError}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {members.map((m) => (
              <li key={m.id} className="py-3">
                {editingId === m.id ? (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor={`name-${m.id}`} className="label">名前</label>
                      <input id={`name-${m.id}`} className="input" value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={50} />
                    </div>
                    <div>
                      <label htmlFor={`role-${m.id}`} className="label">役割</label>
                      <select id={`role-${m.id}`} className="input" value={editRole} onChange={(e) => setEditRole(e.target.value as MemberRole)}>
                        {ROLE_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input type="checkbox" checked={editActive} onChange={(e) => setEditActive(e.target.checked)} className="h-4 w-4 accent-brand-700" />
                      使える状態にする（外すと、この人はログインしても事業所の情報を見られなくなります）
                    </label>
                    {editError && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{editError}</p>}
                    <div className="flex gap-2">
                      <button type="button" className="btn-primary px-4 py-2 text-sm" onClick={saveEdit} disabled={saving || !editName.trim()}>
                        {saving ? '保存中…' : '保存'}
                      </button>
                      <button type="button" className="btn-secondary px-4 py-2 text-sm" onClick={() => setEditingId(null)}>やめる</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className={`font-semibold ${m.active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>
                        {m.display_name}
                        {m.user_id === user?.id && <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">あなた</span>}
                      </p>
                      <p className="text-sm text-slate-500">
                        {roleLabel(m.role)}{!m.active && '・使えない状態'}
                      </p>
                    </div>
                    <button type="button" className="btn-secondary shrink-0 px-4 py-2 text-sm" onClick={() => startEdit(m)}>変更</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

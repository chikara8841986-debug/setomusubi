import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { ctErrorMessage, roleLabel } from '../lib/roles'
import AuthShell from '../components/AuthShell'

type Invite = {
  business_name: string
  role: string
  display_name: string
  status: 'valid' | 'used' | 'expired' | 'revoked'
}

const STATUS_MESSAGE: Record<Exclude<Invite['status'], 'valid'>, string> = {
  used: 'この招待リンクはすでに使われています。登録済みの方は、ログインしてください。',
  expired: 'この招待リンクは期限（7日）が切れています。管理者に新しいリンクをもらってください。',
  revoked: 'この招待リンクは取り消されています。管理者に新しいリンクをもらってください。',
}

// 招待リンク（/join/:token）から従業員として参加する画面。
// ログイン済み → 「参加する」を押すだけ。未ログイン → 新しく登録するか、ログインしてから参加。
export default function Join() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const { user, loading: authLoading, refreshMemberships } = useAuth()

  const [invite, setInvite] = useState<Invite | null>(null)
  const [inviteLoading, setInviteLoading] = useState(true)
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')

  useEffect(() => {
    let cancelled = false
    supabase.rpc('ct_get_invite', { p_token: token }).then(({ data, error: err }) => {
      if (cancelled) return
      if (err) console.error('[ct_get_invite]', err)
      setInvite((data as Invite[] | null)?.[0] ?? null)
      setInviteLoading(false)
    })
    return () => { cancelled = true }
  }, [token])

  const accept = async () => {
    setBusy(true)
    setError('')
    const { error: err } = await supabase.rpc('ct_accept_invite', { p_token: token })
    if (err) {
      setBusy(false)
      setError(ctErrorMessage(err, '参加できませんでした。少し時間をおいて、もう一度お試しください。'))
      return
    }
    await refreshMemberships()
    navigate('/', { replace: true })
  }

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) { setError('パスワードは8文字以上にしてください。'); return }
    if (password !== password2) { setError('確認用のパスワードが一致しません。'); return }
    setBusy(true)
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { role: 'staff', full_name: invite?.display_name ?? '' },
        emailRedirectTo: `${window.location.origin}/join/${token}`,
      },
    })
    setBusy(false)
    if (err) {
      setError(err.message.includes('already registered')
        ? 'このメールアドレスは登録済みです。「登録済みの方」からログインしてください。'
        : '登録できませんでした。入力内容を確かめて、もう一度お試しください。')
      return
    }
    // 登録済みのメールアドレスだと、Supabaseはエラーを出さずに空の結果を返す
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      setError('このメールアドレスは登録済みです。「登録済みの方」からログインしてください。')
      return
    }
    if (data.session) {
      await accept()
      return
    }
    setSentTo(email.trim())
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (err) {
      setBusy(false)
      setError(err.message.includes('Email not confirmed')
        ? 'メールアドレスの確認が終わっていません。届いた確認メールのリンクを押してください。'
        : 'メールアドレスかパスワードが違います。')
      return
    }
    await accept()
  }

  const wrap = (children: ReactNode) => (
    <AuthShell>
      <div className="card space-y-4">{children}</div>
    </AuthShell>
  )

  if (inviteLoading || authLoading) return wrap(<p className="text-slate-500" role="status">読み込み中…</p>)

  if (!invite) {
    return wrap(
      <>
        <h1 className="text-lg font-bold text-slate-800">招待リンクが見つかりません</h1>
        <p className="text-sm text-slate-600">リンクが途中で切れていないか確かめてください。分からない場合は、管理者に新しいリンクをもらってください。</p>
      </>,
    )
  }

  const heading = (
    <div>
      <p className="text-sm text-slate-500">従業員としての招待</p>
      <h1 className="mt-1 text-xl font-bold text-slate-800">{invite.business_name}</h1>
      <p className="mt-1 text-sm text-slate-600">
        {invite.display_name} さん（{roleLabel(invite.role)}）
      </p>
    </div>
  )

  if (invite.status !== 'valid') {
    return wrap(
      <>
        {heading}
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{STATUS_MESSAGE[invite.status]}</p>
        <button type="button" className="btn-secondary w-full" onClick={() => navigate('/login')}>ログイン画面へ</button>
      </>,
    )
  }

  if (user) {
    return wrap(
      <>
        {heading}
        <p className="text-sm text-slate-600">
          <span className="font-semibold">{user.email}</span> で参加します。
        </p>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <button type="button" className="btn-primary w-full" onClick={accept} disabled={busy}>
          {busy ? '参加しています…' : 'この事業所に参加する'}
        </button>
        <button
          type="button"
          className="w-full text-sm text-slate-500 underline"
          onClick={async () => { await supabase.auth.signOut() }}
        >
          別のアカウントで参加する
        </button>
      </>,
    )
  }

  if (sentTo) {
    return wrap(
      <>
        {heading}
        <h2 className="text-base font-bold text-slate-800">確認メールを送りました</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li><span className="font-semibold">{sentTo}</span> に届いたメールのリンクを押してください。</li>
          <li>そのあと、<span className="font-semibold">この招待リンクをもう一度開き</span>、「登録済みの方」からログインすると参加できます。</li>
        </ol>
        <p className="text-xs text-slate-500">メールが届かないときは、迷惑メールのフォルダも確かめてください。</p>
      </>,
    )
  }

  return wrap(
    <>
      {heading}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
        {([['signup', 'はじめて使う方'], ['login', '登録済みの方']] as const).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => { setMode(m); setError('') }}
            className={`rounded-lg py-2 text-sm font-semibold ${mode === m ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={mode === 'signup' ? handleSignup : handleLogin} className="space-y-4" noValidate>
        <div>
          <label htmlFor="join-email" className="label">メールアドレス</label>
          <input id="join-email" type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="join-password" className="label">パスワード{mode === 'signup' && <span className="font-normal text-slate-500">（8文字以上）</span>}</label>
          <input
            id="join-password"
            type="password"
            className="input"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {mode === 'signup' && (
          <div>
            <label htmlFor="join-password2" className="label">パスワード（確認）</label>
            <input id="join-password2" type="password" className="input" autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} required />
          </div>
        )}
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy || !email || !password}>
          {busy ? '処理中…' : mode === 'signup' ? '登録して参加する' : 'ログインして参加する'}
        </button>
      </form>
    </>,
  )
}

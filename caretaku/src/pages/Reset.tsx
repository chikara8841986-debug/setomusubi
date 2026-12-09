import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import AuthShell from '../components/AuthShell'

// 再設定メールのリンクから開く画面。新しいパスワードを決める。
export default function Reset() {
  const navigate = useNavigate()
  // メールのリンクから来ると、一時的にログインした状態になる（PASSWORD_RECOVERY）
  const [ready, setReady] = useState(false)
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) setReady(true)
    })
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true) })
    return () => subscription.unsubscribe()
  }, [])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) { setError('パスワードは8文字以上にしてください。'); return }
    if (password !== password2) { setError('確認用のパスワードが一致しません。'); return }
    setBusy(true)
    const { error: err } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (err) {
      setError('変更できませんでした。もう一度、再設定のメールからやり直してください。')
      return
    }
    setDone(true)
    setTimeout(() => navigate('/', { replace: true }), 1500)
  }

  return (
    <AuthShell>
      <div className="card space-y-4">
        <h1 className="text-lg font-bold text-slate-800">新しいパスワードを決める</h1>
        {done ? (
          <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900" role="status">パスワードを変更しました。ホームに移動します…</p>
        ) : !ready ? (
          <>
            <p className="text-sm text-slate-600">再設定メールのリンクから開いてください。リンクの期限が切れている場合は、もう一度メールを送ってください。</p>
            <Link to="/forgot" className="btn-secondary w-full">再設定のメールを送る</Link>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="new-password" className="label">新しいパスワード<span className="font-normal text-slate-500">（8文字以上）</span></label>
              <input id="new-password" type="password" className="input" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="new-password2" className="label">新しいパスワード（確認）</label>
              <input id="new-password2" type="password" className="input" autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} required />
            </div>
            {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
            <button type="submit" className="btn-primary w-full" disabled={busy || !password || !password2}>
              {busy ? '変更中…' : 'パスワードを変更する'}
            </button>
          </form>
        )}
      </div>
    </AuthShell>
  )
}

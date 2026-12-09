import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import AuthShell from '../components/AuthShell'

// パスワードを忘れた人に、再設定用のメールを送る画面
export default function Forgot() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset`,
    })
    setBusy(false)
    if (err) {
      setError('メールを送れませんでした。少し時間をおいて、もう一度お試しください。')
      return
    }
    // 登録の有無に関わらず同じ表示にする（他人のメールアドレスが登録済みかを探られないように）
    setSent(true)
  }

  return (
    <AuthShell>
      <div className="card space-y-4">
        <h1 className="text-lg font-bold text-slate-800">パスワードの再設定</h1>
        {sent ? (
          <>
            <p className="text-sm text-slate-700">
              <span className="font-semibold">{email.trim()}</span> が登録されていれば、再設定用のメールを送りました。メールのリンクを押して、新しいパスワードを決めてください。
            </p>
            <p className="text-xs text-slate-500">届かないときは、迷惑メールのフォルダも確かめてください。</p>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <p className="text-sm text-slate-600">登録したメールアドレスを入れてください。再設定用のリンクを送ります。</p>
            <div>
              <label htmlFor="forgot-email" className="label">メールアドレス</label>
              <input id="forgot-email" type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
            <button type="submit" className="btn-primary w-full" disabled={busy || !email.trim()}>
              {busy ? '送信中…' : '再設定のメールを送る'}
            </button>
          </form>
        )}
        <p className="text-center">
          <Link to="/login" className="text-sm text-slate-500 hover:text-slate-700 hover:underline">ログイン画面に戻る</Link>
        </p>
      </div>
    </AuthShell>
  )
}

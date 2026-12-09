import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AuthShell from '../components/AuthShell'

export default function Login() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!loading && user) return <Navigate to={from} replace />

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setSubmitting(false)
    if (err) {
      if (err.message.includes('Invalid login credentials')) setError('メールアドレスかパスワードが違います。')
      else if (err.message.includes('Email not confirmed')) setError('メールアドレスの確認が終わっていません。届いた確認メールのリンクを押してください。')
      else setError('ログインできませんでした。少し時間をおいて、もう一度お試しください。')
      return
    }
    navigate(from, { replace: true })
  }

  return (
    <AuthShell subtitle="介護タクシーの運行と記録を、スマホで管理">
        <form onSubmit={handleSubmit} className="card space-y-4" noValidate>
          <h2 className="text-lg font-bold text-slate-800">ログイン</h2>
          <div>
            <label htmlFor="email" className="label">メールアドレス</label>
            <input
              id="email"
              type="email"
              className="input"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="label">パスワード</label>
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="mb-1.5 text-xs text-slate-500 hover:text-slate-700">
                {showPassword ? '隠す' : '表示'}
              </button>
            </div>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              className="input"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          <button type="submit" className="btn-primary w-full" disabled={submitting || !email || !password}>
            {submitting ? 'ログイン中…' : 'ログイン'}
          </button>
          <p className="text-center">
            <Link to="/forgot" className="text-sm text-slate-500 hover:text-slate-700 hover:underline">パスワードを忘れた方</Link>
          </p>
        </form>

        <div className="mt-3 rounded-2xl bg-white/80 px-5 py-4 text-sm text-slate-700 backdrop-blur-md">
          <p>
            <span className="font-semibold text-slate-800">はじめての方へ:</span>
            {' '}事業所の管理者から届いた<strong>招待リンク</strong>を開いて、登録してください。
          </p>
        </div>
    </AuthShell>
  )
}

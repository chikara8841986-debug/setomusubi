import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const locationState = location.state as { message?: string; email?: string } | null
  const notice = locationState?.message ?? ''
  const [email, setEmail] = useState(locationState?.email ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single()

      if (!profile) throw new Error('プロフィールが見つかりません')

      // ケアタク（事業所の業務管理アプリ）の従業員アカウントは、せとむすびの画面を持たない
      if (profile.role === 'staff') {
        await supabase.auth.signOut()
        setError('このアカウントは、事業所の業務管理アプリ「ケアタク」用です。せとむすびにはログインできません。')
        return
      }

      if (profile.role === 'business') navigate('/business/calendar')
      else if (profile.role === 'msw') navigate('/msw/search')
      else if (profile.role === 'admin') navigate('/admin/approvals')
      else if (profile.role === 'personal') navigate('/my/search')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ''
      if (msg.includes('Invalid login credentials')) {
        setError('メールアドレスまたはパスワードが正しくありません')
      } else if (msg.includes('Email not confirmed')) {
        setError('メールアドレスの確認が完了していません。確認メールをご確認ください。')
      } else if (msg === 'プロフィールが見つかりません') {
        setError(msg)
      } else {
        setError('ログインに失敗しました。入力内容を確認のうえ、再試行してください。')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen relative flex items-center justify-center p-4 pb-16"
      style={{ backgroundImage: "url('/setomusubi-bg.jpg')", backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
      {/* Blurred dark overlay */}
      <div className="absolute inset-0 backdrop-blur-sm bg-white/20" />

      <div className="relative z-10 w-full max-w-sm">
        {/* Brand */}
        <div className="text-center mb-8">
          <h1 className="font-display text-4xl font-black text-teal-800 drop-shadow-sm tracking-wide">せとむすび</h1>
          <p className="text-slate-600 text-sm mt-2 tracking-wide">介護タクシー予約プラットフォーム</p>
        </div>

        {notice && (
          <div className="mb-4 bg-emerald-600/30 border border-emerald-400/50 rounded-xl px-4 py-3 text-sm text-white font-medium backdrop-blur-sm">
            {notice}
          </div>
        )}

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-auth p-7">
          <h2 className="text-lg font-bold text-slate-800 mb-5">ログイン</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">メールアドレス</label>
              <input
                type="email"
                className="input-base"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                maxLength={255}
                autoComplete="email"
                autoFocus
                placeholder="example@mail.jp"
              />
            </div>
            <div>
              <label className="label">パスワード</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-base pr-10"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  maxLength={128}
                  autoComplete="current-password"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  tabIndex={-1}
                >
                  {showPassword ? '隠す' : '表示'}
                </button>
              </div>
            </div>
            {error && (
              <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>
            )}
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'ログイン中...' : 'ログイン'}
            </button>
          </form>
          <div className="mt-4 text-center">
            <Link to="/auth/forgot-password" className="text-xs text-slate-400 hover:text-slate-600 hover:underline transition-colors">
              パスワードを忘れた方
            </Link>
          </div>
        </div>

        {/* Register links */}
        <div className="mt-3 bg-white/75 backdrop-blur-md rounded-2xl px-5 py-4 space-y-2 text-center text-sm text-slate-700 shadow-sm">
          <p className="font-semibold text-slate-800">はじめて使う方</p>
          <div className="grid grid-cols-2 gap-2">
            <Link to="/register" className="btn-primary text-center text-sm py-2.5 px-2 whitespace-nowrap">
              無料で登録する
            </Link>
            <Link to="/start" className="btn-secondary text-center text-sm py-2.5 px-2 whitespace-nowrap">
              はじめての方へ
            </Link>
          </div>
          {/* 言葉の途中で改行されないよう、短いリンクを横に並べる */}
          <p className="border-t border-slate-200 pt-2 flex flex-wrap justify-center gap-x-5 gap-y-1">
            <Link to="/manual" target="_blank" className="whitespace-nowrap text-teal-700 hover:text-teal-900 font-semibold transition-colors">
              使い方ガイド
            </Link>
            <Link to="/contact" className="whitespace-nowrap text-teal-700 hover:text-teal-900 font-semibold transition-colors">
              お問い合わせ
            </Link>
          </p>
        </div>

        {/* 事業者導線: 完全には消さず最下部に小さく1行だけ残す（ブックマーク済み事業者が迷子にならないように） */}
        {/* 右下のデモボタン(幅36px)と重ならないよう、左右に余白をとる */}
        <p className="mt-3 px-12 text-center text-xs text-white/80">
          介護タクシー事業所の方は{' '}
          <Link to="/business/login" className="whitespace-nowrap underline hover:text-white transition-colors">
            こちら（事業者ログイン）
          </Link>
        </p>
      </div>

      {/* Subtle demo access button — bottom-right corner */}
      <Link
        to="/demo"
        className="fixed bottom-4 right-4 z-20 w-9 h-9 flex items-center justify-center rounded-xl bg-white/25 hover:bg-white/40 backdrop-blur-sm text-white/60 hover:text-white/90 text-base transition-all shadow-sm"
        title="デモを見る"
      >
        ≡
      </Link>
    </div>
  )
}

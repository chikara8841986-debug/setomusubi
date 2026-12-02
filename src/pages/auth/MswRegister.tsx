import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

export default function MswRegister() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Step 1: Account
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Step 2: Hospital info
  const [hospitalName, setHospitalName] = useState('')
  const [hospitalAddress, setHospitalAddress] = useState('')
  const [hospitalPhone, setHospitalPhone] = useState('')
  const [contactName, setContactName] = useState('')
  const [agreedToPolicies, setAgreedToPolicies] = useState(false)

  const handleStep1 = (e: FormEvent) => {
    e.preventDefault()
    if (password !== passwordConfirm) {
      setError('パスワードが一致しません')
      return
    }
    if (password.length < 8) {
      setError('パスワードは8文字以上で設定してください')
      return
    }
    setError('')
    setStep(2)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!hospitalName.trim()) {
      setError('病院・施設名を入力してください')
      return
    }
    // 予約が成立したあと事業所から連絡が取れないと運行できないため、電話番号は必須にする
    if (!hospitalPhone.trim()) {
      setError('代表電話番号を入力してください')
      return
    }
    if (!agreedToPolicies) {
      setError('利用規約とプライバシーポリシーへの同意が必要です')
      return
    }
    setLoading(true)
    setError('')

    try {
      // すべてのレコード作成は auth.users への INSERT トリガで原子的に処理される。
      // クライアントは profiles/hospitals/msw_contacts を直接 INSERT しない。
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            role: 'msw',
            hospital_name: hospitalName.trim(),
            hospital_address: hospitalAddress.trim() || null,
            hospital_phone: hospitalPhone.trim(),
            contact_name: contactName.trim() || null,
          },
        },
      })
      if (signUpError) throw signUpError
      if (!data.user) throw new Error('user_not_created')
      if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error('already_registered')
      }

      navigate('/login', {
        state: {
          message: '確認メールを送信しました。メール内のリンクをクリックすると登録が完了し、そのままご利用いただけます。',
          email,
        },
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ''
      if (msg === 'already_registered' || msg.includes('already registered') || msg.includes('already been registered')) {
        setError('このメールアドレスは既に登録されています')
      } else if (msg.includes('Password')) {
        setError('パスワードが要件を満たしていません')
      } else if (msg.includes('registration_invalid_role')) {
        setError('登録ロールが不正です。サポートに連絡してください。')
      } else if (msg === 'user_not_created') {
        setError('アカウント作成に失敗しました。再試行してください。')
      } else {
        setError('登録に失敗しました。入力内容を確認のうえ、再試行してください。')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen relative flex items-center justify-center p-4"
      style={{ backgroundImage: "url('/setomusubi-bg.jpg')", backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
      <div className="absolute inset-0 backdrop-blur-sm bg-white/20" />

      <div className="relative z-10 w-full max-w-sm">
        {/* Brand */}
        <div className="text-center mb-6">
          <Link to="/" className="font-display text-3xl font-black text-teal-800 drop-shadow-sm tracking-wide">せとむすび</Link>
          <p className="text-slate-600 text-sm mt-2">病院・施設で働く方の新規登録</p>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 mb-6">
          {[1, 2].map(s => (
            <div key={s} className={`flex-1 h-1.5 rounded-full transition-colors ${s <= step ? 'bg-teal-400' : 'bg-white/20'}`} />
          ))}
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-auth p-7">
          {step === 1 ? (
            <>
              <h2 className="text-base font-bold text-slate-800 mb-1">アカウント情報</h2>
              <p className="text-xs text-slate-400 mb-5">ログインに使うメールアドレスとパスワードを設定します（ステップ 1/2）</p>
              <form onSubmit={handleStep1} className="space-y-4">
                <div>
                  <label className="label">メールアドレス <span className="text-red-500">*</span></label>
                  <input type="email" className="input-base" value={email}
                    onChange={e => setEmail(e.target.value)} required maxLength={255} placeholder="msw@hospital.jp" autoComplete="email" />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="label mb-0">パスワード <span className="text-red-500">*</span>（8文字以上）</label>
                    <button type="button" onClick={() => setShowPassword(v => !v)}
                      className="text-xs text-slate-400 hover:text-slate-600">
                      {showPassword ? '隠す' : '表示'}
                    </button>
                  </div>
                  <input type={showPassword ? 'text' : 'password'} className="input-base" value={password}
                    onChange={e => setPassword(e.target.value)} required maxLength={128} placeholder="••••••••" autoComplete="new-password" />
                  {password.length > 0 && password.length < 8 && (
                    <p className="text-xs text-amber-500 mt-0.5">あと{8 - password.length}文字必要です</p>
                  )}
                  {password.length >= 8 && (
                    <p className="text-xs text-teal-600 mt-0.5">✓ 8文字以上</p>
                  )}
                </div>
                <div>
                  <label className="label">パスワード（確認）</label>
                  <input type={showPassword ? 'text' : 'password'} className="input-base" value={passwordConfirm}
                    onChange={e => setPasswordConfirm(e.target.value)} required maxLength={128} placeholder="••••••••" autoComplete="new-password" />
                  {passwordConfirm.length > 0 && password !== passwordConfirm && (
                    <p className="text-xs text-red-500 mt-0.5">パスワードが一致していません</p>
                  )}
                  {passwordConfirm.length > 0 && password === passwordConfirm && password.length >= 8 && (
                    <p className="text-xs text-teal-600 mt-0.5">✓ 一致しています</p>
                  )}
                </div>
                {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>}
                <button type="submit" className="btn-primary w-full">次へ →</button>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-base font-bold text-slate-800 mb-1">職場の情報</h2>
              <p className="text-xs text-slate-400 mb-5">予約を申し込んだときに、事業所へ伝わる職場の情報です（ステップ 2/2）</p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">病院・施設名 <span className="text-red-500">*</span></label>
                  <input type="text" className="input-base" value={hospitalName}
                    onChange={e => setHospitalName(e.target.value)} required maxLength={100} placeholder="〇〇病院、〇〇ケアセンター など" />
                </div>
                <div>
                  <label className="label">所在地</label>
                  <input type="text" className="input-base" value={hospitalAddress}
                    onChange={e => setHospitalAddress(e.target.value)} maxLength={300} placeholder="香川県丸亀市〇〇町..." />
                </div>
                <div>
                  <label className="label">代表電話番号 <span className="text-red-500">*</span></label>
                  <input type="tel" required className="input-base" value={hospitalPhone}
                    onChange={e => setHospitalPhone(e.target.value)} maxLength={20} placeholder="0877-00-0000" />
                </div>
                <div>
                  <label className="label">担当者名（任意）</label>
                  <input type="text" className="input-base" value={contactName}
                    onChange={e => setContactName(e.target.value)} maxLength={50} placeholder="山田 花子" />
                </div>
                <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-6 text-slate-700">
                  <input
                    type="checkbox"
                    checked={agreedToPolicies}
                    onChange={e => setAgreedToPolicies(e.target.checked)}
                    required
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span>
                    <Link to="/terms" target="_blank" rel="noopener noreferrer" className="whitespace-nowrap font-semibold text-teal-700 hover:underline">
                      利用規約
                    </Link>
                    {' '}と{' '}
                    <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="whitespace-nowrap font-semibold text-teal-700 hover:underline">
                      プライバシーポリシー
                    </Link>
                    に同意します。
                  </span>
                </label>
                {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>}
                <div className="flex gap-2">
                  <button type="button" className="btn-secondary flex-1" onClick={() => { setStep(1); setError('') }}>
                    ← 戻る
                  </button>
                  <button type="submit" className="btn-primary flex-1" disabled={loading || !agreedToPolicies}>
                    {loading ? '登録中...' : '登録する'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        <p className="mt-5 bg-white/75 backdrop-blur-md rounded-2xl px-5 py-3.5 text-center text-sm text-slate-700 shadow-sm">
          すでにアカウントをお持ちの方は{' '}
          <Link to="/login" className="whitespace-nowrap text-teal-700 hover:text-teal-900 font-medium transition-colors">ログイン</Link>
          <span className="block mt-1 text-xs">
            個人として使う方は{' '}
            <Link to="/register/personal" className="whitespace-nowrap text-teal-700 hover:text-teal-900 font-medium">ご本人・ご家族の登録</Link>
          </span>
        </p>
      </div>
    </div>
  )
}

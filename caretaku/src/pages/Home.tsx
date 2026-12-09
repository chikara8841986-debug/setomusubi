import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { roleLabel } from '../lib/roles'

// これから作る機能（OPS_APP_PLAN.md の順番）。できたものから画面へのリンクに置き換える。
const UPCOMING = [
  { title: '運行予定', body: '誰が・どの車で・いつ運ぶかを登録して、全員で共有します。' },
  { title: '毎日の記録', body: '点呼・アルコールチェック・日常点検・乗務記録・車検などの期限を、スマホで記録します。' },
  { title: '利用者台帳', body: 'よく乗る方の住所・乗り方・注意点をまとめておきます。' },
  { title: '問い合わせの記録', body: '電話やLINEで受けた問い合わせを残し、予定につなげます。' },
  { title: '売上と請求書', body: '運行ごとの売上をまとめ、必要なときにPDFの請求書を送れます。' },
] as const

export default function Home() {
  const { current, membershipsReady, user } = useAuth()

  if (!membershipsReady) return <p className="text-slate-500" role="status">読み込み中…</p>

  if (!current) {
    return (
      <div className="card space-y-3">
        <h1 className="text-lg font-bold text-slate-800">まだ、どの事業所にも参加していません</h1>
        <p className="text-sm text-slate-600">
          事業所の管理者から届いた<strong>招待リンク</strong>を開くと、その事業所の従業員として使えるようになります。
        </p>
        <p className="text-xs text-slate-500">ログイン中: {user?.email}</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <section className="card">
        <p className="text-sm text-slate-500">{current.businessName}</p>
        <h1 className="mt-1 text-xl font-bold text-slate-800">{current.displayName} さん、おつかれさまです</h1>
        <p className="mt-1 text-sm text-slate-600">役割: {roleLabel(current.role)}</p>
      </section>

      {current.role === 'admin' && (
        <section className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
          <h2 className="font-bold text-brand-800">まず、従業員を招待しましょう</h2>
          <p className="mt-1 text-sm text-slate-700">
            事務員さんやドライバーさんに招待リンクを送ると、それぞれのスマホから使えるようになります。
          </p>
          <Link to="/members" className="btn-primary mt-3">従業員の画面へ</Link>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-bold text-slate-500">これから使えるようになる機能（作っている途中です）</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {UPCOMING.map((f) => (
            <li key={f.title} className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-4">
              <p className="font-semibold text-slate-700">{f.title}</p>
              <p className="mt-0.5 text-sm text-slate-500">{f.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

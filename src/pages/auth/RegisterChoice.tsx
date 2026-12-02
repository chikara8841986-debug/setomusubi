import { Link } from 'react-router-dom'

// 新規登録の入口。最初に「どなたが使うか」を聞いてから、それぞれの登録画面へ進む。
//
// アカウントの中身は2種類のまま分けている:
//   - ご本人・ご家族 … 自分の予約だけを扱う（/register/personal）
//   - 病院・施設の職員 … 職場単位で登録し、担当者が替わっても予約を引き継げる。
//     複数の職員への通知、病棟・部屋番号の入力などが使える（/register/msw）
// 入口を1つにまとめ、利用者が自分で「どちらの登録か」を判断しなくて済むようにした。

const CHOICES = [
  {
    to: '/register/personal',
    title: 'ご本人・ご家族',
    body: '介護タクシーに乗るご本人、またはそのご家族の方',
  },
  {
    to: '/register/msw',
    title: '病院・施設で働く方',
    body: '病院・介護施設・居宅介護支援事業所などのSW（ソーシャルワーカー）、ケアマネジャー、看護師など。職場の名前で登録します',
  },
] as const

export default function RegisterChoice() {
  return (
    <div
      className="min-h-screen relative flex items-center justify-center p-4 pb-16"
      style={{ backgroundImage: "url('/setomusubi-bg.jpg')", backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
      <div className="absolute inset-0 backdrop-blur-sm bg-white/20" />

      <div className="relative z-10 w-full max-w-sm">
        <div className="text-center mb-6">
          <Link to="/start" className="font-display text-4xl font-black text-teal-800 drop-shadow-sm tracking-wide">せとむすび</Link>
          <p className="text-slate-600 text-sm mt-2">新規登録（無料）</p>
        </div>

        <div className="bg-white rounded-2xl shadow-auth p-6">
          <h1 className="text-lg font-bold text-slate-800">どなたが使いますか？</h1>
          <p className="text-sm text-slate-500 mt-1 mb-4">あてはまるほうを選んでください。</p>

          <div className="space-y-3">
            {CHOICES.map((choice) => (
              <Link
                key={choice.to}
                to={choice.to}
                className="group flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3.5 transition-colors hover:border-teal-400 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-800 group-hover:text-teal-800">{choice.title}</p>
                  <p className="text-xs text-slate-500 leading-relaxed mt-0.5">{choice.body}</p>
                </div>
                <span aria-hidden="true" className="text-teal-600 text-lg">›</span>
              </Link>
            ))}
          </div>

          <p className="text-xs text-slate-500 mt-4 leading-relaxed">
            ご家族の通院に付き添うなど、個人として使う場合は「ご本人・ご家族」を選んでください。
          </p>
        </div>

        <div className="mt-3 bg-white/75 backdrop-blur-md rounded-2xl px-5 py-3 space-y-1.5 text-center text-sm text-slate-700">
          <p>
            すでに登録している方は{' '}
            <Link to="/login" className="whitespace-nowrap text-teal-700 font-semibold hover:text-teal-900">ログイン</Link>
          </p>
          <p className="text-xs">
            介護タクシー事業所の方は{' '}
            <Link to="/register/business" className="whitespace-nowrap text-teal-700 font-semibold hover:text-teal-900">事業所の登録</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

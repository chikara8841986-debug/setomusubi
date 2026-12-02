import { Link } from 'react-router-dom'
import { EQUIPMENT_OPTIONS } from '../lib/equipment'

// 「はじめての方へ」ページ。ログインしていない人がサイトのトップ（＝チラシのQRコードの行き先）に
// 来たときに最初に見る画面。登録しなくても、何ができるか・いくらかかるか・どう進むかが分かるようにする。
//
// 文章の基準: 高校生が読んでも内容をつかめること（やさしくしすぎない）。
// 事実と食い違う約束を書かないこと（返事の期限・料金の扱いは実装と規約に合わせてある）。

const STEPS = [
  {
    title: '無料で利用者登録をする',
    body: 'メールアドレスと電話番号で登録します。届いた確認メールのリンクを押すと、登録が完了します。',
  },
  {
    title: '空いている事業所を探す',
    body: '乗る日・お迎えの時刻・乗り方を選ぶと、その時間に車が空いている事業所だけが表示されます。',
  },
  {
    title: '事業所を選んで申し込む',
    body: '料金や対応内容を見比べて選び、お迎え場所と行き先を入力して送ります。',
  },
  {
    title: '事業所が引き受けると予約確定',
    body: '「予約確定」のお知らせが届いたら完了です。お受けできない場合も、お知らせが届きます。',
  },
] as const

export default function Start() {
  return (
    <div
      className="min-h-screen relative"
      style={{ backgroundImage: "url('/setomusubi-bg.jpg')", backgroundSize: 'cover', backgroundPosition: 'center', backgroundAttachment: 'fixed' }}
    >
      <div className="absolute inset-0 backdrop-blur-sm bg-white/30" />

      <div className="relative z-10 mx-auto w-full max-w-lg px-4 pt-10 pb-16 space-y-4">
        <header className="text-center">
          <h1 className="font-display text-4xl font-black text-teal-800 drop-shadow-sm tracking-wide">せとむすび</h1>
          <p className="mt-3 text-base font-semibold text-slate-800 leading-relaxed text-balance">
            香川県の介護タクシーを、<br className="sm:hidden" />まとめて探して予約できます
          </p>
        </header>

        <section className="bg-white rounded-2xl shadow-auth p-5 space-y-3">
          <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <li className="flex gap-2">
              <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-600" />
              <span>乗りたい日時に<strong className="font-semibold text-slate-900">車が空いている事業所</strong>を、香川県内からまとめて探せます。</span>
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-600" />
              <span>事業所に1軒ずつ電話をかけて、空きを聞いて回る必要がありません。</span>
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-600" />
              <span>利用者の方は、<strong className="font-semibold text-slate-900">せとむすびの利用料はかかりません</strong>（運賃は事業所へ直接お支払いください）。</span>
            </li>
          </ul>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Link to="/register" className="btn-primary text-center py-3 whitespace-nowrap">無料で登録する</Link>
            <Link to="/login" className="btn-secondary text-center py-3">ログイン</Link>
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow-auth p-5">
          <h2 className="text-lg font-bold text-slate-800 mb-3">予約までの流れ</h2>
          <ol className="space-y-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-3">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold text-slate-800">{step.title}</p>
                  <p className="text-sm text-slate-600 leading-relaxed mt-0.5">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-white rounded-2xl shadow-auth p-5">
          <h2 className="text-lg font-bold text-slate-800 mb-1">乗り方の選び方</h2>
          <p className="text-sm text-slate-600 mb-3">探すときに、次の4つから選びます。</p>
          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {EQUIPMENT_OPTIONS.map((option) => (
              <div key={option.value} className="px-4 py-2.5">
                <dt className="text-sm font-semibold text-slate-800">{option.label}</dt>
                <dd className="text-sm text-slate-600 mt-0.5">{option.description}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-slate-500 mt-2">迷ったときは、ふだん外出するときの姿勢に近いものを選んでください。申し込みの備考欄に詳しい様子を書くこともできます。</p>
        </section>

        <section className="bg-white rounded-2xl shadow-auth p-5">
          <h2 className="text-lg font-bold text-slate-800 mb-3">申し込む前に用意しておくもの</h2>
          <ul className="grid gap-1.5 text-sm text-slate-700">
            <li>・乗る日と、お迎えに来てほしい時刻</li>
            <li>・お迎え場所の住所と、行き先（病院名など）</li>
            <li>・乗り方（歩ける・車椅子・リクライニング・ストレッチャー）</li>
            <li>・事業所から連絡がつく電話番号</li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl shadow-auth p-5">
          <h2 className="text-lg font-bold text-slate-800 mb-3">知っておいてほしいこと</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="font-semibold text-slate-800">申し込んだだけでは、まだ確定していません</dt>
              <dd className="text-slate-600 leading-relaxed mt-0.5">事業所が引き受けた時点で予約確定です。乗る日の24時間前（当日の申し込みは3時間前）になっても返事がないときは、せとむすびからお知らせします。</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-800">運賃は事業所ごとに違います</dt>
              <dd className="text-slate-600 leading-relaxed mt-0.5">各事業所の料金欄で確かめるか、事業所へ直接お問い合わせください。運賃は事業所へ直接お支払いください。</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-800">介護保険が使えるかどうか</dt>
              <dd className="text-slate-600 leading-relaxed mt-0.5">使える条件は人によって違います。担当のケアマネジャーか、事業所にご確認ください。</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-800">急ぐときは電話も使ってください</dt>
              <dd className="text-slate-600 leading-relaxed mt-0.5">当日の急な予約などは、事業所へ直接電話するほうが早く決まる場合があります。電話番号を登録している事業所は、検索結果に番号が表示されます。</dd>
            </div>
          </dl>
        </section>

        <section className="bg-white/85 backdrop-blur-md rounded-2xl p-5 text-sm text-slate-700 space-y-2">
          <p>
            <span className="font-semibold text-slate-800">病院・施設で働く方（SW・ケアマネなど）</span>も、職場の名前で登録して使えます。
            「新規登録」から進んでください。
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 border-t border-slate-200">
            <Link to="/manual" target="_blank" className="text-teal-700 font-semibold hover:underline">使い方ガイド</Link>
            <Link to="/contact" className="text-teal-700 font-semibold hover:underline">お問い合わせ</Link>
            <Link to="/terms" className="text-teal-700 hover:underline">利用規約</Link>
            <Link to="/privacy" className="text-teal-700 hover:underline">プライバシーポリシー</Link>
          </div>
        </section>

        <p className="text-center text-xs text-slate-700">
          介護タクシー事業所の方は{' '}
          <Link to="/business/login" className="whitespace-nowrap font-semibold text-teal-800 underline">事業者ログイン</Link>
          {' '}／{' '}
          <Link to="/register/business" className="whitespace-nowrap font-semibold text-teal-800 underline">事業所の登録</Link>
        </p>
      </div>
    </div>
  )
}

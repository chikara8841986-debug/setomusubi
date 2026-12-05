import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { EQUIPMENT_OPTIONS } from '../lib/equipment'

const today = new Date()
const dateLabel = `${today.getFullYear()}年${today.getMonth() + 1}月`

// 使い方ガイド（印刷・PDF保存にも対応）。
// 文章の基準: 高校生が読んで内容をつかめること。画面の表記・実際の動きと食い違うことは書かない。
// 画面のボタン名や状態名を変えたら、ここも合わせて直すこと。

type Step = { title: string; desc: string }

function StepList({ steps, tone }: { steps: Step[]; tone: 'teal' | 'sky' | 'violet' }) {
  const badge = {
    teal: 'bg-teal-100 text-teal-700',
    sky: 'bg-sky-100 text-sky-700',
    violet: 'bg-violet-100 text-violet-700',
  }[tone]
  return (
    <ol className="space-y-3">
      {steps.map(({ title, desc }, i) => (
        <li key={title} className="flex gap-3">
          <span className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-bold flex-shrink-0 mt-0.5 ${badge}`}>{i + 1}</span>
          <div>
            <p className="text-sm font-semibold text-slate-800">{title}</p>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{desc}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function SubHeading({ num, children, tone }: { num: string; children: ReactNode; tone: 'teal' | 'sky' | 'violet' }) {
  const bg = { teal: 'bg-teal-600', sky: 'bg-sky-600', violet: 'bg-violet-600' }[tone]
  return (
    <h3 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
      <span className={`w-7 h-7 rounded-full text-white text-xs flex items-center justify-center font-bold flex-shrink-0 ${bg}`}>{num}</span>
      {children}
    </h3>
  )
}

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: '利用料はかかりますか？',
    a: 'ご本人・ご家族、病院・施設の方は、せとむすびの利用料はかかりません。介護タクシーの運賃は、事業所へ直接お支払いください。',
  },
  {
    q: '運賃はいくらですか？',
    a: '事業所ごとに違います。検索結果や事業所の詳細の「料金」欄をご覧ください。「料金は事業所にご確認ください」と出ている事業所は、料金を登録していないので、事業所へ直接お問い合わせください。',
  },
  {
    q: '介護保険は使えますか？',
    a: '使える条件は人によって違います。担当のケアマネジャーか、事業所にご確認ください。',
  },
  {
    q: '申し込んだのに、事業所から返事がありません',
    a: '乗る日の24時間前（当日の申し込みは3時間前）になっても返事がないときは、せとむすびからお知らせします。急ぐ場合は、予約の詳細に表示されている事業所の電話番号へ直接ご連絡ください。',
  },
  {
    q: '乗り方がどれにあたるか分かりません',
    a: 'ふだん外出するときの姿勢に近いものを選んでください。申し込みの備考欄に、体の様子や心配なことを書いておくと、事業所が準備しやすくなります。',
  },
  {
    q: '病院などの目的地での付き添いや、薬の受け取りも頼めますか？',
    a: '事業所によって違います。検索の「そのほかの希望」で「目的地での付き添い」「薬の受け取り」「診察内容の伝達」を選ぶと、対応している事業所だけが表示されます。別に料金がかかることが多いので、事業所の料金欄もご確認ください。',
  },
  {
    q: '付き添いは何人まで乗れますか？',
    a: '車によって違います。事業所の詳細に「付き添い ○人まで」と表示されます（運転手と、車椅子などで乗るご本人を除いた人数です）。人数が表示されていない場合は、事業所にご確認ください。',
  },
  {
    q: '登録したのにログインできません',
    a: 'ご本人・ご家族、病院・施設の方は、登録したときに届いた確認メールのリンクを押してください。事業所の方は、管理者の承認が済むまでログインできません。承認されるとメールが届きます。',
  },
  {
    q: 'お知らせのメールが届きません',
    a: '迷惑メールのフォルダをご確認ください。登録したメールアドレスが正しいかどうかは、マイページ（病院・施設の方は「病院・施設の情報」、事業所の方は「設定」）で確かめられます。',
  },
  {
    q: '確定した予約をキャンセルしたい',
    a: '予約一覧から予約を開き、「キャンセル」を押してください。事業所へ自動でお知らせが届きます。乗る日が近い場合は、念のため事業所へ電話もしてください。',
  },
  {
    q: 'パスワードを忘れました',
    a: 'ログイン画面の「パスワードを忘れた方」から、再設定用のメールを送れます。登録したメールアドレスを入力してください。',
  },
  {
    q: '対応している地域はどこですか？',
    a: '香川県の全17市町です。事業所ごとに対応する地域は違うので、検索のときに「お迎え場所の市町」を選ぶと、その地域に対応する事業所だけが表示されます。',
  },
  {
    q: '（事業所）空いているのに検索に出てきません',
    a: 'せとむすびでは「空いている時間」ではなく、「車が使えない時間（稼働ブロック）」を登録します。登録していない時間は、自動で空きとして検索に出ます。出てこない場合は「設定」ページの「検索に表示されるための条件」を確認してください（ご利用プランの登録、車両の登録、対応エリア、管理者の承認）。車椅子などで探している方に出ない場合は、車両ごとの対応の設定も確認してください。',
  },
]

export default function Manual() {
  const handlePrint = () => window.print()

  return (
    <>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .page-break { page-break-before: always; break-before: page; }
          body { font-size: 11pt; line-height: 1.6; }
          @page { margin: 1.8cm 2cm; size: A4; }
          h1 { font-size: 20pt !important; }
          h2 { font-size: 14pt !important; page-break-before: always; }
          h2:first-of-type { page-break-before: avoid; }
          h3 { font-size: 12pt !important; }
          .card { box-shadow: none !important; border: 1px solid #ccc !important; }
          a { color: inherit !important; text-decoration: none !important; }
        }
        @media screen {
          .manual-root { max-width: 780px; margin: 0 auto; padding: 24px 16px; }
        }
      `}</style>

      <div className="manual-root">
        {/* Print button (screen only) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 mb-6 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
          <div className="flex items-center gap-3">
            <Link to="/start" className="text-sm text-teal-700 hover:underline">← はじめての方へ</Link>
            <span className="text-slate-300">|</span>
            <Link to="/login" className="text-sm text-teal-700 hover:underline">ログイン</Link>
          </div>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors shadow-sm"
          >
            PDFとして保存
          </button>
        </div>

        {/* ===== Cover ===== */}
        <div className="text-center py-10 mb-8 bg-gradient-to-br from-teal-50 to-sky-50 rounded-2xl border border-teal-100">
          <h1 className="text-3xl font-black text-teal-800 tracking-wide mb-2">せとむすび</h1>
          <p className="text-teal-700 font-semibold text-lg mb-1">香川県の介護タクシー予約サービス</p>
          <p className="text-slate-500 text-sm">使い方ガイド　{dateLabel}版</p>
        </div>

        {/* ===== TOC ===== */}
        <div className="card mb-8 no-print">
          <h2 className="text-base font-bold text-slate-800 mb-3" style={{ pageBreakBefore: 'avoid' }}>目次</h2>
          <ol className="space-y-1 text-sm text-teal-700">
            {[
              'せとむすびとは',
              'ご本人・ご家族の方の使い方',
              '病院・施設で働く方（SW・ケアマネなど）の使い方',
              '介護タクシー事業所の使い方',
              'よくある質問',
            ].map((item, i) => (
              <li key={item}><span className="font-semibold">{i + 1}.</span> {item}</li>
            ))}
          </ol>
        </div>

        {/* ===== Section 1: Overview ===== */}
        <section className="mb-10">
          <h2 className="text-xl font-black text-teal-800 border-b-2 border-teal-200 pb-2 mb-5">
            1. せとむすびとは
          </h2>
          <p className="text-slate-700 mb-4 leading-relaxed">
            <strong>せとむすび</strong>は、香川県の<strong>介護タクシー事業所</strong>と、介護タクシーを使いたい
            <strong>ご本人・ご家族</strong>、<strong>病院・施設で働く方（SW・ケアマネジャーなど）</strong>をつなぐ予約サービスです。
            乗りたい日時に車が空いている事業所を、香川県内からまとめて探して申し込めます。
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-4 text-sm text-slate-700">
            <p className="font-bold text-slate-800 mb-2">乗り方は4つから選びます</p>
            <dl className="space-y-1.5">
              {EQUIPMENT_OPTIONS.map((o) => (
                <div key={o.value} className="flex gap-2">
                  <dt className="font-semibold w-40 flex-shrink-0">{o.label}</dt>
                  <dd className="text-slate-600">{o.description}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
            <p className="font-bold mb-1">ご注意</p>
            <p className="leading-relaxed">
              申し込んだだけでは、予約はまだ確定していません。<strong>事業所が引き受けた時点で確定</strong>します。
              当日の急な予約など急ぐときは、事業所へ直接電話するほうが早く決まる場合があります。
            </p>
          </div>
        </section>

        {/* ===== Section 2: Personal ===== */}
        <section className="mb-10 page-break">
          <h2 className="text-xl font-black text-violet-800 border-b-2 border-violet-200 pb-2 mb-5">
            2. ご本人・ご家族の方の使い方
          </h2>

          <div className="mb-6">
            <SubHeading num="2.1" tone="violet">登録する（無料）</SubHeading>
            <StepList tone="violet" steps={[
              { title: '「新規登録」を押す', desc: 'せとむすびのトップページか、ログイン画面の「無料で登録する」を押し、「ご本人・ご家族」を選びます。' },
              { title: 'お名前・電話番号・メールアドレスを入れる', desc: '電話番号は、事業所が予約の確認で電話をかける番号です。つながりやすい番号を入れてください。' },
              { title: '確認メールのリンクを押す', desc: '登録したメールアドレスに確認メールが届きます。メールの中のリンクを押すと、登録が完了します。' },
            ]} />
          </div>

          <div className="mb-6">
            <SubHeading num="2.2" tone="violet">空いている事業所を探して申し込む</SubHeading>
            <StepList tone="violet" steps={[
              { title: '乗る日と、お迎えの時刻を選ぶ', desc: '「車を使う時間の目安」も選びます。片道だけなら30分〜1時間ほど。病院で待ってもらって帰りも乗る場合は、診察などにかかる時間も足してください。' },
              { title: '乗り方とお迎え場所の市町を選ぶ', desc: '乗り方（歩ける・車椅子など）を選ぶと、それに対応した車が空いている事業所だけが表示されます。市町を選ばなければ、香川県内すべてから探します。' },
              { title: '事業所を選ぶ', desc: '料金・対応内容・定休日などを見比べて「この事業所に申し込む」を押します。' },
              { title: 'お迎え場所と行き先を入れて申し込む', desc: '確認画面で内容を見直してから「この内容で申し込む」を押します。' },
            ]} />
          </div>

          <div className="mb-6">
            <SubHeading num="2.3" tone="violet">申し込んだあと</SubHeading>
            <div className="card space-y-2 text-sm">
              <div className="flex gap-2"><span className="badge-red flex-shrink-0">返事待ち</span><p className="text-xs text-slate-600">事業所がまだ確認していません。乗る日の24時間前（当日の申し込みは3時間前）になっても返事がないときは、せとむすびからお知らせします。</p></div>
              <div className="flex gap-2"><span className="badge-blue flex-shrink-0">予約確定</span><p className="text-xs text-slate-600">事業所が引き受けました。キャンセルする場合は、早めに予約一覧から行ってください。</p></div>
              <div className="flex gap-2"><span className="badge-gray flex-shrink-0">お断り</span><p className="text-xs text-slate-600">事業所の都合でお受けできませんでした。予約の詳細から、別の事業所を探せます。</p></div>
              <div className="flex gap-2"><span className="badge-green flex-shrink-0">完了</span><p className="text-xs text-slate-600">送迎が終わった予約です。「同じ内容でもう一度申し込む」を使うと、入力の手間が省けます。</p></div>
            </div>
          </div>
        </section>

        {/* ===== Section 3: Professionals ===== */}
        <section className="mb-10 page-break">
          <h2 className="text-xl font-black text-sky-800 border-b-2 border-sky-200 pb-2 mb-5">
            3. 病院・施設で働く方（SW・ケアマネなど）の使い方
          </h2>

          <div className="mb-6">
            <SubHeading num="3.1" tone="sky">登録する（無料）</SubHeading>
            <StepList tone="sky" steps={[
              { title: '「新規登録」から「病院・施設で働く方」を選ぶ', desc: '職場の名前で登録します。担当者が替わっても、同じ職場のアカウントで予約を引き継げます。' },
              { title: 'メールアドレスとパスワードを決める', desc: '職場で共有できるメールアドレスがおすすめです。パスワードは8文字以上です。' },
              { title: '病院・施設の情報を入れる', desc: '病院・施設名（必須）・所在地・代表電話番号を入れます。予約を申し込むと、この情報が事業所へ伝わります。' },
              { title: '確認メールのリンクを押す', desc: 'メールの中のリンクを押すと、登録が完了します。' },
            ]} />
          </div>

          <div className="mb-6">
            <SubHeading num="3.2" tone="sky">はじめにやること</SubHeading>
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-3 text-sm">
              <div>
                <p className="font-semibold text-slate-800">① 病院・施設の情報を確かめる</p>
                <p className="text-xs text-slate-600">「病院・施設の情報」ページで、登録した内容が正しいか確認します。</p>
              </div>
              <div>
                <p className="font-semibold text-slate-800">② 担当者を登録する</p>
                <p className="text-xs text-slate-600">「担当者管理」ページで、申し込みをするスタッフの名前を登録します。申し込みのときに担当者を選ぶと、事業所にも伝わります。何人でも登録できます。</p>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <SubHeading num="3.3" tone="sky">事業所を探して申し込む</SubHeading>
            <StepList tone="sky" steps={[
              { title: '「空き検索」を開く', desc: '画面上のメニューから「空き検索」を押します。' },
              { title: '条件を入れて探す', desc: '日付・開始と終了の時刻・乗り方・お迎え場所の市町を選んで探します。' },
              { title: '事業所を選んで申し込む', desc: '担当者・ご利用者のお名前・お迎え場所・行き先などを入れ、確認画面で見直してから送ります。' },
              { title: '返事を待つ', desc: '「予約一覧」の「進行中」に「申請中」として表示されます。事業所が引き受けると「確定」に変わり、お知らせが届きます。' },
            ]} />
          </div>

          <div className="mb-6">
            <SubHeading num="3.4" tone="sky">予約の状態</SubHeading>
            <div className="card space-y-2 text-sm">
              <div className="flex gap-2"><span className="badge-red flex-shrink-0">申請中</span><p className="text-xs text-slate-600">事業所がまだ確認していません。乗る日の24時間前（当日の申し込みは3時間前）になっても返事がないときは、お知らせが届きます。</p></div>
              <div className="flex gap-2"><span className="badge-blue flex-shrink-0">確定</span><p className="text-xs text-slate-600">事業所が引き受けました。</p></div>
              <div className="flex gap-2"><span className="badge-gray flex-shrink-0">非承認</span><p className="text-xs text-slate-600">事業所が今回はお受けできませんでした。詳細から別の事業所を探せます。</p></div>
              <div className="flex gap-2"><span className="badge-green flex-shrink-0">完了</span><p className="text-xs text-slate-600">送迎が終わった予約です。同じ内容でもう一度申し込めます。</p></div>
            </div>
            <p className="text-xs text-slate-600 mt-3">よく使う事業所は「事業所一覧」の☆で「お気に入り」に登録できます。「お気に入り」ページでは、登録した事業所の空きをまとめて確かめられます。</p>
          </div>
        </section>

        {/* ===== Section 4: Business ===== */}
        <section className="mb-10 page-break">
          <h2 className="text-xl font-black text-teal-800 border-b-2 border-teal-200 pb-2 mb-5">
            4. 介護タクシー事業所の使い方
          </h2>

          <div className="mb-6">
            <SubHeading num="4.1" tone="teal">登録する（管理者の承認が必要）</SubHeading>
            <StepList tone="teal" steps={[
              { title: '事業所の登録ページを開く', desc: 'トップページ下の「事業所の登録」から進みます。' },
              { title: 'メールアドレス・パスワード・事業所名・電話番号を入れる', desc: 'パスワードは8文字以上です。' },
              { title: '管理者の承認を待つ', desc: '管理者が内容を確認して承認します。承認されると、登録したメールアドレスにお知らせが届きます。' },
            ]} />
          </div>

          <div className="mb-6">
            <SubHeading num="4.2" tone="teal">はじめにやること</SubHeading>
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 space-y-3 text-sm">
              <div>
                <p className="font-semibold text-slate-800">① 「設定」ページを埋める</p>
                <p className="text-xs text-slate-600">住所・電話番号・営業時間・定休日・対応エリアを入れ、車両を登録します。車両ごとに「編集」から、車椅子・リクライニング・ストレッチャーへの対応と、<strong>付き添いが何人乗れるか</strong>を設定してください。車椅子などの対応は、選んだものでしか検索に出ません（歩ける方は、どの車でも検索に出ます）。目的地での付き添い・薬の受け取り・診察内容の伝達ができる場合は、「行き先でのサポート」もオンにしてください。ページ上部の「検索に表示されるための条件」がすべて満たされているか確認してください。</p>
              </div>
              <div>
                <p className="font-semibold text-slate-800">② 料金を書く</p>
                <p className="text-xs text-slate-600">利用者がいちばん知りたいのは「結局いくらかかるか」です。メーターの単価だけでなく、よくある移動の総額の目安も書くと、申し込みにつながりやすくなります。空欄のままだと「料金は事業所にご確認ください」と表示されます。</p>
              </div>
              <div>
                <p className="font-semibold text-slate-800">③ ご利用プランを申し込む</p>
                <p className="text-xs text-slate-600">「ご請求」ページから申し込みます。プランの登録が済むと、検索に表示されるようになります。</p>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <SubHeading num="4.3" tone="teal">車が使えない時間を登録する（カレンダー）</SubHeading>
            <p className="text-sm text-slate-700 mb-3 leading-relaxed">
              せとむすびでは、<strong>「空いている時間」ではなく「車が使えない時間」</strong>を登録します。
              登録していない時間は、自動で空きとして検索に出ます。
            </p>
            <StepList tone="teal" steps={[
              { title: '「カレンダー」を開く', desc: '車両ごとの予定が時間の表で表示されます。' },
              { title: '使えない時間を「稼働ブロック」として登録する', desc: 'ほかの仕事・休み・点検などで車が使えない時間を登録します。その時間は検索に出なくなります。' },
              { title: 'せとむすびで入った予約は自動で反映されます', desc: '予約が入ると、その車のその時間は自動でふさがります。電話で受けた予約は「予約管理」の「電話予約を記録」から登録すると、二重に予約が入るのを防げます。' },
            ]} />
          </div>

          <div className="mb-6">
            <SubHeading num="4.4" tone="teal">申し込みに返事をする</SubHeading>
            <StepList tone="teal" steps={[
              { title: '「予約管理」を開く', desc: '申し込みが届くと、メニューの「予約管理」に件数が表示されます。メール（LINEを連携していればLINE）でもお知らせが届きます。' },
              { title: '内容を確かめる', desc: 'ご利用者のお名前・お迎え場所・行き先・乗り方・備考を確認します。住所は地図で開けます。' },
              { title: '引き受けるか、お断りするかを決める', desc: '「承認する（予約を確定）」を押すと予約が確定し、申し込んだ方へお知らせが届きます。対応できない場合は「お断りする」を押してください。こちらも申し込んだ方へお知らせが届きます。' },
              { title: '送迎が終わったら「完了」にする', desc: '確定した予約は「確定済み」に移ります。送迎が終わったら「完了にする」を押してください。' },
            ]} />
            <p className="text-xs text-slate-600 mt-3">申し込みから時間がたつと、カードの色が変わります（6時間でオレンジ、12時間で赤）。返事が遅いと、申し込んだ方は別の事業所を探し始めます。早めの返事をお願いします。</p>
          </div>
        </section>

        {/* ===== Section 5: FAQ ===== */}
        <section className="mb-10 page-break">
          <h2 className="text-xl font-black text-slate-800 border-b-2 border-slate-200 pb-2 mb-5">
            5. よくある質問
          </h2>
          <div className="space-y-3">
            {FAQ.map(({ q, a }) => (
              <div key={q} className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-3">
                  <p className="text-sm font-semibold text-slate-800">Q. {q}</p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-sm text-slate-600 leading-relaxed">A. {a}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-600 mt-4">
            ここにない質問は、<Link to="/contact" className="text-teal-700 font-semibold underline">お問い合わせフォーム</Link>からお送りください。
          </p>
        </section>

        {/* Footer */}
        <div className="border-t border-slate-200 pt-6 text-center text-xs text-slate-400 space-y-1">
          <p className="font-bold text-slate-600">せとむすび</p>
          <p>香川県の介護タクシー予約サービス</p>
          <p>{dateLabel}版</p>
          <p className="no-print mt-3">
            <Link to="/start" className="text-teal-600 hover:underline mr-4">はじめての方へ</Link>
            <Link to="/login" className="text-teal-600 hover:underline">ログイン</Link>
          </p>
        </div>
      </div>
    </>
  )
}

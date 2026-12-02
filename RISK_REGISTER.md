# せとむすび リスク台帳

- 作成: 2026-07-02（Opus 4.8 による全数調査。コード実読・DB実クエリ・Edge Function実叩きで検証済み）
- 用途: 別セッション（Sonnet等）が **1項目ずつ潰していく** ためのバックログ。着手時に `[ ]`→`[x]` に更新し、対応コミットハッシュを追記すること。
- 運用ルール: 修正前に必ず該当ファイルを Read し、この台帳の「修正方針」は参考として現状コードを正とする。DB変更は `apply_migration`（MCP: supabase, project_id `lcuoeekhnmbhomcdbedi`）。Edge Function は MCP `deploy_edge_function` でデプロイし、**ソースを必ず repo にも保存**する。

## 🧪 人間による最終チェック待ち一覧（まとめて後で確認用）

Claudeが自動修正・DB検証まで済ませたが、実ログインでのブラウザ操作までは確認できていない項目。実装が一通り終わったタイミングでまとめて確認してください。

- [ ] **A1**: 業者アカウントでログイン→「電話予約を記録」で車両を選んで登録→MSW検索でその車両のその時間帯が候補から消えることを確認。
- [ ] **A2**: MSWアカウントでログイン→車椅子で検索→事業所選択後の申請フォームで機材ボタンが押せない（表示専用）ことを確認。「条件を変えて再検索」リンクが検索画面(step1)に正しく戻ることを確認。
- [ ] **D2**: 実ブラウザ（特にPWAとしてインストールした状態）でログイン→予約データ閲覧→DevTools Application→Cache Storageに `supabase-api` が無いことを確認。ログアウト後にCache Storageが空になることも確認。
- [ ] **E3**: 本番デプロイ直後にブラウザを開きっぱなしの状態で画面遷移し、白画面にならず自動で復帰することを確認（例: デプロイ前後でタブを開いたまま別ページに遷移してみる）。
- [ ] **B1/B2**: 実際に予約の承認・お断り・キャンセル・電話予約・MSW申請を一通り操作し、通知メールが届くこと、`notification_log`テーブルに記録が残ることを確認。可能であれば一時的にResend APIキーを無効化するなどして送信失敗させ、フロントに失敗トーストが出ること／`send-reminder`の次回cronでリトライされ`notification_log.status`が`sent`に変わることを確認。
- [ ] **C3**: Stripeテストモードで決済失敗を再現（テストカード4000000000000341等）→ businesses.subscription_status='past_due'・past_due_since が記録されることを確認 → MSW検索にその事業所が引き続き表示されることを確認。あわせて stripe-webhook v23 の差分について、C1のCodex再レビュー時に一緒に見てもらうこと。
- [ ] **A3**: pendingの reservation_date/start_time を意図的に24時間以内・当日は3時間以内に設定したテストデータで send-reminder を実叩きし、`warned` が1以上になりMSWへ警告メールが届くこと、`msw_unconfirmed_warning_sent` がtrueになり再送されないことを確認。
- [ ] **A6**: 業者アカウントで確定済み予約を「予約詳細」パネルの「予約をキャンセル」ボタン（カレンダーのタイムラインからではなく、一覧パネル経由）でキャンセルし、MSW側にキャンセル通知メールが届くことを確認。

- [ ] **D4**: 実際にDBの`audit_log`テーブルを管理者権限で閲覧し、承認/却下/完了/キャンセル操作それぞれで正しい`action`・`actor_id`が記録されることを一通り確認。
- [ ] **F2**: 業者アカウントでログイン→「プロフィール」で車両を3台目まで追加→追加ボタンの下に料金加算の注意書きが出ることを目視確認。
- [ ] **A4**: 業者アカウントでログイン→「プロフィール」で移動バッファを30分などに設定→保存→MSW検索で、その事業所の車両が「バッファ分の余裕がない時間帯」の検索から正しく除外されることを目視確認。
- [ ] **D3**: MSWアカウントでログイン→DevTools ApplicationでlocalStorageに`setomusubi-auth-token`が無く`sessionStorage`にあることを確認→ブラウザを完全に閉じて再度開き、ログインし直しが必要になることを確認。business/adminアカウントは今まで通り閉じても再ログイン不要なことも確認。
- [ ] **D1**: 実際に予約の確定・電話予約・キャンセル等を行い、届いたメール本文に患者氏名だけが残り、乗車地住所・目的地が入っていない（「アプリでご確認ください」の案内文になっている）ことを目視確認。
- [ ] **A5**: 業者アカウントでログインし、カレンダーから確定済み予約を実際にキャンセルして正常に動作すること、完了操作・MSW側キャンセルも問題なく動くことを一通り確認。
- [ ] **C4**: `/terms` ページの第7条に追記した解約・返金・支払い遅延の文面を実際に開いて確認。将来的に特定商取引法の表記ページも別途必要。
- [ ] **F3**: 業者アカウント・MSWアカウントそれぞれでログイン→プロフィール画面の「通知設定」→「LINEと連携する」→表示されたコードを実際にLINE公式アカウント「せとむすび」のトーク画面に送信→「連携が完了しました」の返信が来ること・アプリ側で「連携済み」表示に切り替わることを確認。予約の承認・キャンセル等で実際にLINE通知が届くことも確認。

- [ ] **G1（GENERAL_USERS_PLAN §4/§5 フロント）— 2026-08-24 大部分をブラウザで検証済み、残りは下記参照**: 個人利用者向けフロントを実装し、開発サーバー上で実際に `/register/personal` から `role='personal'` で新規登録 → `/login` からログイン → `/my/search` で事業所検索 → 予約申請 → `/my/reservations` で一覧表示 → `cancel_reservation_by_personal` RPC でキャンセル、までブラウザ操作で確認済み（検証方法は本ファイル末尾「G. 一般利用者への開放」参照）。**未確認**: (1) 事業所プロフィール画面の「個人予約を受け付ける」チェックボックスを実際にクリックして保存できること（事業所アカウントの認証情報が無く未実施。DB直接更新での同等効果は確認済み）、(2) 本番のメール確認リンクを実際にクリックしての登録完了、(3) 事業所側が個人予約を承認したときの確定メールが申込者に届くこと。

<!-- 新しい項目はこの下に追記していく -->

## 前提（システム構成の要点）

- 本番: https://setomusubi.vercel.app （Vercel、masterへのpushで自動デプロイ）
- DB/認証/Edge Functions: Supabase project `lcuoeekhnmbhomcdbedi`（**FREEプラン**）
- 決済: Stripe（テストモード運用中）。webhook v20系。
- メール: Resend（独自ドメイン `send.hakobite-marugame.com` 認証済み、無料枠100通/日）
- 通知: 中央ディスパッチ `supabase/functions/notify/index.ts`（user_id→本人＋notification_recipientsの組織スタッフへメール/LINEファンアウト。LINEは `LINE_CHANNEL_ACCESS_TOKEN` 設定済みで、`line_user_id`連携済み＆`notify_line=true`のユーザーへPush配信される→F3）
- 予約モデル: ネガティブリスト型。事業所は `occupied_slots`（車両×時間の占有）を登録、MSW検索は「占有されていない車両を持つ事業所」を返す。占有は `reservations` INSERT時のトリガ `auto_create_occupied_slot`（**vehicle_id がある場合のみ**）でも作られる。`occupied_slots` には GiST 排他制約 `no_overlap_per_vehicle` あり。
- 予約status変更: 必ずRPC経由（approve / reject / complete / cancel_by_msw / cancel_by_business / expire）。BEFORE UPDATEトリガ `guard_reservation_columns` は `COALESCE(app.rpc_context,'')` の許可リスト照合で**fail-closed**（NULL素通りはA5で解消済み。管理者のみ直接UPDATE可）。

---

## 🔴 A. 予約整合性（ダブルブッキング・搬送事故に直結）

### [x] A1. 電話予約が車両を塞がない（最優先）— 対応済み 2026-07-02
- **事象**: 予約管理ページの「電話予約を記録」は旧方式の RPC `create_phone_reservation` を呼ぶ。この関数は旧 `availability_slots` にINSERTし、`vehicle_id` を設定しない → トリガが発火せず **occupied_slot が作られない** → MSW検索でその時間帯が空きのまま → ダブルブッキング。
- **該当**: `src/pages/business/Reservations.tsx` の `handlePhoneSubmit`（`supabase.rpc('create_phone_reservation', ...)`）、DB関数 `public.create_phone_reservation`
- **対応内容**:
  - DB関数 `public.create_phone_reservation` に `p_vehicle_id uuid`（必須）を追加。旧シグネチャは `drop function` 済み。事業所配下のアクティブ車両かをチェックし、`pg_advisory_xact_lock` で同一車両への同時登録をシリアライズしたうえで `occupied_slots` の重複を明示チェック（`phone_reservation_slot_conflict` を送出）。GiST排他制約違反もバックストップとして捕捉。`availability_slots` へのINSERTは廃止し、`reservations.vehicle_id` をセットして既存トリガ `auto_create_occupied_slot` に占有作成を委譲。
  - マイグレーション: `supabase/migrations/20260702214409_create_phone_reservation_vehicle_required.sql`（適用済み、repoにも保存）。
  - フロント: `src/pages/business/Reservations.tsx` に車両セレクタ（アクティブ車両を`vehicles`から取得）を追加し必須化。車両0台なら送信ボタン無効化＋案内文。`phone_reservation_slot_conflict` / `phone_reservation_invalid_vehicle` エラーを個別メッセージで表示。
- **検証**: `npm.cmd run build` 成功。本番DB上でトランザクション内テスト（ロールバック、残留データなし）を実施し、(1) 車両込みで電話予約RPCが成功し `occupied_slots` が作成されること、(2) 同一車両・重複時間帯の2件目が `phone_reservation_slot_conflict` で正しく拒否されることを確認。ブラウザでの実ログインE2E確認は未実施（本番アカウントの認証情報を保有していないため）。次回、実アカウントでログインしてUI経由の電話予約→MSW検索での消込みを確認すること。

### [x] A2. 申請フォームで機材を変えると「車両なし予約」ができる — 対応済み 2026-07-02
- **事象**: MSWが検索時と違う機材をフォームで選ぶと、`availableVehicles` に該当車両がなく `vehicleId = null` のまま申請成立（`src/pages/msw/Search.tsx` handleSubmitRequest, 409-413行付近）。vehicle_id null なので占有されず、承認時の重複チェック（approve_reservation内、vehicle_id NOT NULL時のみ）もスキップ → ダブルブッキング。さらに車両なし確定はカレンダーのタイムラインに表示されない。
- **該当**: `src/pages/msw/Search.tsx`（フォームの使用機材セレクタ、handleSubmitRequest）
- **対応内容**: 修正方針(a)を採用。申請フォームの機材選択ボタンをクリック不可の表示専用に変更し、「検索条件から自動入力されています。変更する場合は条件を変えて再検索してください」+ 再検索リンク(setStep(1))を表示。加えて(b)側の防御も追加: `handleSubmitRequest` 内で `vehicleId` が null になった場合は送信前に中断し「選択した機材に対応する空き車両が見つかりませんでした」エラーを表示する多重ガードを実装。
- **検証**: `npm.cmd run build` 成功。プレビュー起動でコンソールエラーなし確認。**実ログインでのUI操作確認（検索=車椅子→フォームでストレッチャーに変更できないこと）は未実施** → 後でチェックリストに追加。

### [x] A3. 期限切れ通知が「乗車時刻を過ぎてから」しか出ない — 対応済み 2026-07-02
- **事象**: `send-reminder` の expireStalePending は end_time 経過後に失効させMSWへ通知。MSWは希望時刻まで宙ぶらりんで、知らせが来るのは手遅れになってから。事業者向けナッジ（3時間放置）はあるがMSW向け事前警告がない。
- **該当**: `supabase/functions/send-reminder/index.ts`
- **対応内容**: `reservations.msw_unconfirmed_warning_sent boolean default false` を追加。send-reminder（v17）に第4パス `warnMswUnconfirmed` を追加し、乗車24時間前（申請日=乗車日の当日申請は3時間前）時点でまだpendingならMSWへ「まだ承認されていません。別の事業所もご検討ください」を1回だけ通知するようにした。乗車時刻を過ぎたものはexpireStalePendingに任せて二重通知しない。
- **検証**: `curl -X POST .../functions/v1/send-reminder` 実叩きで `{"reminded":0,"expired":0,"nudged":0,"warned":0,"retried":0,"retrySucceeded":0}` を確認（対象データなしのため0件だが新フィールドが正しく返ることを確認）。実際に閾値に達したpendingでの警告送信・重複防止は未実施 → 人間チェックリストに追加。

### [x] A4. 予約間の移動バッファがない — 対応済み 2026-07-03
- **事象**: 10:00-11:00の直後に11:00-12:00が別現場で確定でき、回送時間が確保されない（クレーム由来: 現場が回らない）。
- **ユーザー判断**: 事業所ごとに分単位で設定できるようにし、設定を促す導線もつける方針（プロフィール画面での設定＋未設定時のナッジ表示）を確認済み。
- **対応内容**: `businesses.buffer_minutes int default 0 check (0〜120)` を追加。DB制約（GiST排他）には反映せず、**検索側フィルタ＋承認時チェックのみ**に留めた（方針どおり、電話予約との衝突を避けるため）。
  - `src/pages/business/Profile.tsx`: 「回送の余裕時間（移動バッファ）」欄を追加。0分のままだと「⚠️ 現在0分（余裕なし）」というナッジを表示。
  - `src/pages/msw/Search.tsx`: 空き車両判定を「厳密な重複」から「事業所のbuffer_minutes分の余裕を含めた重複」に変更。料金定数と同様に`src/lib/constants.ts`は使わず、Search.tsx内にヘルパー関数（`overlapsWithBuffer`等）を追加。
  - `approve_reservation` RPC: 二重承認ガードの重複判定にも同じバッファを適用（`make_interval(mins => buffer_minutes)`で前後を広げる）。
- **検証**: `npm.cmd run build` 成功。本番DBで実データを使い検証（テスト後に削除済み）：(1) buffer_minutes=30の事業所で09:00-10:00確定済み・10:00-11:00申請中の組み合わせに対しapprove_reservationを実行→`reservation_conflict`で正しく拒否されることを確認。(2) buffer_minutes=0（デフォルト）に戻すと同じ組み合わせが従来どおり承認できることを確認（既存事業所への影響なしを確認）。実ログインでのProfile.tsx UIの見た目・Search.tsxの検索結果からの除外は未確認 → 人間チェックリストに追加。

### [x] A5. guard_reservation_columns の NULL すり抜け（設計負債）— 対応済み 2026-07-03
- **事象**: status変更ガードは `current_setting('app.rpc_context', true)` がNULLだと `NOT IN` がNULL評価→例外にならず素通り。
- **ユーザー判断**: まず調査だけ実施し、依存箇所を洗い出した後、そのまま厳格化まで実施する方針に確定。
- **調査結果（本番DBの実際のトリガー定義とrepoの全direct-update呼び出しを確認済み）**:
  - **repoの`supabase/schema.sql`が本番と食い違っている**（別の設計負債）。schema.sqlには`v_is_admin`分岐入りの新しそうな`guard_reservation_columns`が書かれているが、本番で実際に動いているのはこのRISK_REGISTER記載どおりの`app.rpc_context`版。schema.sqlは実体を反映しておらず、参照する際は要注意（E2の続きとして別途repo同期が必要）。
  - **NULLすり抜けに依存して動いている箇所（本番DBの関数定義で確認）**:
    - `complete_reservation` RPC — `set_config('app.rpc_context', ...)` を一切呼んでいない。NULLすり抜けが無いと`status='completed'`への更新が例外で弾かれる。
    - `cancel_reservation_by_msw` RPC — 同様に`set_config`を呼んでいない。
    - `src/pages/business/Calendar.tsx:615`付近 — `handleCancelReservation`のUPDATE（`status:'cancelled'`）。`.eq('status', ...)`によるガードなし（completed行を誤ってcancelledに戻せる余地あり）。
    - `src/pages/admin/Reservations.tsx:130`付近 — 管理者用ステータス上書きUI。ガードなし。
    - `supabase/functions/send-reminder/index.ts`の期限切れ失効処理 — `.eq('status', 'pending')`でガード済み（他3つより安全）。
  - **一方で`approve_reservation`・`reject_reservation`は既に`set_config('app.rpc_context', ...)`を呼んでおり正規経路。**
- **対応内容**:
  1. `complete_reservation`・`cancel_reservation_by_msw` RPCに `set_config('app.rpc_context', ...)` 呼び出しを追加。
  2. 直接UPDATEしていた2経路を新規RPC化: `cancel_reservation_by_business`（`src/pages/business/Calendar.tsx`の事業所側確定予約キャンセル用）、`expire_reservation`（`supabase/functions/send-reminder/index.ts`のpending失効処理用）。それぞれ呼び出し元を`.rpc(...)`経由に置き換え。
  3. `guard_reservation_columns` を `COALESCE(v_rpc_ctx,'') NOT IN (...)` に厳格化し、許可リストに上記6つのRPC名を登録。管理者(`v_is_admin`)は従来どおり無条件バイパスのため、`src/pages/admin/Reservations.tsx`のステータス上書きUIは影響を受けない（調査時点の懸念は解消済み）。
  - `src/types/database.ts` のRPC型定義に新設RPCを追加。あわせて`create_phone_reservation`の型定義に漏れていた`p_vehicle_id`引数も追記（A1対応時の記載漏れ）。
- **検証**: `npm.cmd run build` 成功。本番DB上で実データを使った回帰テストを実施（テスト後にデータは削除済み）:
  - `cancel_reservation_by_msw` → `cancelled` に正しく遷移
  - `cancel_reservation_by_business` → `cancelled` に正しく遷移
  - `complete_reservation` → `completed` に正しく遷移
  - `expire_reservation` → `cancelled` に正しく遷移
  - RPCを介さない生の直接UPDATE（独立したトランザクションで実行）→ `reservation_status_change_via_rpc_only` で正しく拒否されることを確認（NULLすり抜けが塞がれたことを実証）。
  - `send-reminder`（v19）を実叩きしエラーなく動作することを確認。
  - 実ログインでのUI操作（事業所カレンダーからの確定予約キャンセル）による確認は未実施 → 人間チェックリストに追加。
- **追補 2026-07-18（実装精査で発見・修正済み）**:
  - `expire_reservation` のEXECUTE権限が `authenticated` にも付与されていた。関数内に呼び出し元チェックの無いcron専用関数のため、予約UUIDを知る当事者が承認/却下フローを飛ばして申請を握りつぶせる抜け道になっていた。migration `20260718121146_a5_expire_reservation_service_role_only` で `service_role` のみに限定（本番反映済み・権限一覧で `authenticated` が消えたことを確認済み）。
  - A5当日のデプロイで、本番 `send-reminder` の通知文面に文字化けが混入していた（「仮予約」→「仆予約」「仇予約」。デプロイ時にファイル内容を書き写したのが原因。repo側は正しかった）。repoの内容どおりにv22として再デプロイし、本番文面が「仮予約」に戻ったことを `get_edge_function` の返却内容で照合確認済み。

### [x] A6. 事業者がpendingを「キャンセル」経路で消すとMSW無通知 — 対応済み 2026-07-02
- **事象**: 正規の「お断り」ボタンは send-rejection でMSWへ通知するが、`handleCancelReservation`（`src/pages/business/Calendar.tsx`）を pending に使った場合は通知なし（wasConfirmed=false のため）。
- **実際の内容**: 調査の結果、`予約詳細` パネル（1441行目、`selectedPendingRes.status === 'confirmed'` でガード済み）の「予約をキャンセル」ボタンが `handleCancelReservation(selectedPendingRes.id)` を `wasConfirmed` 引数なし（=false扱い）で呼んでいたのが実バグ。呼び出し時点で対象は必ず確定済み予約なのに通知がスキップされていた。カレンダー側の同等ボタン（1303行目）は元々 `wasConfirmed=true` を渡していて正常。
- **対応内容**: 1449行目の呼び出しを `handleCancelReservation(selectedPendingRes.id, undefined, true)` に修正し、確定済み予約キャンセル時は必ずMSWへ`send-business-cancellation`通知が飛ぶようにした。
- **検証**: `npm.cmd run build` 成功。プレビューでコンソールエラーなし確認。実ログインでキャンセル操作→MSWへの通知メール到達確認は未実施 → 人間チェックリストに追加。

---

## 🟠 B. 通知の信頼性

### [x] B1. 通知の送信記録・リトライがない（outbox未整備）— 対応済み 2026-07-02
- **事象**: `notify` の送信失敗は console.error のみ。Resend/LINE障害中の通知は消失し、消えた証跡も残らない（「聞いてない」紛争時に反証不能）。
- **該当**: `supabase/functions/notify/index.ts`、`supabase/functions/send-reminder/index.ts`
- **対応内容**: `notification_log` テーブル（user_id, business_id, hospital_id, channel, recipient, subject, message, status sent/failed, error, retry_count, created_at/updated_at）を新設（RLS有効・ポリシー0でservice_role専用、webhook_debug等と同方式）。`notify` は送信の都度このテーブルに記録するよう改修（v3としてデプロイ）。`notify` に `{ retry: true }` で呼べる再送パスを追加（直近24時間・retry_count<3の失敗分を再送）。`send-reminder`（v16）に第4パスとして `retryFailedNotifications()` を追加し、毎時cronで自動的に失敗分を再送する。
- **検証**: `curl -X POST .../functions/v1/send-reminder` を実叩きし `{"reminded":0,"expired":0,"nudged":0,"retried":0,"retrySucceeded":0}` を確認（対象データなしのため0件だが新フィールドが正しく返ることを確認）。Edge Functionログで send-reminder→notify の内部呼び出しが200 OKであることを確認。実際に送信失敗を発生させてのリトライ動作（例: Resend APIキーを一時的に無効化して確認）は未実施 → 人間チェックリストに追加。

### [x] B2. フロントからの通知呼び出しが fire-and-forget — 暫定対応済み 2026-07-02
- **事象**: `supabase.functions.invoke('send-*').catch(() => {})` がフロント各所にあり、タブ即閉じ・関数コールドスタート失敗で通知が飛ばない。
- **該当**: `src/pages/business/Calendar.tsx`(approve/reject/cancel), `src/pages/business/Reservations.tsx`, `src/pages/msw/Search.tsx`, `src/pages/msw/Reservations.tsx`, `src/pages/admin/Approvals.tsx`
- **対応内容（暫定案を採用）**: `src/pages/admin/Approvals.tsx` は元々 await＋失敗トースト済みで対応不要。他5箇所の fire-and-forget invoke を `src/lib/notifyInvoke.ts` の `invokeNotifyWithRetry`（1回だけ自動リトライ→それでも失敗ならcaller側でトースト表示）に置換。DB更新自体は既に成功している前提で「通知だけ失敗した」ことを利用者に伝える文言にした。
- **本命は未着手**: `reservations` の status遷移トリガから `pg_net.http_post` で通知するDB側集約への全面移行は、承認/却下/完了/キャンセル/電話予約の全RPCに関わる大きめのアーキテクチャ変更でリスクが高いため、今回は着手しなかった。B1のoutbox(notification_log)と組み合わせれば本命への移行余地は残っている。着手する場合は必ずユーザー確認のうえ、全経路の回帰テストとセットで行うこと。
- **検証**: `npm.cmd run build` 成功。プレビューでコンソールエラーなし確認。実ログインでの通知失敗シナリオ（Edge Function呼び出し自体を強制的に失敗させてトーストが出るか）は未実施 → 人間チェックリストに追加。

### [ ] B3. Resend 無料枠 100通/日
- **事象**: notification_recipients による複数スタッフ配信を使い始めると1イベント×N人で消費が加速。超過分は静かに失敗（B1未対応だと記録もない）。
- **修正方針**: 有料化（$20/月で5万通）をローンチ時に。B1のログで日次送信数を可視化。

### [ ] B4. DMARC が p=none
- **修正方針**: 運用が安定したら ConoHa DNS の `_dmarc.send` TXT を `v=DMARC1; p=quarantine; rua=mailto:chikara8841986@gmail.com` へ段階強化。

---

## 🟡 C. 課金・Stripe

### [x] C1. stripe-webhook v20 の外部レビュー最終GO — 対応済み 2026-07-18
- **経緯**: Codexレビューを繰り返しTOCTOU等を修正（v20）したが、Codexの使用制限で最終GO判定が取れていなかった。
- **2026-07-18 Codex試行**: ユーザー許可のもと例外的にAgentツール(codex:codex-rescue)経由でレビューを2回試行したが、いずれも`Codex error: The 'gpt-5.6-sol' model requires a newer version of Codex. Please upgrade to the latest app or CLI and try again.`でCodex CLI側が実行不能（ユーザーがCLIを更新した後も再現）。CLI側の対応待ちのため、ユーザー判断で代替レビューへ切替。
- **代替レビュー（fableモデル・ai-corp:security-reviewer）**: `stripe-webhook/index.ts`と`create-checkout-session/index.ts`を読んだ独立レビューを実施。**結論: リリースを止める指摘(High/Critical)はゼロ、リリース可。** 決済金額・事業所IDの不正操作（他事業所への課金付け替え等）の経路なし、署名検証・fail-closed処理は妥当、エラー時500返却によるStripeリトライは冪等設計のため安全、と確認。
  - 残存リスク（すべて低/情報レベル、悪用不可・対応必須ではないと判断）: (1) `last_cancelled_subscription_id`が直近1件しか保持できず、多段解約＋数日遅延リトライという極めて狭い条件下でのみ古い状態が復活しうる、(2) 同一サブスクの順序逆転イベントで一時的に古い状態が書かれうるが次のイベントで自己修復、(3) `past_due_since`更新ブロック1箇所だけ他と同水準の完全原子チェックが抜けている（ミリ秒単位の窓）、(4) 将来コンビニ払い等の後払い決済を追加する場合は`session.payment_status`の検証追加が必要（現状カード決済のみのため無関係）、(5) `stripe@14`/`supabase-js@2`がesm.sh経由でマイナー版自動追従のため、決済コードとしてはバージョン固定が望ましい。
- **今後**: 上記5件は必須修正ではなく、対応するなら任意のタイミングでよい。C7（本番切替）時にlive鍵切替と合わせて依存バージョン固定を検討してもよい。

### [ ] C2. STRIPE_BASE_PRICE_ID / STRIPE_PER_VEHICLE_PRICE_ID 未設定
- **事象**: チェックアウト・webhook・sync が毎回 ephemeral Product を生成（動作はする。ダッシュボード汚染と価格管理の分散）。
- **修正方針**: Stripeダッシュボードで正規 Product/Price（¥3,850月額・¥1,650月額）を作成し、Supabase secrets に2つのIDを設定。既存サブスクは sync-vehicle-billing が次回同期時に寄せる設計になっているか要確認。

### [x] C3. past_due で即・検索非表示（猶予なし）— 対応済み 2026-07-02
- **事象**: 初回決済失敗の瞬間に MSW 検索から消える（`src/pages/msw/Search.tsx` 332行付近: subStatus が active/trialing 以外を除外）。カード期限切れ1回で売上停止はクレーム必至。
- **該当**: `src/pages/msw/Search.tsx`、`supabase/functions/stripe-webhook/index.ts`、`src/types/database.ts`
- **対応内容**: `businesses.past_due_since timestamptz` を追加。`stripe-webhook`（v23）で past_due に入った最初の時刻のみ記録し（COALESCE相当、重複failedイベントで上書きしない）、active/trialing等に復旧または解約されたら null にリセットするようにした（`customer.subscription.updated`／`invoice.payment_failed`／`customer.subscription.deleted`の3箇所）。フロント `Search.tsx` は `subscription_status==='past_due'` かつ `past_due_since` から14日以内なら検索結果に含め続けるよう変更。事業者向けバナー（Layout.tsx）は既存のまま変更なし。
- **検証**: `npm.cmd run build` 成功。プレビューでコンソールエラーなし確認。stripe-webhook は既存の厳格なTOCTOU対策（atomic claim/tombstone guard）に触れず、past_due_since管理は既存ガード確定後の追加書き込みとして実装したことをコードレビューで確認。実際にStripeでカード決済を失敗させて14日猶予・検索復帰を確認する統合テストは未実施 → 人間チェックリストに追加。C1（stripe-webhookの外部レビュー最終GO）は今回の変更を含めて改めて必要。

### [x] C4. 返金・日割り・解約タイミングのポリシー未定義 — 対応済み 2026-07-04
- **対応内容**: `src/pages/Terms.tsx` の第7条（料金・支払い）に3段落を追記。(1)解約はStripeポータルからいつでも可能で、効力は現在の請求期間の末日に発生（それまでは利用継続可）、(2)日割り返金は行わない・初期費用も返金対象外、(3)カード決済失敗時も原則14日間は利用継続（C3のpast_due猶予と整合）。文面は事前にユーザーへ提示し、内容の承認を得たうえで反映した。
- **未実施**: 特定商取引法に基づく表記ページの新設、および実際のStripe Billing Portalの設定（解約タイミング・返金不可の運用を規約と一致させる設定）はC7（本番切替チェックリスト）側の作業として残っている。

### [ ] C5. 適格請求書（インボイス）未対応
- **修正方針**: Stripe の Customer Tax ID ＋ 請求書PDFに登録番号を載せる設定を調査。ローンチ後でも可。
- **調査結果 2026-07-18**: 日本のインボイス制度(2023-10-01〜)に対応するには、Stripeダッシュボードの「請求書の設定」(`/settings/billing/invoice`)で自社の適格請求書発行事業者番号(Tナンバー)を「JP TRN」として登録すれば、Stripe Billing経由で発行される請求書PDF・領収書に自動的に反映される([Stripe公式ガイド](https://stripe.com/guides/best-practices-for-setting-up-invoicies-in-japan))。設定はダッシュボード上の操作のみで、コード変更は不要と見られる。
  - **前提条件**: そもそも自社が適格請求書発行事業者として税務署に登録済み（Tナンバー取得済み）であることが必要。未登録なら先にそちらの手続きが要る（Claudeが代行できない税務手続き）。
  - **未確認**: 実際のStripeダッシュボードの設定画面の場所は、Stripe公式ドキュメント側の記載がやや古い可能性があるため、ダッシュボードにログインして`設定→請求書`まわりで実際の項目名を確認する必要がある。Tナンバー登録済みなら人間の作業として数分で終わる想定。
  - **次のアクション**: (1) 自社がTナンバー登録済みか確認、(2) 登録済みならStripeダッシュボードで「JP TRN」相当の項目にそのナンバーを入力、(3) テスト決済で発行される請求書に番号が載ることを確認。いずれも人間の作業（Stripeダッシュボード操作・税務確認）で、コード対応は不要と判断。

### [x] C6. webhook_processed_events / webhook_debug の掃除cronなし — 対応済み 2026-07-02
- **対応内容**: pg_cron `cleanup-webhook-tables-daily`（毎日JST 3:30）を追加。`webhook_processed_events` は `processed_at` 30日超、`webhook_debug` は `created_at` 7日超で削除。
- **検証**: `cron.job` に登録されたことを確認。実際に30日/7日待って自動削除されることの確認は未実施（時間経過が必要なため）。

### [ ] C7. 本番切替チェックリスト
- live鍵切替（STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET 再作成）、C2のprice ID、Billing Portal の日本語設定、振込口座・本人確認（設定済みかの最終確認）、テストデータ（テストハコビテ等）の掃除。
- **項目の洗い出し 2026-07-18（ユーザー判断: 今は項目整理のみ、実作業はローンチが近づいてから）**:
  1. **Stripe live鍵への切替**: `STRIPE_SECRET_KEY`・`STRIPE_WEBHOOK_SECRET`をtestモードからliveモードのものに再作成し、Supabase Edge Function Secretsを更新。切替後は`stripe-webhook`のWebhook URLをlive用に再登録し直す必要あり（C1のCodex最終GOと合わせて実施が望ましい）。
  2. **C2（正規Price ID設定）**: 今回「ローンチ直前まで後回し」と決定済み。C7実施時にセットで対応。
  3. **Billing Portalの日本語化・解約導線の設定確認**: Stripeダッシュボードの「顧客ポータル」設定で、表示言語・解約可否・キャンセルタイミングが、C4で規約に明記した内容（期間末解約・日割り返金なし）と一致しているか確認。
  4. **振込口座・本人確認（Stripe側のアカウント確認）**: Stripeダッシュボードの「アカウント」設定で、本番入金先口座の登録・本人確認(KYC)ステータスが完了しているか確認。未完了だと入金が止まる。
  5. **C5（インボイス対応）**: Tナンバー登録済みなら、このタイミングでStripeダッシュボードに登録。
  6. **テストデータの掃除**: 本番DBに残っているテスト事業所・テスト予約・テストMSWアカウント等を削除（今回文字化け確認で使われた「テスト病院」もここに含まれる）。
  7. **E1（Supabase Proプラン化）**: 今回「まだ無料のままでいい」と決定済み。長期間アクセスが空くと停止するリスクがあるため、ローンチ直前にPro化を再検討。
  - **未実施**: 上記はあくまで項目の洗い出し。実際の切替作業（live鍵の再作成等）はユーザーの指示があってから着手する。

---

## 🟣 D. セキュリティ・個人情報（医療隣接データ）

### [x] D1. 患者氏名・住所・行先をメール本文で外部送信 — 対応済み 2026-07-03
- **事象**: 全通知メールに患者フルネーム・乗車地住所・目的地が平文で入る（Resend=米国経由。将来LINEも）。要配慮個人情報に近い運用。
- **ユーザー判断**: 折衷案（患者氏名は残し、住所・目的地は削る）を採用。
- **対応内容**: `send-confirmation`(v15)・`send-request-received`(v15)・`send-cancellation`(v10)・`send-business-cancellation`(v3)・`send-reminder`(v18、1時間前リマインドのテンプレ)から`patient_address`・`destination`の行を削除し、「乗車地・目的地・備考などの詳細はアプリでご確認ください」という案内文に置き換えた。`send-reminder`のDBクエリからも不要になった`patient_address`/`destination`の取得自体を削除（データ最小化を取得段階でも徹底）。`send-rejection`はもともとこれらを含んでいなかったため変更不要。将来のLINE通知（F3）もこの最小化版テンプレを流用する想定。
- **検証**: 5つのEdge Functionを全てデプロイ済み。`curl`でsend-reminderを実叩きし、新フィールドを含む正常なJSONが返ることを確認。`grep`で`supabase/functions/`配下に`patient_address`/`destination`の参照が残っていないことを確認。実際にメールを受信して本文を目視確認することは未実施（Resendのメール到達確認はテスト予約を作る必要があるため）→ 人間チェックリストに追加。

### [x] D2. PWA の Service Worker が患者データをディスクにキャッシュ — 対応済み 2026-07-02
- **事象**: `vite.config.ts` の runtimeCaching に `supabase.co` NetworkFirst(5分) があり、認証付きRESTレスポンス（患者名入り）が CacheStorage に平文保存される。SW の scope は `/` なので**本番アプリ全体**が対象。病院の共用PCで残存・ログアウトでも消えない。
- **該当**: `vite.config.ts`、`src/contexts/AuthContext.tsx`
- **対応内容**: `vite.config.ts` の `supabase.co` runtimeCaching エントリを削除（NetworkOnly相当）。ビルド後の `dist/sw.js` から `supabase-api` キャッシュ名が消えたことを確認。あわせて `AuthContext.tsx` の `signOut()` に `caches.delete` を追加し、ログアウト時に既存のCacheStorageも掃除するようにした（共用PC対策の追加防御）。
- **検証**: `npm.cmd run build` 成功、`dist/sw.js` に `supabase-api` 文字列が含まれないことを確認。precacheエントリ数(56件)は変化なし＝静的アセットのオフライン動作に影響なし。実ブラウザでのオフライン動作確認は未実施 → 人間チェックリストに追加。

### [x] D3. 共用PCでのセッション永続 — 対応済み 2026-07-03
- **事象**: Supabase セッションが localStorage 永続、自動ログアウトなし。病院共用端末で放置ログインが起きうる。
- **ユーザー判断**: MSWロールだけ自動ログアウトを導入する方針を確認済み。
- **対応内容**: `supabase-js` の `auth.storage` をカスタムアダプタ（`src/lib/authStorage.ts`）に差し替え。ロールが`msw`と判明した時点（`AuthContext.tsx`の`loadUserMeta`）で、セッションを`localStorage`から`sessionStorage`へ移し、以後の書き込みも`sessionStorage`限定にする（`switchAuthToSessionOnly`）。これによりMSWはブラウザ/タブを閉じるとログイン情報が消える。business/adminロールは従来どおり`localStorage`永続のまま（`resetAuthStorageMode`で明示的に通常モードに戻す）。ログアウト時にもモードをリセット。
- **検証**: `npm.cmd run build` 成功。プレビューでコンソールエラーなし、ログイン画面が正常表示されること、初期状態で`localStorage`/`sessionStorage`に余計なキーが残っていないことを確認。実際にMSWアカウントでログイン→ブラウザを閉じて再度開いた際に再ログインが必要になることの実機確認は未実施（テスト用MSWアカウントの認証情報を保有していないため）→ 人間チェックリストに追加。

### [x] D4. 監査ログなし — 対応済み 2026-07-03
- **事象**: 誰がいつ承認/却下/キャンセルしたか記録がなく、紛争時に証跡がない。
- **対応内容**: `audit_log`（actor_id, action, reservation_id, detail jsonb, created_at）を追加。RLS有効・SELECTは管理者(`is_admin()`)のみ。書き込み専用ヘルパー`log_audit()`（SECURITY DEFINER、actor_idはauth.uid()から自動取得しなりすまし不可）を新設し、`approve_reservation`・`reject_reservation`・`complete_reservation`・`cancel_reservation_by_msw`の4RPC末尾に1行ずつ追加した。A5（RPC集約）は仕様判断待ちのため未着手だが、既存RPCへの追記だけで独立して対応可能だったため先行実施。
- **検証**: 実際にハコビテ事業所の予約を作成→`approve_reservation`を実行→`audit_log`に`action='approve_reservation'`の行が正しい`actor_id`・`reservation_id`・`detail`で記録されることを確認。確認後、テストデータ（予約・occupied_slot・audit_logの各行）は削除済み。閲覧用の管理画面UIはまだ無い（DBに記録が残るのみ）。

---

## 🔵 E. インフラ・運用

### [ ] E1. Supabase FREEプランのまま本番運用
- **事象**: ダッシュボードに FREE 表示（org: sakura-en-dev）。バックアップ7日・リソース制約・長期不活性時の停止リスク。
- **修正方針**: ローンチ前に Pro（$25/月）へ。ユーザーの決済作業。

### [x] E2. リポジトリとDBのドリフト（復旧不能リスク）— 対応済み 2026-07-02
- **事象**: (1) MCP `apply_migration` で当てたマイグレーション群（phone_digits, pending_reminder_sent＋approve修正, notification_channels, notification_recipients 等）が repo の `supabase/migrations/` に存在しない。(2) `admin-reject-business` のソースが repo に無い（デプロイ済みv4のみ。`mcp get_edge_function` で取得可能）。
- **対応内容**: `supabase_migrations.schema_migrations`（`statements`列）から本番DBに適用済みの全16マイグレーション＋A1対応時の1件（計17件）を復元し、`supabase/migrations/` にDB上のバージョン番号をファイル名として書き出し。`admin-reject-business/index.ts` を `get_edge_function` で取得し `supabase/functions/admin-reject-business/index.ts` として保存。あわせて、A1修正時に誤って実際のDBバージョン(`20260702124356`)と異なるファイル名(`20260702214409`)で保存していたのを修正（リネーム）。
- **今後の運用**: 以後「`apply_migration`／`deploy_edge_function` でデプロイしたら必ずrepoにも同じ内容を書く」を徹底する。

### [x] E3. デプロイ直後の ChunkLoadError 対策なし — 対応済み 2026-07-02
- **事象**: lazy import のチャンクハッシュがデプロイで変わり、滞在中ユーザーの画面遷移が白画面/読込失敗になりうる（PWAのautoUpdateは緩和するが保証なし）。
- **対応内容**: `src/App.tsx` に `lazyWithRetry` ヘルパーを追加し、全31箇所の `lazy(() => import(...))` を置換。import失敗時は `sessionStorage` のフラグで1回だけ `location.reload()` し、再読込後も失敗する場合はそのままエラーを投げる（無限リロード防止）。
- **検証**: `npm.cmd run build` 成功。プレビューでログインページ・`/manual`（別チャンク）とも正常表示、コンソールエラーなしを確認。実際のデプロイ切替中の動作（意図的に古いチャンクを404にしての確認）は未実施 → 人間チェックリストに追加。

### [ ] E4. バス係数1 — 現状確認済み・対応は見送り 2026-07-04
- **事象**: 管理者アカウント・開発環境・Vercel/Supabase/Stripe/Resend/ConoHa の認証情報が単一人・単一PC。
- **現状確認**: ログイン情報はChromeの保存機能＋Googleアカウント同期（PC故障時も復旧可）、Windowsログインパスワードも設定済み。一方でVercel/Supabase/Stripe/Resend/GitHub等の主要サービスに2段階認証(2FA)は未設定であることを確認。
- **ユーザー判断**: 今回は対応を見送り（スルー）。予備管理者の追加やパスワードマネージャ新規導入は不要と判断。2FA設定についても今回は着手しないことを確認済み。将来的にリスクが顕在化した場合に再検討する。

### [x] E5. 新規RPC作成時、`anon`に意図せずEXECUTE権限が付く（デフォルト権限の罠）— 発見・対応済み 2026-08-23
- **事象**: 個人利用者向けRPC `cancel_reservation_by_personal` を新規作成し、`revoke all on function ... from public; grant execute ... to authenticated, service_role;` を実行したにもかかわらず、作成直後に確認したところ `anon`（未ログイン）ロールにも EXECUTE 権限が付与されていた。本プロジェクトには関数作成時に `anon` へも自動でEXECUTEを付与する `ALTER DEFAULT PRIVILEGES` 相当の設定が入っており、`REVOKE ... FROM PUBLIC` はこの個別付与を剥がせないことが原因（`PUBLIC`経由の権限と、ロールへの直接付与は別物）。A5追補で発覚した `expire_reservation` の権限事故（authenticatedに誤って権限が付いていた）と根っこは同じ「作成時のデフォルト権限を見落とす」パターン。
- **範囲確認**: 既存の主要RPC（`approve_reservation` / `reject_reservation` / `complete_reservation` / `cancel_reservation_by_msw` / `cancel_reservation_by_business` / `expire_reservation`）は `anon` へのEXECUTEが付いていないことを`pg_proc.proacl`で確認済み。**今回発覚したのは新規作成時のみの問題**であり、既存RPC群は汚染されていない。
- **対応内容**: `revoke execute on function public.cancel_reservation_by_personal(uuid) from anon;` を追加で実行（migration: `supabase/migrations/20260823091635_personal_users_phase3_revoke_anon_execute.sql`）。`has_function_privilege('anon', ..., 'EXECUTE')` が `false` になったことを確認済み。
- **今後の運用**: **新しいRPC/SECURITY DEFINER関数を作成した直後は、`REVOKE ... FROM PUBLIC` だけで満足せず、必ず `select has_function_privilege('anon', 'public.<関数名>(<引数型>)', 'EXECUTE')` で `anon` に権限が付いていないか個別に確認すること。** `get_advisors(type: 'security')` の `anon_security_definer_function_executable` 警告も毎回チェックする。

---

## ⚪ F. UX・クレーム由来（既出「クレーム20選」の未対応要点）

### [x] F1. 承認待ち事業者のログイン時表示 — コードレビューで確認済み 2026-07-02
- **確認結果**: `src/components/ProtectedRoute.tsx` の `PendingApproval` コンポーネントが既に実装済み。未承認(`businessApproved=false`)のbusinessロールは `/business/calendar` 等どのページへ行っても「⏳ 承認待ちです」画面に置き換えられ、管理者が承認すると Supabase Realtime（`businesses`テーブルのUPDATE購読）で自動的に `window.location.reload()` して切り替わる。追加改修は不要と判断。
- **未実施**: 実際に未承認アカウントでログインしての目視確認（本番に未承認テストアカウントを作る必要があるため）→ 人間チェックリストに追加。

### [x] F2. 料金のオンボーディング説明不足 — 対応済み 2026-07-03
- **調査結果**: チェックアウト前画面（`src/pages/business/Billing.tsx`）は既に料金内訳・初回請求（当月半額/1か月分）の説明が実装済みだった。不足していたのは車両追加画面（`src/pages/business/Profile.tsx`）側で、車両を追加しても料金への影響が一切表示されないままStripeに自動反映（`sync-vehicle-billing`）されていた。
- **対応内容**: 料金定数（`DEFAULT_BASE_FEE`/`DEFAULT_PER_VEHICLE_FEE`/`FREE_VEHICLES`）を`Billing.tsx`のプライベート定数から`src/lib/constants.ts`に切り出して共有化。`Profile.tsx`の車両追加フォームに、稼働車両が2台（無料枠）以上のときだけ「この車両を追加すると3台目以降として月額¥1,650/台が加算されます（翌月分から請求）」という注意書きと「料金・契約」ページへのリンクを表示するようにした。フルの確認ダイアログ（クリックを一段階増やす）ではなく、通常操作を妨げないインライン警告を採用（無料枠内の1〜2台目追加時は注意書き自体を表示せず、操作感を変えない）。
- **検証**: `npm.cmd run build` 成功。プレビューでコンソールエラーなし確認。実ログインで実際に3台目を追加した際の表示・文言の見た目チェックは未実施 → 人間チェックリストに追加。

### [x] F3. LINE通知 — 自分のLINE連携まで対応済み 2026-07-14
- **対応内容**:
  - LINE公式アカウント「せとむすび」(@537bqcvu)をユーザー作業で作成。プロバイダー「せとむすび」で新規作成し、Messaging APIを有効化（利用規約同意はユーザー確認のうえ実施）。プライバシーポリシー/利用規約URLも登録済み。
  - あいさつメッセージは当初「せとむすび」「ハコビテ」「ふじ賃貸安否確認」の3アカウントすべてでオフにしたが、その後ユーザーからのフィードバックを受け「せとむすび」のみ再度オンにし、内容を「連携コードをこのトーク画面に送信してください」という案内文に差し替えた（連携操作の分かりやすさのため）。ハコビテ・ふじ賃貸安否確認はオフのまま。
  - 「せとむすび」で連携コード送信時にLINE標準の定型自動応答（「ただいまお問い合わせを受け付けておりません」等）が二重に返っていた原因が`応答メッセージ`機能（Webhookとは別の、LINE側のキーワード自動応答）だったと特定し、オフに変更。ハコビテ・ふじ賃貸安否確認の同設定は未確認・未変更（必要なら別途対応）。
  - `line-webhook`の返信文面を「せとむすびとのLINE連携が完了しました！🎉 以降、予約の申請・承認・キャンセルなどの通知がLINEにも届くようになります。」のように、何が届くか分かる温かみのある文面に変更（v3としてデプロイ）。
  - `LINE_CHANNEL_ACCESS_TOKEN`・`LINE_CHANNEL_SECRET`をSupabase Edge Function Secretsに登録済み（値はユーザー本人が入力。Claudeは値を扱っていない）。
  - `profiles.line_link_code`/`line_link_code_expires_at`を追加し、`generate_line_link_code()` RPC（SECURITY DEFINER、10分有効の6桁コード発行）を新設。
  - `line-webhook` Edge Functionを新規作成・デプロイ。`x-line-signature`をLINE_CHANNEL_SECRETでHMAC-SHA256検証し、友だちがコードをトーク送信すると該当profileの`line_user_id`を紐付け、`notify_line`をtrueにする。LINE本文はD1の最小化方針に沿って短い確認/エラーメッセージのみ返信。
  - Webhook URLをLINE側に登録し、LINE Developersコンソールの「検証」機能で署名検証が成功することを確認済み。
  - フロント: 共有コンポーネント`src/components/LineLinkCard.tsx`を新設し、事業所プロフィール(`business/Profile.tsx`)・病院プロフィール(`msw/HospitalProfile.tsx`)の両方に「通知設定」カードとして追加。コード発行→友だち追加案内→連携状況確認→通知ON/OFFトグル→連携解除、まで一通り実装。
  - **追補 2026-07-18（実装精査での改善。`line-webhook` v4としてデプロイ、本番とrepoの一致を照合済み）**: (1) コード以外の雑談・あいさつにも「コードが違うようです」と誤返信していたのを、メッセージ中に6文字の英数字コードが含まれる場合のみ反応するよう修正（コード以外は無応答＝応答メッセージ機能オフと整合）。(2) DB更新が失敗しても「連携完了」と返す可能性があったのを、更新エラー時は連携失敗の旨を返すよう修正。(3) ブロック(unfollow)で`notify_line`を自動オフ、再追加(follow)で自動オンにするハンドリングを追加（ブロック中の届かないPush送信を止め、再追加だけで通知が復帰する）。
  - **追補 2026-07-18（ユーザーが実際にMSWアカウントで仮予約を申請し、事業所へのLINE通知本文で発覚）**:
    - **件名の二重表示**: `notify`(通知配送層)の`sendLinePush`が、本文(`text`)に既に埋め込まれている「【せとむすび】〇〇」という見出し行に加えて、`subject`をさらに`【】`で囲んで前置していたため、LINEメッセージの先頭に見出しが二重に表示されていた（例:「【【せとむすび】新しい仮予約申請が届きました】」の直後に「【せとむすび】新しい仮予約申請が届きました」）。原因はLINE/メール共通の`dispatch`関数に、本文が既に自己完結した見出しを持つ設計であることを踏まえずsubjectを再度前置する処理が残っていたこと。`sendLinePush`をtextをそのまま送るよう修正（`notify` v7としてデプロイ・本番照合済み）。件名二重表示は全ての通知種別（予約確定・却下・キャンセル・リマインド等）に共通する構造上の問題だったため、これで一括解消。
    - **「仇予約」の文字化け**: `send-request-received`(新規予約申請の通知)の本番デプロイ済みコードだけ、A5対応時と同じ原因（過去デプロイ時の書き写しミス）で「仮予約」が「仇予約」に化けたまま残っていた。repoのファイル自体は正しかったため、そのままv18として再デプロイし、本番の中身を取得して「仮予約」に戻ったことを照合済み。
    - **自己点検で追加発見**: 上記`notify`修正のデプロイ作業中、Unicodeエスケープへの手動変換でさらに1箇所（「Bearerに付けて叩く」の「叩く」→「叛く」）を新規に文字化けさせてしまい、直後の本番照合で発見・v7再デプロイで是正した。手打ちでの文字起こしは今後も再発しうるため、Edge Functionのデプロイでは**デプロイ後に必ず`get_edge_function`で本番の中身を取得し、日本語文言をrepoと目視突合してから完了扱いにする**運用を徹底する（ハブのエラー辞書にも追記済み）。
- **検証**: `npm.cmd run build`成功。プレビューでログイン画面のコンソールエラーなしを確認。本番DBで`generate_line_link_code()`を実際に呼び出し、6桁コードが発行されDBに正しく保存されること・有効期限が未来に設定されることを確認（テストデータは削除済み）。LINE Developersコンソールの「検証」で200が返ることを確認。
- **未実施**: `notification_recipients`（組織の追加スタッフ管理UI）は今回のスコープ外。連携コード送信→「連携完了」返信まではユーザー本人のLINEで実地確認済み（2026-07-18時点）。予約の承認・キャンセル等で実際にLINE通知が届くことの確認は未実施 → 人間チェックリストに追加。

### [ ] F4. 深夜跨ぎ予約（23:00→翌1:00）非対応 — 対応しない方針で確定 2026-07-03
- 現状 start<end バリデーションで弾かれる。
- **ユーザー判断**: 対応しないことを確定。現状維持（実装不要）。需要が顕在化したら再度取り上げる。

---

## 🟤 G. 一般利用者への開放（GENERAL_USERS_PLAN.md フェーズ3）

### [x] G1. 個人利用者向けフロントエンド実装 — 実装・ブラウザ検証済み 2026-08-24
- **実装**: `/register/personal`（新規登録）、`/my/search`（事業所検索・予約申請）、`/my/reservations`（予約一覧・キャンセル）、`/my/profile`（マイページ）を新設。`/login` を利用者向けに、`/business/login` を事業者向けに分割。`business/Profile.tsx` に `accepts_personal_requests` トグルを追加。サイト全体のMSW限定表現を修正（詳細は `GENERAL_USERS_PLAN.md` 末尾のファイル一覧を参照）。
- **検証方法**: 開発サーバー（`npm.cmd run dev`、ローカルDBではなく本番Supabaseプロジェクト `lcuoeekhnmbhomcdbedi` に接続）を実際にブラウザで操作。
  1. `/register/personal` から実際にアカウント登録 → `auth.users.raw_user_meta_data->>'role'='personal'`、`profiles.role='personal'`、`hospitals`/`businesses` 行が作られないことをSQLで確認。
  2. メール確認は開発上省略するため `email_confirmed_at` をSQLで直接セット（実際の確認メールのリンク押下は未検証 → 上記G1の「未確認」参照）。
  3. `/login` からログイン → `role='personal'` で `/my/search` へ自動リダイレクトされること、ヘッダーに登録時の氏名（`user_metadata.full_name`）と「ご利用者」バッジが表示されることを確認。
  4. `/my/search` で検索 → 個人予約を受け付けている事業所が無い状態では「条件に合う事業所は見つかりませんでした」の空状態が正しく出ることを確認。
  5. 検証用に既存事業所（ハコビテ、`id=fd98f752-...`）の `accepts_personal_requests` を一時的に `true`、`subscription_status` を `trialing` にSQLで変更 → 再検索すると検索結果に表示されることを確認（画面のフィルタとRLSの両方が正しく連動していることの確認）。予約申請フォームに病棟・病室欄が無いこと、電話番号欄に登録時の電話番号が自動入力されることを確認。
  6. 実際に予約申請を送信 → `reservations.source='personal'`、`hospital_id=null`、`requester_user_id`=ログイン中のuser.idであることをSQLで確認。`/my/reservations` に一覧表示されることを確認。
  7. 予約詳細を開き「キャンセル」→確認ダイアログ→実行 → `cancel_reservation_by_personal` RPC が呼ばれ `status='cancelled'` になること、`occupied_slots` が解放されていることをSQLで確認。画面上も「過去の予約」タブへ移動することを確認。
  8. 検証終了後、事業所の `accepts_personal_requests`/`subscription_status` を元の値（`false`/`canceled`）に戻し、テスト用の予約・ユーザー（`auth.users`→`profiles`カスケード削除）を削除して本番データを検証前の状態に復元済み。
- **ビルド**: `npm.cmd run build` 成功（`tsc -b && vite build`、warningのみでエラーなし）。
- **未確認（人間による最終チェック待ちに反映済み）**: 事業所プロフィール画面のチェックボックスUIそのもののクリック確認（事業所アカウントのログイン情報が無いため未実施）、実際の確認メールのリンク経由での登録完了、個人予約が承認されたときの確定メール到達。

---

## ✅ 検証して「問題なし」を確認済み（誤警報の除去記録）

| 項目 | 結果 |
|---|---|
| MSWキャンセルのRLS | `cancel_reservation_by_msw` RPC 経由で正常（直接UPDATEではない） |
| billing_events の unique index | `billing_events_stripe_invoice_id_key` 等あり。invoice.paid の upsert は動く |
| auto-confirm-email / debug-from-email | 削除済み（Edge Functions一覧に不存在を確認） |
| RLS | 全13テーブルで有効。webhook_debug/webhook_processed_events はポリシー0＝クライアント完全遮断（安全） |
| notify の内部ガード | SERVICE_ROLE_KEY 以外は403（実叩き確認） |
| send-reminder cron | 毎時0分 pg_cron 稼働、実叩きで {reminded,expired,nudged} 正常 |

## ✅ 対応済み（2026-05-18〜07-02 のセッションで実装・デプロイ済み）

- 確定予約の事業者キャンセル→病院への通知（send-business-cancellation）
- リマインダーのタイムゾーンバグ（UTC→JST判定）
- 放置pending: 乗車時刻超過で自動失効＋MSW通知、3時間放置で事業者ナッジ（pending_reminder_sent列）
- 二重承認レース: approve_reservation に同一車両・同時間帯の確定重複チェック（reservation_conflict）※vehicle_id ありの場合のみ→null経路はA1/A2
- 電話番号の重複登録防止（businesses.phone_digits 生成列＋部分unique）
- メール確認フロー正常化（Resend SMTP、auto-confirm-email撤去）
- 通知ディスパッチ層 notify＋組織スタッフ配信土台（notification_recipients、宛先0件なので挙動不変）
- 全send-*のCORS＋差出人「せとむすび」統一
- デモ全面刷新（3ロール・占有時間方式・PWAオフライン対応）

---

## 推奨着手順

1. **A1 → A2**（ダブルブッキング穴の封鎖。コードのみで完結）
2. **E2**（migrations/関数ソースのrepo同期。事故る前に）→ **E1**（Pro化はユーザー決済）
3. **D2**（vite.config.ts のsupabaseキャッシュ除外。1行削除級）→ **E3**（lazyWithRetry）
4. **B1 → B2**（notification_log＋DBトリガ通知化）
5. **C3**（past_due猶予）→ **C1**（Codex再レビュー）
6. **F3**（LINE。ユーザー同席が必要な作業を含む）
- A4 / A5 / D1 / D3 は仕様判断が要るため、着手前にユーザー確認すること。

---

## H. 2026-12-02 再点検

本番の実データ・権限・定期処理・ログ・フロントを横断で再点検した結果。

- [x] **H1 本番切替で既存事業所が申込不能になる** — 既存2事業所がテストモードのStripe顧客IDを保持しており、本番キーに替えた瞬間 `No such customer` になる状態だった。`create-checkout-session` で顧客IDの存在を確かめ、無ければ作り直すよう修正（v21・コード照合済み）。 commit 21b8930
- [x] **H2 create_phone_reservation が未ログインで実行可能なまま** — 8/23 の対処は anon の個別付与だけ剥がし、PUBLIC 経由の付与が残っていた。PUBLIC と anon の両方から剥がした（anon=false / authenticated=true を確認）。関数内チェックで弾かれるため実害は無し。**教訓: 剥がすときは PUBLIC と anon の両方。** commit 21b8930
- [x] **H3 毎時リマインダーの成否が見えない** — pg_net の既定5秒で毎回打ち切られ、記録が全件「時間切れ」だった（関数自体は5〜9秒で200終了していた）。30秒に延長し、手動実行で `200` と処理結果が記録されることを確認。 commit 21b8930
- [ ] **H4 send-reminder が誰でも叩ける** — `verify_jwt:false` かつ関数内の認証チェックなし。各処理は送信済みフラグで重複を防いでいるが「読んでから書く」方式のため、同時に連打されると同じリマインダーが二重送信されうる（Resendの1日100通枠を消費する余地）。対策案: cron専用の合言葉をVaultと関数の秘密情報に置き、一致しない呼び出しを403で拒否。**秘密情報の保存が必要なため要承認。**
- [ ] **H5 キャンペーン期限の矛盾** — `CAMPAIGN_SIGNUP_DEADLINE_JST='2026-12-31'` のため、2027年1月以降の申込は無料期間なし（即時課金）に戻る。一方、コードのコメントと constants.ts は「1月申込 → 3月1日から課金」と書いており食い違っている。方針の決定待ち。
- [ ] **H6 運営者の事業所「ハコビテ」が検索に出ない** — 個別料金0円だが `subscription_status='canceled'` のまま。検索の表示条件を満たさない。請求画面で一度「申し込む」を押せば無料契約として有効化される。
- [ ] **H7（低）business/Profile.tsx の BoolRow** — 画面の描画のたびに部品が作り直される書き方（lint: static-components）。チェックボックスなので入力が消えることはないが、キーボード操作でフォーカスが外れる。
- [ ] **H8（低）Supabase の漏えいパスワード検知がオフ** — 有料プランの機能。Proプラン移行時に有効化する。
- メモ: 9月以降の新規登録・予約・問い合わせは0件、最後の通知送信は 2026-08-24。11月の稼働はまだ始まっていない状態。本番サイトのビルドは master と一致（index-BaGsVIop.js）。

### H. 追記（2026-12-02 初めての利用者向けの改善）

- [x] **H9 申込直前の重複チェックが別の空き車まで止めていた** — 事業所の全車両を見ていたため、2台持ちの事業所で1台に申込が入ると、もう1台が空いていても同じ時間帯に申し込めなかった。同じ車（＋車両未設定の古い予約）だけを見るよう修正（msw/Search・my/Search）。 commit 99bb79f
- [x] **H10 使い方ガイドの誤り** — 「空き枠を登録する」（実際は使えない時間＝稼働ブロックを登録）、対応エリア8市町（実際は全17市町）、MSWの状態名「却下」（実際は「非承認」）を修正。 commit 99bb79f
- [ ] **H11 ログイン後の画面は目視未確認** — 予約検索（時間の目安ボタン・乗り方の説明・料金空欄の表示・定休日の注意・完了画面の「このあとの流れ」）、予約一覧、事業所の車両編集・料金欄は、型チェックとビルドは通過済みだが、テスト用アカウントが無いため実際の画面では確認していない。個人の利用者アカウントで1件申し込み、事業所側で「歩ける方」をオンにした車が検索に出ることを確認すること。
- [x] **H12（廃止）既存車両の「歩ける方」対応は全てオフ** — 2026-12-02 オーナー判断で車ごとの設定自体を廃止し、歩ける方はどの車でも検索対象にした（commit 6d0de66、列は 20261202160000 で削除）。以下は当時の記述:  — 新しい項目は既定でオフ（勝手に対応可と表示しないため）。ハコビテの車2台も含め、事業所が「設定」→車両の「編集」でオンにするまで、歩ける方の検索には1件も出ない。
- [x] **H13（廃止）事業所一覧・お気に入り（病院・施設向け）に「歩ける方」の表示なし** — H12 の廃止により対象外。以下は当時の記述:  — この2画面は事業所単位の項目を表示しており、車両単位の新項目を出していない。検索結果・詳細には表示される。
- [ ] **H14 付き添いの人数は全車「未設定」** — 車ごとの「付き添いが乗れる人数」（vehicles.companion_capacity）を追加した（commit 6d0de66）。既存の車はすべて未設定のため、利用者には「事業所にご確認ください」と出て、人数による申込の制限もかからない。事業所が「設定」→車両の「編集」で入力する。
- [ ] **H15 付き添いの人数は乗り方によって変わりうる** — 今は車1台につき1つの数字。ストレッチャーを積むと座席が減る、のように乗り方で人数が変わる車がある場合は、乗り方ごとの人数が必要になる。運用してみて困るようなら検討。

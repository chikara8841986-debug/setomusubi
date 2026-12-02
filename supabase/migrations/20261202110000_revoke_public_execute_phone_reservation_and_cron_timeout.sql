-- 2026-12-02 再点検で発見した2件の修正。
--
-- (1) create_phone_reservation に未ログイン(anon)の実行権限が残っていた。
--     2026-08-23 の migration で anon からは剥がしたが、PUBLIC(=全ロール) への付与が
--     残っていたため、anon は PUBLIC 経由で引き続き実行できた（権限表示: "=X/postgres"）。
--     今後の教訓: このプロジェクトでは「anon から剥がす」と「PUBLIC から剥がす」の両方が必要。
--     関数内で auth.uid() に紐づく事業所が無ければ弾くため実害はないが、最小権限に揃える。
--     事業者(authenticated)には個別付与があるので、正規の電話予約登録には影響しない。
revoke execute on function public.create_phone_reservation(
  date, time without time zone, time without time zone,
  text, text, text, text, text, text, boolean, text, uuid
) from public, anon;

-- (2) 毎時のリマインダー呼び出しが pg_net の既定タイムアウト(5秒)で毎回打ち切られ、
--     実際には関数が200で正常終了しているのに、DB側の記録はすべて「時間切れ」になっていた。
--     これでは本当に失敗したときに気づけないため、待ち時間を30秒に延ばす。
select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'send-reminder-hourly'),
  command := $cmd$select net.http_post(
    url := 'https://lcuoeekhnmbhomcdbedi.supabase.co/functions/v1/send-reminder',
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );$cmd$
);

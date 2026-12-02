-- 「歩ける・杖（車の座席に座れる）」の乗り方を追加する。
--
-- これまでの乗り方は 車椅子 / リクライニング車椅子 / ストレッチャー の3つだけで、
-- 杖や付き添いがあれば座席に座れる方が選べる項目が無かった。
--
-- 既存データ・既存画面への影響:
--   - vehicles.accepts_ambulatory は既定 false。事業所が車両ごとに「対応する」をオンに
--     するまで、歩ける方の検索結果には出ない（勝手に「対応可」と表示しないため）。
--   - CHECK制約と電話予約RPCの許可リストに 'ambulatory' を足すだけ。既存の値はそのまま通る。

alter table public.vehicles
  add column if not exists accepts_ambulatory boolean not null default false;

comment on column public.vehicles.accepts_ambulatory is
  '歩ける方（杖や付き添いがあれば車の座席に座れる方）を乗せられるか';

alter table public.reservations drop constraint if exists reservations_equipment_check;
alter table public.reservations add constraint reservations_equipment_check
  check (equipment = any (array['ambulatory'::text, 'wheelchair'::text, 'reclining_wheelchair'::text, 'stretcher'::text]));

-- 電話予約RPCの許可リストを更新する。
-- 関数本体を手で書き写すと取り違えの危険があるため、現在の定義を取り出して
-- 該当の1行だけを置き換える。見つからなければ何も変えずに止める。
-- CREATE OR REPLACE なので、実行権限（authenticated のみ）はそのまま保たれる。
do $$
declare
  d text;
  old_list constant text := $q$p_equipment not in ('wheelchair','reclining_wheelchair','stretcher')$q$;
  new_list constant text := $q$p_equipment not in ('ambulatory','wheelchair','reclining_wheelchair','stretcher')$q$;
begin
  d := pg_get_functiondef(
    'public.create_phone_reservation(date,time,time,text,text,text,text,text,text,boolean,text,uuid)'::regprocedure
  );
  if position(old_list in d) = 0 then
    raise exception 'create_phone_reservation: 置き換え対象の行が見つかりません';
  end if;
  execute replace(d, old_list, new_list);
end
$$;

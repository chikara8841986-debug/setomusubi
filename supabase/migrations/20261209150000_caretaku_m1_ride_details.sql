-- ケアタク M1 補足: 予定の項目を、ハコビテの予約で使っている入力欄に合わせて補う（オーナー依頼 2026-12-09）
--
-- 追加する項目（他の事業所でも使える形にそろえる）:
--   依頼者      booker_type（本人/家族/病院のSW/ケアマネ/施設の職員/ほかの事業所/その他）と、所属・担当者名・連絡先
--   サービス    service_type（送迎/買い物代行/お手伝い支援/安否確認/その他）
--   場所        pickup_ward（お迎えの病棟・部屋）、waypoints（経由地）、round_trip（往復）
--   介助        care_level（乗降介助のみ/身体介護あり）、dest_escort（目的地での付き添い 不要/必要）
--   人数・貸出  companion_count（付き添いの人数）、equipment_rental（車椅子などの貸出）
--
-- 仕組みの変更: 送迎以外のサービスは車を使わないことがあるため、車（vehicle_id）を必須でなくす。
--   送迎（transport）のときは今までどおり車が必須（トリガーで確認）。
--   車が選ばれていない予定は、空き状況（occupied_slots）に反映しない。

alter table public.ct_rides
  add column if not exists booker_type      text not null default 'self'
    check (booker_type in ('self', 'family', 'msw', 'care_manager', 'facility', 'other_business', 'other')),
  add column if not exists booker_org       text check (booker_org is null or char_length(booker_org) <= 100),
  add column if not exists booker_name      text check (booker_name is null or char_length(booker_name) <= 60),
  add column if not exists booker_phone     text check (booker_phone is null or char_length(booker_phone) <= 30),
  add column if not exists service_type     text not null default 'transport'
    check (service_type in ('transport', 'shopping', 'assist', 'safety_check', 'other')),
  add column if not exists pickup_ward      text check (pickup_ward is null or char_length(pickup_ward) <= 100),
  add column if not exists waypoints        text check (waypoints is null or char_length(waypoints) <= 300),
  add column if not exists round_trip       boolean not null default false,
  add column if not exists care_level       text check (care_level is null or care_level in ('boarding', 'physical')),
  add column if not exists dest_escort      text check (dest_escort is null or dest_escort in ('none', 'escort')),
  add column if not exists companion_count  smallint not null default 0 check (companion_count between 0 and 9),
  add column if not exists equipment_rental boolean not null default false;

alter table public.ct_rides alter column vehicle_id drop not null;

comment on column public.ct_rides.booker_type is '依頼者: self 本人 / family 家族 / msw 病院のSW / care_manager ケアマネ / facility 施設の職員 / other_business ほかの事業所 / other その他';
comment on column public.ct_rides.service_type is 'サービス: transport 送迎 / shopping 買い物代行 / assist お手伝い支援 / safety_check 安否確認 / other その他';

-- 保存前の確認: 車の確認を「選ばれているときだけ」にし、送迎では車を必須にする
do $$
declare
  d text;
  old_check constant text := $q$  if not exists (select 1 from public.vehicles v where v.id = new.vehicle_id and v.business_id = new.business_id) then
    raise exception 'ct_invalid_vehicle';
  end if;$q$;
  new_check constant text := $q$  if new.vehicle_id is null then
    if new.service_type = 'transport' then
      raise exception 'ct_vehicle_required';
    end if;
  elsif not exists (select 1 from public.vehicles v where v.id = new.vehicle_id and v.business_id = new.business_id) then
    raise exception 'ct_invalid_vehicle';
  end if;$q$;
begin
  d := pg_get_functiondef('public.ct_rides_before_write()'::regprocedure);
  if position(old_check in d) = 0 then
    raise exception 'ct_rides_before_write: 置き換え対象が見つかりません';
  end if;
  execute replace(d, old_check, new_check);
end
$$;

-- 保存後: 車が選ばれている予定だけ空き状況に反映する
create or replace function public.ct_rides_sync_slot()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    delete from public.occupied_slots where ride_id = old.id;
  end if;

  if tg_op in ('INSERT', 'UPDATE') and new.status <> 'cancelled' and new.vehicle_id is not null then
    begin
      insert into public.occupied_slots (vehicle_id, date, start_time, end_time, ride_id)
      values (new.vehicle_id, new.ride_date, new.start_time, new.end_time, new.id);
    exception when exclusion_violation then
      raise exception 'ct_vehicle_busy';
    end;
  end if;

  return null;
end
$$;

revoke execute on function public.ct_rides_sync_slot() from public, anon;

-- ケアタク: オーナー依頼（2026-12-09）
-- 1) 送迎の予定は「乗り方（車椅子の要否など）」を必須にする。
--    車椅子の要否を間違えると大きなトラブルになるため、入れ忘れたまま保存できないようにする。
-- 2) サービス区分から「買い物代行」を外す（システムとして不要）。

alter table public.ct_rides drop constraint if exists ct_rides_service_type_check;
alter table public.ct_rides add constraint ct_rides_service_type_check
  check (service_type in ('transport', 'assist', 'safety_check', 'other'));

comment on column public.ct_rides.service_type is 'サービス: transport 送迎 / assist お手伝い支援 / safety_check 安否確認 / other その他';

create or replace function public.ct_rides_require_equipment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.service_type = 'transport' and new.status <> 'cancelled' and new.equipment is null then
    raise exception 'ct_equipment_required';
  end if;
  return new;
end
$$;

create trigger ct_rides_require_equipment
  before insert or update on public.ct_rides
  for each row execute function public.ct_rides_require_equipment();

revoke execute on function public.ct_rides_require_equipment() from public, anon;

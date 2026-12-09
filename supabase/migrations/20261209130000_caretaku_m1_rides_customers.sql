-- =====================================================================
-- ケアタク M1: 運行予定と利用者台帳
--
-- - ct_customers : 利用者台帳。予定を登録すると自動で追加される（選ぶ操作は不要。オーナー判断 2026-12-09）
-- - ct_rides     : 運行予定（誰を・いつ・どの車で・誰が運ぶか）
-- - 予定（取り消し以外）は、その車の occupied_slots（せとむすびの空き状況の元）に自動で反映する。
--   occupied_slots には「同じ車の時間は重ならない」制約があるため、
--   ケアタクの予定どうし・せとむすびの予約・手入力の稼働ブロックと、車の時間が重なる予定は登録できない。
-- - 同じドライバーの重なりは画面で注意を出すだけ（登録はできる）
-- - 予定の中身（利用者の名前など）は ct_rides にだけ置き、occupied_slots には時間だけを書く
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0) 自分のメンバーID（RLSで使う）
-- ---------------------------------------------------------------------
create or replace function public.ct_my_member_id(p_business_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select m.id from public.ct_members m
  where m.business_id = p_business_id and m.user_id = auth.uid() and m.active
$$;

-- 名前の比較用（全角・半角の空白を取り除く）
create or replace function public.ct_norm_name(p text)
returns text
language sql
immutable
as $$ select regexp_replace(coalesce(p, ''), '[[:space:]　]', '', 'g') $$;

-- 電話番号の比較用（数字だけにする）
create or replace function public.ct_norm_phone(p text)
returns text
language sql
immutable
as $$ select nullif(regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g'), '') $$;

-- ---------------------------------------------------------------------
-- 1) 利用者台帳
-- ---------------------------------------------------------------------
create table if not exists public.ct_customers (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  kana        text check (kana is null or char_length(kana) <= 60),
  phone       text check (phone is null or char_length(phone) <= 30),
  address     text check (address is null or char_length(address) <= 300),
  equipment   text check (equipment is null or equipment in ('ambulatory', 'wheelchair', 'reclining_wheelchair', 'stretcher')),
  notes       text check (notes is null or char_length(notes) <= 2000),
  active      boolean not null default true,
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists ct_customers_business_name_idx on public.ct_customers(business_id, name);
comment on table public.ct_customers is 'ケアタク: 利用者台帳（予定の登録時に自動追加）';

create trigger ct_customers_set_updated_at
  before update on public.ct_customers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 2) 運行予定
-- ---------------------------------------------------------------------
create table if not exists public.ct_rides (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid not null references public.businesses(id) on delete cascade,
  ride_date        date not null,
  start_time       time not null,
  end_time         time not null,
  vehicle_id       uuid not null references public.vehicles(id) on delete restrict,
  driver_member_id uuid references public.ct_members(id) on delete set null,
  customer_id      uuid references public.ct_customers(id) on delete set null,
  customer_name    text not null check (char_length(btrim(customer_name)) between 1 and 60),
  customer_phone   text check (customer_phone is null or char_length(customer_phone) <= 30),
  pickup           text check (pickup is null or char_length(pickup) <= 300),
  destination      text check (destination is null or char_length(destination) <= 300),
  equipment        text check (equipment is null or equipment in ('ambulatory', 'wheelchair', 'reclining_wheelchair', 'stretcher')),
  notes            text check (notes is null or char_length(notes) <= 2000),
  status           text not null default 'scheduled' check (status in ('scheduled', 'done', 'cancelled')),
  created_by       uuid default auth.uid() references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (start_time < end_time)
);
create index if not exists ct_rides_business_date_idx on public.ct_rides(business_id, ride_date);
create index if not exists ct_rides_driver_date_idx on public.ct_rides(driver_member_id, ride_date);
comment on table public.ct_rides is 'ケアタク: 運行予定。取り消し以外は occupied_slots に時間だけ反映する';

create trigger ct_rides_set_updated_at
  before update on public.ct_rides
  for each row execute function public.set_updated_at();

-- 空き状況の枠と予定を結びつける列（予定が消えたら枠も消える）
alter table public.occupied_slots
  add column if not exists ride_id uuid unique references public.ct_rides(id) on delete cascade;

-- ---------------------------------------------------------------------
-- 3) 予定を保存する前の確認と、利用者台帳への自動追加
-- ---------------------------------------------------------------------
create or replace function public.ct_rides_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer uuid;
begin
  if tg_op = 'UPDATE' and new.business_id <> old.business_id then
    raise exception 'ct_business_immutable';
  end if;

  if not exists (select 1 from public.vehicles v where v.id = new.vehicle_id and v.business_id = new.business_id) then
    raise exception 'ct_invalid_vehicle';
  end if;

  if new.driver_member_id is not null and not exists (
    select 1 from public.ct_members m where m.id = new.driver_member_id and m.business_id = new.business_id
  ) then
    raise exception 'ct_invalid_driver';
  end if;

  new.customer_name := btrim(new.customer_name);
  new.customer_phone := nullif(btrim(coalesce(new.customer_phone, '')), '');

  if new.customer_id is not null then
    if not exists (select 1 from public.ct_customers c where c.id = new.customer_id and c.business_id = new.business_id) then
      raise exception 'ct_invalid_customer';
    end if;
  else
    -- 台帳から同じ人を探す（名前の空白を無視して一致。電話番号がどちらにもあれば数字が一致すること）
    select c.id into v_customer
    from public.ct_customers c
    where c.business_id = new.business_id
      and c.active
      and public.ct_norm_name(c.name) = public.ct_norm_name(new.customer_name)
      and (
        public.ct_norm_phone(new.customer_phone) is null
        or public.ct_norm_phone(c.phone) is null
        or public.ct_norm_phone(c.phone) = public.ct_norm_phone(new.customer_phone)
      )
    order by c.created_at
    limit 1;

    if v_customer is null then
      insert into public.ct_customers (business_id, name, phone, address, equipment, created_by)
      values (new.business_id, new.customer_name, new.customer_phone, nullif(btrim(coalesce(new.pickup, '')), ''), new.equipment, auth.uid())
      returning id into v_customer;
    end if;

    new.customer_id := v_customer;
  end if;

  return new;
end
$$;

create trigger ct_rides_before_write
  before insert or update on public.ct_rides
  for each row execute function public.ct_rides_before_write();

-- ---------------------------------------------------------------------
-- 4) 予定を保存した後: 空き状況（occupied_slots）に反映
--    取り消し以外の予定は枠を持つ。車の時間が重なると制約で弾かれ、予定の保存ごと取り消される。
-- ---------------------------------------------------------------------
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

  if tg_op in ('INSERT', 'UPDATE') and new.status <> 'cancelled' then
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

create trigger ct_rides_sync_slot
  after insert or update or delete on public.ct_rides
  for each row execute function public.ct_rides_sync_slot();

-- ---------------------------------------------------------------------
-- 5) RLS
-- ---------------------------------------------------------------------
alter table public.ct_customers enable row level security;
alter table public.ct_rides enable row level security;

-- 利用者台帳: 従業員は全員見られる。登録・変更・削除は管理者と事務員（予定からの自動追加はトリガーが行う）
create policy ct_customers_select on public.ct_customers
  for select to authenticated
  using (public.ct_member_role(business_id) is not null);
create policy ct_customers_insert on public.ct_customers
  for insert to authenticated
  with check (public.ct_member_role(business_id) in ('admin', 'clerk'));
create policy ct_customers_update on public.ct_customers
  for update to authenticated
  using (public.ct_member_role(business_id) in ('admin', 'clerk'))
  with check (public.ct_member_role(business_id) in ('admin', 'clerk'));
create policy ct_customers_delete on public.ct_customers
  for delete to authenticated
  using (public.ct_member_role(business_id) in ('admin', 'clerk'));

-- 運行予定: 従業員は全員見られる。
-- 管理者・事務員は誰の予定でも登録・変更できる。ドライバーは自分が担当の予定だけ登録・変更できる。
create policy ct_rides_select on public.ct_rides
  for select to authenticated
  using (public.ct_member_role(business_id) is not null);
create policy ct_rides_insert on public.ct_rides
  for insert to authenticated
  with check (
    public.ct_member_role(business_id) in ('admin', 'clerk')
    or (public.ct_member_role(business_id) = 'driver' and driver_member_id = public.ct_my_member_id(business_id))
  );
create policy ct_rides_update on public.ct_rides
  for update to authenticated
  using (
    public.ct_member_role(business_id) in ('admin', 'clerk')
    or (public.ct_member_role(business_id) = 'driver' and driver_member_id = public.ct_my_member_id(business_id))
  )
  with check (
    public.ct_member_role(business_id) in ('admin', 'clerk')
    or (public.ct_member_role(business_id) = 'driver' and driver_member_id = public.ct_my_member_id(business_id))
  );
create policy ct_rides_delete on public.ct_rides
  for delete to authenticated
  using (public.ct_member_role(business_id) in ('admin', 'clerk'));

-- 車両: ケアタクだけを使う事業所はせとむすびの設定画面を使わないため、ケアタクの管理者も車両を管理できるようにする
-- （既存の「オーナーは全操作可」「ログイン者は閲覧可」はそのまま）
create policy vehicles_ct_admin_manage on public.vehicles
  for all to authenticated
  using (public.ct_member_role(business_id) = 'admin')
  with check (public.ct_member_role(business_id) = 'admin');

-- ---------------------------------------------------------------------
-- 6) 権限
-- ---------------------------------------------------------------------
revoke execute on function public.ct_my_member_id(uuid)    from public, anon;
revoke execute on function public.ct_rides_before_write()  from public, anon;
revoke execute on function public.ct_rides_sync_slot()     from public, anon;
grant execute on function public.ct_my_member_id(uuid)     to authenticated;

revoke all on public.ct_customers from anon;
revoke all on public.ct_rides from anon;

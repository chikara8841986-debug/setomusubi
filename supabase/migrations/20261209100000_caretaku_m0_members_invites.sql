-- =====================================================================
-- ケアタク M0: 事業所の従業員（メンバー）と招待の仕組み
--
-- ケアタク = 介護タクシー事業所向けの無料の業務管理アプリ（OPS_APP_PLAN.md）。
-- せとむすびと同じDBを使い、事業所（businesses）・車両（vehicles）を共有する。
-- ケアタク専用のテーブルには ct_ を付ける。
--
-- 役割（事業所の中）:
--   admin  管理者  … 全部見られる。従業員の招待・役割変更・設定ができる
--   clerk  事務員  … 予定・台帳・記録・売上を全部扱える。招待と設定はできない
--   driver ドライバー … 予定と台帳を見られる。売上は自分の運行分だけ（売上は後のマイルストーン）
--
-- 権限の考え方:
--   - 表への直接の書き込みは許さず、役割の確認をした関数（RPC）経由でのみ変更する。
--   - 新しい関数は ALTER DEFAULT PRIVILEGES で anon にも実行権限が付くため、
--     PUBLIC と anon の両方から必ず剥がす（2026-12-02 の教訓: 片方だけでは残る）。
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) ログインの役割に 'staff'（ケアタクの従業員）を追加
-- ---------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role = any (array['business'::text, 'msw'::text, 'admin'::text, 'personal'::text, 'staff'::text]));

-- 新規登録の受け付け役割に 'staff' を足す（本体を書き写さず、該当の1行だけ置き換える）。
-- staff は profiles を作るだけ。どの事業所に属するかは招待の受け入れ（ct_accept_invite）で決まる。
do $$
declare
  d text;
  old_list constant text := $q$if v_role not in ('business', 'msw', 'personal') then$q$;
  new_list constant text := $q$if v_role not in ('business', 'msw', 'personal', 'staff') then$q$;
begin
  d := pg_get_functiondef('public.handle_new_user_registration()'::regprocedure);
  if position(old_list in d) = 0 then
    raise exception 'handle_new_user_registration: 置き換え対象の行が見つかりません';
  end if;
  execute replace(d, old_list, new_list);
end
$$;

-- ---------------------------------------------------------------------
-- 2) 従業員（メンバー）
-- ---------------------------------------------------------------------
create table if not exists public.ct_members (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null check (role in ('admin', 'clerk', 'driver')),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 50),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (business_id, user_id)
);
create index if not exists ct_members_user_idx on public.ct_members(user_id);

comment on table public.ct_members is 'ケアタク: 事業所の従業員と役割（admin/clerk/driver）';

create trigger ct_members_set_updated_at
  before update on public.ct_members
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 3) 招待
-- ---------------------------------------------------------------------
create table if not exists public.ct_invites (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id) on delete cascade,
  role         text not null check (role in ('admin', 'clerk', 'driver')),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 50),
  token        text not null unique,
  created_by   uuid not null references auth.users(id) on delete cascade,
  expires_at   timestamptz not null default (now() + interval '7 days'),
  accepted_by  uuid references auth.users(id) on delete set null,
  accepted_at  timestamptz,
  revoked_at   timestamptz,
  created_at   timestamptz not null default now()
);
create index if not exists ct_invites_business_idx on public.ct_invites(business_id);

comment on table public.ct_invites is 'ケアタク: 従業員の招待リンク（7日で期限切れ・1回だけ使える）';

-- ---------------------------------------------------------------------
-- 4) 役割を調べる関数（RLSの中で使う。表のRLSを再帰させないため SECURITY DEFINER）
-- ---------------------------------------------------------------------
create or replace function public.ct_member_role(p_business_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select m.role
  from public.ct_members m
  where m.business_id = p_business_id
    and m.user_id = auth.uid()
    and m.active
$$;

comment on function public.ct_member_role(uuid) is 'ケアタク: ログイン中の人のその事業所での役割（所属していなければ NULL）';

-- ---------------------------------------------------------------------
-- 5) RLS
-- ---------------------------------------------------------------------
alter table public.ct_members enable row level security;
alter table public.ct_invites enable row level security;

-- 同じ事業所の従業員どうしは、名前と役割を見られる（予定の割り振りで必要）
create policy ct_members_select_same_business on public.ct_members
  for select to authenticated
  using (public.ct_member_role(business_id) is not null);

-- 招待の一覧は管理者だけ
create policy ct_invites_select_admin on public.ct_invites
  for select to authenticated
  using (public.ct_member_role(business_id) = 'admin');

-- 書き込みのポリシーは作らない（= 直接の insert/update/delete は全て拒否。RPC 経由のみ）

-- ---------------------------------------------------------------------
-- 6) 既存の事業所オーナーを管理者として登録＋今後の新規事業所も自動で登録
-- ---------------------------------------------------------------------
insert into public.ct_members (business_id, user_id, role, display_name)
select b.id,
       b.user_id,
       'admin',
       left(coalesce(nullif(btrim(u.raw_user_meta_data->>'full_name'), ''), '管理者'), 50)
from public.businesses b
join auth.users u on u.id = b.user_id
on conflict (business_id, user_id) do nothing;

create or replace function public.ct_add_owner_as_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.ct_members (business_id, user_id, role, display_name)
  values (new.id, new.user_id, 'admin', '管理者')
  on conflict (business_id, user_id) do nothing;
  return new;
end
$$;

create trigger ct_businesses_add_owner_as_admin
  after insert on public.businesses
  for each row execute function public.ct_add_owner_as_admin();

-- ---------------------------------------------------------------------
-- 7) RPC
-- ---------------------------------------------------------------------

-- 招待リンクを作る（管理者のみ）。戻り値は招待トークン。
create or replace function public.ct_create_invite(p_business_id uuid, p_role text, p_display_name text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token text;
begin
  if public.ct_member_role(p_business_id) is distinct from 'admin' then
    raise exception 'ct_not_admin';
  end if;
  if p_role not in ('admin', 'clerk', 'driver') then
    raise exception 'ct_invalid_role';
  end if;
  if char_length(btrim(coalesce(p_display_name, ''))) not between 1 and 50 then
    raise exception 'ct_invalid_name';
  end if;

  -- 推測できない長さのトークン（UUID 2つ分＝約244ビットの乱数）
  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

  insert into public.ct_invites (business_id, role, display_name, token, created_by)
  values (p_business_id, p_role, btrim(p_display_name), v_token, auth.uid());

  return v_token;
end
$$;

-- 招待の中身を見る（参加画面で「○○からの招待です」と出すため。ログイン前でも呼べる）。
-- トークンを知っている人にだけ、事業所名・役割・名前・有効かどうかを返す。
create or replace function public.ct_get_invite(p_token text)
returns table (business_name text, role text, display_name text, status text)
language sql
stable
security definer
set search_path = public
as $$
  select b.name,
         i.role,
         i.display_name,
         case
           when i.revoked_at is not null then 'revoked'
           when i.accepted_at is not null then 'used'
           when i.expires_at < now() then 'expired'
           else 'valid'
         end
  from public.ct_invites i
  join public.businesses b on b.id = i.business_id
  where i.token = p_token
$$;

-- 招待を受け入れる（ログイン済みの人）。戻り値は参加した事業所のID。
create or replace function public.ct_accept_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.ct_invites%rowtype;
begin
  if v_uid is null then
    raise exception 'ct_not_signed_in';
  end if;

  -- 同じ招待を同時に2回使われないよう、行をロックしてから確かめる
  select * into v_inv from public.ct_invites where token = p_token for update;
  if not found then raise exception 'ct_invite_not_found'; end if;
  if v_inv.revoked_at is not null then raise exception 'ct_invite_revoked'; end if;
  if v_inv.accepted_at is not null then raise exception 'ct_invite_used'; end if;
  if v_inv.expires_at < now() then raise exception 'ct_invite_expired'; end if;

  -- ログインの役割がまだ無い人（例: 将来のGoogleログイン）には staff を付ける
  insert into public.profiles (id, role) values (v_uid, 'staff')
  on conflict (id) do nothing;

  insert into public.ct_members (business_id, user_id, role, display_name)
  values (v_inv.business_id, v_uid, v_inv.role, v_inv.display_name)
  on conflict (business_id, user_id)
  do update set role = excluded.role, display_name = excluded.display_name, active = true;

  update public.ct_invites
     set accepted_by = v_uid, accepted_at = now()
   where id = v_inv.id;

  return v_inv.business_id;
end
$$;

-- 招待を取り消す（管理者のみ）
create or replace function public.ct_revoke_invite(p_invite_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_business uuid;
begin
  select business_id into v_business from public.ct_invites where id = p_invite_id;
  if v_business is null then raise exception 'ct_invite_not_found'; end if;
  if public.ct_member_role(v_business) is distinct from 'admin' then
    raise exception 'ct_not_admin';
  end if;
  update public.ct_invites set revoked_at = now()
   where id = p_invite_id and accepted_at is null and revoked_at is null;
end
$$;

-- 従業員の役割・名前・有効/無効を変える（管理者のみ）。
-- 事業所のオーナー（businesses.user_id）は、管理者から外したり無効にしたりできない（締め出し防止）。
create or replace function public.ct_update_member(
  p_member_id uuid,
  p_role text,
  p_display_name text,
  p_active boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_m public.ct_members%rowtype;
  v_owner uuid;
begin
  select * into v_m from public.ct_members where id = p_member_id;
  if not found then raise exception 'ct_member_not_found'; end if;
  if public.ct_member_role(v_m.business_id) is distinct from 'admin' then
    raise exception 'ct_not_admin';
  end if;
  if p_role not in ('admin', 'clerk', 'driver') then
    raise exception 'ct_invalid_role';
  end if;
  if char_length(btrim(coalesce(p_display_name, ''))) not between 1 and 50 then
    raise exception 'ct_invalid_name';
  end if;

  select user_id into v_owner from public.businesses where id = v_m.business_id;
  if v_m.user_id = v_owner and (p_role <> 'admin' or not p_active) then
    raise exception 'ct_cannot_demote_owner';
  end if;

  update public.ct_members
     set role = p_role, display_name = btrim(p_display_name), active = p_active
   where id = p_member_id;
end
$$;

-- ---------------------------------------------------------------------
-- 8) 実行権限（PUBLIC と anon の両方から剥がしてから、必要な相手にだけ付ける）
-- ---------------------------------------------------------------------
revoke execute on function public.ct_member_role(uuid)                     from public, anon;
-- トリガー関数は直接呼んでもエラーになるだけだが、念のため PUBLIC/anon からは剥がす
-- （authenticated は残す: 事業所登録の流れを止めないため）
revoke execute on function public.ct_add_owner_as_admin()                  from public, anon;
revoke execute on function public.ct_create_invite(uuid, text, text)       from public, anon;
revoke execute on function public.ct_get_invite(text)                      from public;
revoke execute on function public.ct_accept_invite(text)                   from public, anon;
revoke execute on function public.ct_revoke_invite(uuid)                   from public, anon;
revoke execute on function public.ct_update_member(uuid, text, text, boolean) from public, anon;

grant execute on function public.ct_member_role(uuid)                      to authenticated;
grant execute on function public.ct_create_invite(uuid, text, text)        to authenticated;
grant execute on function public.ct_get_invite(text)                       to anon, authenticated;
grant execute on function public.ct_accept_invite(text)                    to authenticated;
grant execute on function public.ct_revoke_invite(uuid)                    to authenticated;
grant execute on function public.ct_update_member(uuid, text, text, boolean) to authenticated;

-- 表の権限: 読むのは RLS の範囲だけ。書き込みは RPC 経由のみ。
revoke all on public.ct_members from anon;
revoke all on public.ct_invites from anon;
revoke insert, update, delete on public.ct_members from authenticated;
revoke insert, update, delete on public.ct_invites from authenticated;

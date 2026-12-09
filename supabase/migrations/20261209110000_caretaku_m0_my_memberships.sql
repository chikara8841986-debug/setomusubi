-- ケアタク M0 補足: 自分が所属する事業所の一覧（名前と自分の役割だけ）を返す。
-- 従業員（staff）は businesses 表を読めない（読めるのはオーナー・管理者・承認済みを検索する側のみ）。
-- 事業所の行をまるごと見せると課金関連の項目まで見えてしまうため、表の権限は広げず、
-- 必要な項目だけを返すこの関数を使う。
create or replace function public.ct_my_memberships()
returns table (member_id uuid, business_id uuid, business_name text, role text, display_name text)
language sql
stable
security definer
set search_path = public
as $$
  select m.id, m.business_id, b.name, m.role, m.display_name
  from public.ct_members m
  join public.businesses b on b.id = m.business_id
  where m.user_id = auth.uid()
    and m.active
  order by m.created_at
$$;

revoke execute on function public.ct_my_memberships() from public, anon;
grant execute on function public.ct_my_memberships() to authenticated;

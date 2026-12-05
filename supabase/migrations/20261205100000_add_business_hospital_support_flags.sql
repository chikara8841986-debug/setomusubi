-- 事業所が「病院でのサポート」をどこまでできるかを登録する。
-- いずれも既定 false（事業所が自分でオンにするまで「対応可」とは表示しない）。
alter table public.businesses
  add column if not exists escort_in_hospital  boolean not null default false,
  add column if not exists medicine_pickup     boolean not null default false,
  add column if not exists relay_consultation  boolean not null default false;

comment on column public.businesses.escort_in_hospital is '病院内の付き添い（受付・診察・会計など）ができるか';
comment on column public.businesses.medicine_pickup    is '処方箋の提出・薬の受け取りができるか';
comment on column public.businesses.relay_consultation is '医師の診察内容を、ご家族や施設などへ伝えられるか';

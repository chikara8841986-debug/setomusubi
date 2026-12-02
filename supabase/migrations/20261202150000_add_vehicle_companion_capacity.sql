-- 車ごとに「付き添いが何人乗れるか」を記録する。
-- 数えるのは、運転手と、車椅子・ストレッチャーなどで乗るご本人を除いた人数。
-- NULL = 未設定（利用者には「付き添いの人数は事業所にご確認ください」と案内し、申込は止めない）。
alter table public.vehicles
  add column if not exists companion_capacity smallint
  check (companion_capacity is null or companion_capacity between 0 and 9);

comment on column public.vehicles.companion_capacity is
  '付き添いが乗れる人数（運転手とご本人を除く）。NULLは未設定';

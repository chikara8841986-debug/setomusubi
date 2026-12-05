-- 表示名を「病院内の付き添い」から「目的地での付き添い」に変更（病院以外の外出先も含むため）。
-- 列名 escort_in_hospital は変えない（画面側の表示名だけを変える）。説明だけ実態に合わせる。
comment on column public.businesses.escort_in_hospital is
  '目的地での付き添い（病院の受付・診察・会計、買い物、役所の手続きなど）ができるか';

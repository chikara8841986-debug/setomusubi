-- 「歩ける方」の車ごと設定を廃止する（事業所オーナー判断 2026-12-02:
-- 歩ける方はどの介護タクシーにも乗れるのが当然のため）。
-- 利用者の検索の選択肢「歩ける・杖」と reservations.equipment='ambulatory' はそのまま残す。
-- 画面側（src/lib/equipment.ts）は、歩ける方はどの車でも対象として扱う。
alter table public.vehicles drop column if exists accepts_ambulatory;

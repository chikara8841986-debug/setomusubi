import type { Business } from '../types/database'

/**
 * 事業所の「病院でのサポート」。事業所単位の項目（車ごとではない）。
 * 設定画面・検索結果・事業所の詳細・事業所一覧など、全画面でこの定義を使う。
 *
 *   label  … 設定画面や詳細で使う正式な名前
 *   short  … 検索結果のバッジなど、狭い場所で使う短い名前
 *   detail … 設定画面で、何を指すかを補う一言
 */
export const HOSPITAL_SUPPORT_OPTIONS = [
  {
    key: 'escort_in_hospital',
    label: '病院内の付き添い',
    short: '院内付き添い',
    detail: '受付・診察・会計などに付き添う',
  },
  {
    key: 'medicine_pickup',
    label: '処方箋の提出・薬の受け取り',
    short: '薬の受け取り',
    detail: '薬局へ処方箋を出し、薬を受け取る',
  },
  {
    key: 'relay_consultation',
    label: '医師の診察内容の伝達',
    short: '診察内容の伝達',
    detail: '医師の説明を、ご家族や施設などへ伝える',
  },
] as const satisfies ReadonlyArray<{ key: keyof Business; label: string; short: string; detail: string }>

export type HospitalSupportKey = (typeof HOSPITAL_SUPPORT_OPTIONS)[number]['key']

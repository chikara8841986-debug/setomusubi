// 予定の選択肢（DB: ct_rides の各列）。ハコビテの予約で使っている入力欄を、他の事業所でも使える形にそろえたもの。

export type BookerType = 'self' | 'family' | 'msw' | 'care_manager' | 'facility' | 'other_business' | 'other'
export type ServiceType = 'transport' | 'shopping' | 'assist' | 'safety_check' | 'other'
export type CareLevel = 'boarding' | 'physical'
export type DestEscort = 'none' | 'escort'

export const BOOKER_TYPES: ReadonlyArray<{ value: BookerType; label: string }> = [
  { value: 'self', label: '本人' },
  { value: 'family', label: '家族' },
  { value: 'msw', label: '病院のSW' },
  { value: 'care_manager', label: 'ケアマネ' },
  { value: 'facility', label: '施設の職員' },
  { value: 'other_business', label: 'ほかの事業所' },
  { value: 'other', label: 'その他' },
]

export const SERVICE_TYPES: ReadonlyArray<{ value: ServiceType; label: string }> = [
  { value: 'transport', label: '介護タクシー（送迎）' },
  { value: 'shopping', label: '買い物代行' },
  { value: 'assist', label: 'お手伝い支援' },
  { value: 'safety_check', label: '安否確認' },
  { value: 'other', label: 'その他' },
]

export const CARE_LEVELS: ReadonlyArray<{ value: CareLevel; label: string }> = [
  { value: 'boarding', label: '乗り降りの介助のみ' },
  { value: 'physical', label: '身体介護あり' },
]

export const DEST_ESCORTS: ReadonlyArray<{ value: DestEscort; label: string }> = [
  { value: 'none', label: '不要（送迎のみ）' },
  { value: 'escort', label: '必要（院内・施設内の付き添い）' },
]

export function bookerLabel(v: string | null | undefined) {
  return BOOKER_TYPES.find((o) => o.value === v)?.label ?? ''
}
export function serviceLabel(v: string | null | undefined) {
  return SERVICE_TYPES.find((o) => o.value === v)?.label ?? ''
}

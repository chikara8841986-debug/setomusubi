// 乗り方（DB: ct_rides.equipment / ct_customers.equipment）
export type Equipment = 'ambulatory' | 'wheelchair' | 'reclining_wheelchair' | 'stretcher'

export const EQUIPMENT_OPTIONS: ReadonlyArray<{ value: Equipment; label: string; short: string }> = [
  { value: 'ambulatory', label: '歩ける・杖', short: '歩行' },
  { value: 'wheelchair', label: '車椅子', short: '車椅子' },
  { value: 'reclining_wheelchair', label: 'リクライニング車椅子', short: 'リクライニング' },
  { value: 'stretcher', label: 'ストレッチャー', short: 'ストレッチャー' },
]

export function equipmentLabel(value: string | null | undefined, short = false): string {
  const o = EQUIPMENT_OPTIONS.find((x) => x.value === value)
  if (!o) return ''
  return short ? o.short : o.label
}

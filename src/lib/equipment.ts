import type { Equipment, Vehicle } from '../types/database'

/**
 * 「乗り方」（＝どんな状態で車に乗るか）の選択肢。
 * 検索画面・予約一覧・事業所画面など、全画面でこの定義を使う。
 *
 * ⚠️ 通知メールの文言は Edge Function 側（supabase/functions/send-*）に同じ対応表がある。
 *    Deno から src/ を import できないため二重定義になっている。ここを変えたら、そちらも合わせること。
 */
export const EQUIPMENT_OPTIONS: ReadonlyArray<{
  value: Equipment
  label: string
  description: string
  vehicleField: VehicleCapabilityField
}> = [
  {
    value: 'ambulatory',
    label: '歩ける・杖',
    description: '杖や付き添いがあれば、車の座席に座れる',
    vehicleField: 'accepts_ambulatory',
  },
  {
    value: 'wheelchair',
    label: '車椅子',
    description: '車椅子に座ったまま乗る',
    vehicleField: 'has_wheelchair',
  },
  {
    value: 'reclining_wheelchair',
    label: 'リクライニング車椅子',
    description: '背もたれを倒した車椅子で乗る（体を起こしているのがつらい方）',
    vehicleField: 'has_reclining_wheelchair',
  },
  {
    value: 'stretcher',
    label: 'ストレッチャー',
    description: '寝たままの姿勢で乗る（起き上がれない方）',
    vehicleField: 'has_stretcher',
  },
]

export type VehicleCapabilityField =
  | 'accepts_ambulatory'
  | 'has_wheelchair'
  | 'has_reclining_wheelchair'
  | 'has_stretcher'

/** 画面表示用のラベル。未知の値はそのまま返す。 */
export function equipmentLabel(value: string | null | undefined): string {
  if (!value) return ''
  return EQUIPMENT_OPTIONS.find((o) => o.value === value)?.label ?? value
}

/** その乗り方に対応しているかを判定する、車両側の項目名。 */
export function equipmentVehicleField(value: Equipment): VehicleCapabilityField {
  return EQUIPMENT_OPTIONS.find((o) => o.value === value)?.vehicleField ?? 'has_wheelchair'
}

/** 車両がその乗り方に対応しているか。 */
export function vehicleSupports(vehicle: Pick<Vehicle, VehicleCapabilityField>, value: Equipment): boolean {
  return Boolean(vehicle[equipmentVehicleField(value)])
}

/** sessionStorage などから読んだ値が正しい乗り方か確かめる。 */
export function isEquipment(value: unknown): value is Equipment {
  return typeof value === 'string' && EQUIPMENT_OPTIONS.some((o) => o.value === value)
}

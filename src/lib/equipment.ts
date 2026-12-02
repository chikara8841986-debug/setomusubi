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
  /** その乗り方に対応しているかを表す車両側の項目。null = どの車でも乗れる（歩ける方） */
  vehicleField: VehicleCapabilityField | null
}> = [
  {
    // 歩ける方はどの介護タクシーにも乗れるため、車ごとの設定は持たない（事業所オーナー判断 2026-12-02）
    value: 'ambulatory',
    label: '歩ける・杖',
    description: '杖や付き添いがあれば、車の座席に座れる',
    vehicleField: null,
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
  | 'has_wheelchair'
  | 'has_reclining_wheelchair'
  | 'has_stretcher'

/** 画面表示用のラベル。未知の値はそのまま返す。 */
export function equipmentLabel(value: string | null | undefined): string {
  if (!value) return ''
  return EQUIPMENT_OPTIONS.find((o) => o.value === value)?.label ?? value
}

/** 車両がその乗り方に対応しているか。歩ける方はどの車でも乗れる。 */
export function vehicleSupports(vehicle: Pick<Vehicle, VehicleCapabilityField>, value: Equipment): boolean {
  const option = EQUIPMENT_OPTIONS.find((o) => o.value === value)
  if (!option) return false
  if (option.vehicleField === null) return true
  return Boolean(vehicle[option.vehicleField])
}

/**
 * 付き添いの人数に関する、空いている車の状況。
 *   max     … 人数が設定されている車のうち、いちばん多く乗れる人数（どれも未設定なら null）
 *   hasUnknown … 人数が未設定の車があるか（あれば人数で申込を止めない）
 */
export function companionCapacitySummary(vehicles: Array<Pick<Vehicle, 'companion_capacity'>>) {
  const known = vehicles.map((v) => v.companion_capacity).filter((c): c is number => c != null)
  return {
    max: known.length > 0 ? Math.max(...known) : null,
    hasUnknown: known.length < vehicles.length,
  }
}

/** 指定した人数の付き添いを乗せられる車か（未設定の車は「乗せられるかもしれない」として通す）。 */
export function vehicleFitsCompanions(vehicle: Pick<Vehicle, 'companion_capacity'>, companions: number): boolean {
  return vehicle.companion_capacity == null || vehicle.companion_capacity >= companions
}

/** sessionStorage などから読んだ値が正しい乗り方か確かめる。 */
export function isEquipment(value: unknown): value is Equipment {
  return typeof value === 'string' && EQUIPMENT_OPTIONS.some((o) => o.value === value)
}

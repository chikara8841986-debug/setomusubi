import { equipmentLabel } from '../lib/equipment'

// 乗り方（車椅子の要否など）を目立たせて表示する。
// 予定表と同じ色・同じ書き方にそろえる。
const TONE: Record<string, string> = {
  ambulatory: 'bg-slate-100 text-slate-800 border-slate-300',
  wheelchair: 'bg-blue-100 text-blue-900 border-blue-300',
  reclining_wheelchair: 'bg-violet-100 text-violet-900 border-violet-300',
  stretcher: 'bg-rose-100 text-rose-900 border-rose-300',
}

export default function EquipmentTag({
  equipment,
  rental,
  serviceType,
  size = 'md',
}: {
  equipment: string | null
  rental?: boolean
  serviceType?: string
  size?: 'sm' | 'md'
}) {
  const pad = size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2.5 py-1 text-sm'

  if (!equipment) {
    // 送迎以外（お手伝い支援など）は乗り方がなくてよい
    if (serviceType && serviceType !== 'transport') return null
    return <span className={`inline-flex items-center whitespace-nowrap rounded-md border border-amber-400 bg-amber-100 font-bold text-amber-900 ${pad}`}>車椅子 要確認</span>
  }

  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border font-bold ${TONE[equipment] ?? TONE.ambulatory} ${pad}`}>
      {/* 小さい表示（カレンダーの枠の中）では短い名前にして、切れないようにする */}
      {equipmentLabel(equipment, size === 'sm')}
      {rental && <span className="font-semibold">{size === 'sm' ? '・貸出' : '・貸出あり'}</span>}
    </span>
  )
}

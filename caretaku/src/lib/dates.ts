import { addDays, format, parseISO, startOfWeek } from 'date-fns'
import { ja } from 'date-fns/locale'

// 日付は「日本時間の暦の日付」を 'YYYY-MM-DD' の文字列で扱う（DB の date 型と同じ形）

export function todayJst(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

export function shiftDate(date: string, days: number): string {
  return format(addDays(parseISO(date), days), 'yyyy-MM-dd')
}

/** その日を含む週（月曜はじまり）の7日分 */
export function weekDates(date: string): string[] {
  const monday = startOfWeek(parseISO(date), { weekStartsOn: 1 })
  return Array.from({ length: 7 }, (_, i) => format(addDays(monday, i), 'yyyy-MM-dd'))
}

export function fmtDay(date: string, pattern = 'M月d日（E）'): string {
  return format(parseISO(date), pattern, { locale: ja })
}

/** 'HH:MM:SS' や 'HH:MM' を 'HH:MM' にそろえる */
export function hm(time: string | null | undefined): string {
  return (time ?? '').slice(0, 5)
}

export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + (m || 0)
}

export function fromMinutes(total: number): string {
  const t = Math.max(0, Math.min(23 * 60 + 55, total))
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

import { format, addMonths, startOfMonth, endOfMonth, eachDayOfInterval, getDay } from 'date-fns'

/**
 * 日付を YYYY-MM-DD 形式にフォーマット
 */
export function formatDate(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

/**
 * 時刻を HH:mm 形式にフォーマット
 */
export function formatTime(date: Date): string {
  return format(date, 'HH:mm')
}

/**
 * 日付と時刻文字列からDateオブジェクトを生成
 */
export function parseDateTime(dateStr: string, timeStr: string): Date {
  const [hours, minutes] = timeStr.split(':').map(Number)
  const date = new Date(dateStr)
  date.setHours(hours, minutes, 0, 0)
  return date
}

/**
 * 指定月の全日付を取得
 */
export function getDaysInMonth(year: number, month: number): Date[] {
  const start = startOfMonth(new Date(year, month - 1))
  const end = endOfMonth(new Date(year, month - 1))
  return eachDayOfInterval({ start, end })
}

/**
 * 曜日を取得 (0=日曜, 6=土曜)
 */
export function getDayOfWeek(date: Date): number {
  return getDay(date)
}

/**
 * ランダムなトークンを生成
 */
export function generateToken(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

import { prisma } from './prisma'
import { getDaysInMonth, getDayOfWeek, formatDate } from './utils'

/**
 * 固定シフトから指定月のシフトを自動生成
 */
export async function generateShiftsForMonth(year: number, month: number, userId?: string) {
  const days = getDaysInMonth(year, month)

  // 対象ユーザーの固定シフトを取得
  const recurringShifts = await prisma.recurringShift.findMany({
    where: {
      isActive: true,
      ...(userId && { userId })
    },
    include: {
      user: true
    }
  })

  const createdShifts = []

  for (const day of days) {
    const dayOfWeek = getDayOfWeek(day)

    // この曜日に固定シフトがあるユーザーを抽出
    const matchingShifts = recurringShifts.filter(rs => rs.dayOfWeek === dayOfWeek)

    for (const recurringShift of matchingShifts) {
      // 既にこの日のシフトが存在するかチェック
      const existingShift = await prisma.shift.findFirst({
        where: {
          userId: recurringShift.userId,
          date: day
        }
      })

      if (!existingShift) {
        // シフトを作成
        const shift = await prisma.shift.create({
          data: {
            userId: recurringShift.userId,
            date: day,
            startTime: recurringShift.startTime,
            endTime: recurringShift.endTime,
            status: 'DRAFT',
            recurringShiftId: recurringShift.id,
            note: recurringShift.note
          }
        })
        createdShifts.push(shift)
      }
    }
  }

  return createdShifts
}

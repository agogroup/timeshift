import { User, Shift, RecurringShift, Admin, ShiftStatus, Role } from '@prisma/client'

export type { User, Shift, RecurringShift, Admin, ShiftStatus, Role }

export interface ShiftWithUser extends Shift {
  user: User
}

export interface UserWithShifts extends User {
  shifts: Shift[]
  recurringShifts: RecurringShift[]
}

export interface RecurringShiftWithShifts extends RecurringShift {
  shifts: Shift[]
}

export const DAY_OF_WEEK_JP = ['日', '月', '火', '水', '木', '金', '土']

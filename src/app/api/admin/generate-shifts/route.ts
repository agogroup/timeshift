import { NextRequest, NextResponse } from 'next/server'
import { generateShiftsForMonth } from '@/lib/shiftGenerator'

// シフト一括生成
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { year, month, userId } = body

    if (!year || !month) {
      return NextResponse.json({ error: 'Year and month are required' }, { status: 400 })
    }

    const shifts = await generateShiftsForMonth(
      parseInt(year),
      parseInt(month),
      userId
    )

    return NextResponse.json({
      success: true,
      count: shifts.length,
      shifts
    })
  } catch (error) {
    console.error('Error generating shifts:', error)
    return NextResponse.json({ error: 'Failed to generate shifts' }, { status: 500 })
  }
}

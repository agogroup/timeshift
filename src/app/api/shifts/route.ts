import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// シフト一覧取得
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const userId = searchParams.get('userId')
  const year = searchParams.get('year')
  const month = searchParams.get('month')

  try {
    const where: any = {}

    if (userId) {
      where.userId = userId
    }

    if (year && month) {
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1)
      const endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59)

      where.date = {
        gte: startDate,
        lte: endDate
      }
    }

    const shifts = await prisma.shift.findMany({
      where,
      include: {
        user: true,
        recurringShift: true
      },
      orderBy: {
        date: 'asc'
      }
    })

    return NextResponse.json(shifts)
  } catch (error) {
    console.error('Error fetching shifts:', error)
    return NextResponse.json({ error: 'Failed to fetch shifts' }, { status: 500 })
  }
}

// シフト作成
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, date, startTime, endTime, note, recurringShiftId, isException } = body

    const shift = await prisma.shift.create({
      data: {
        userId,
        date: new Date(date),
        startTime,
        endTime,
        note,
        recurringShiftId,
        isException: isException || false,
        status: 'DRAFT'
      },
      include: {
        user: true,
        recurringShift: true
      }
    })

    return NextResponse.json(shift)
  } catch (error) {
    console.error('Error creating shift:', error)
    return NextResponse.json({ error: 'Failed to create shift' }, { status: 500 })
  }
}

// シフト更新
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, startTime, endTime, note, status, isException } = body

    const shift = await prisma.shift.update({
      where: { id },
      data: {
        ...(startTime && { startTime }),
        ...(endTime && { endTime }),
        ...(note !== undefined && { note }),
        ...(status && { status }),
        ...(isException !== undefined && { isException })
      },
      include: {
        user: true,
        recurringShift: true
      }
    })

    return NextResponse.json(shift)
  } catch (error) {
    console.error('Error updating shift:', error)
    return NextResponse.json({ error: 'Failed to update shift' }, { status: 500 })
  }
}

// シフト削除
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Shift ID is required' }, { status: 400 })
    }

    await prisma.shift.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting shift:', error)
    return NextResponse.json({ error: 'Failed to delete shift' }, { status: 500 })
  }
}

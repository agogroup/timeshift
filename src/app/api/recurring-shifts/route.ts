import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// 固定シフト一覧取得
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const userId = searchParams.get('userId')

  try {
    const where: any = {}

    if (userId) {
      where.userId = userId
    }

    const recurringShifts = await prisma.recurringShift.findMany({
      where,
      include: {
        user: true
      },
      orderBy: {
        dayOfWeek: 'asc'
      }
    })

    return NextResponse.json(recurringShifts)
  } catch (error) {
    console.error('Error fetching recurring shifts:', error)
    return NextResponse.json({ error: 'Failed to fetch recurring shifts' }, { status: 500 })
  }
}

// 固定シフト作成
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, dayOfWeek, startTime, endTime, note, isActive } = body

    const recurringShift = await prisma.recurringShift.create({
      data: {
        userId,
        dayOfWeek,
        startTime,
        endTime,
        note,
        isActive: isActive !== undefined ? isActive : true
      },
      include: {
        user: true
      }
    })

    return NextResponse.json(recurringShift)
  } catch (error) {
    console.error('Error creating recurring shift:', error)
    return NextResponse.json({ error: 'Failed to create recurring shift' }, { status: 500 })
  }
}

// 固定シフト更新
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, dayOfWeek, startTime, endTime, note, isActive } = body

    const recurringShift = await prisma.recurringShift.update({
      where: { id },
      data: {
        ...(dayOfWeek !== undefined && { dayOfWeek }),
        ...(startTime && { startTime }),
        ...(endTime && { endTime }),
        ...(note !== undefined && { note }),
        ...(isActive !== undefined && { isActive })
      },
      include: {
        user: true
      }
    })

    return NextResponse.json(recurringShift)
  } catch (error) {
    console.error('Error updating recurring shift:', error)
    return NextResponse.json({ error: 'Failed to update recurring shift' }, { status: 500 })
  }
}

// 固定シフト削除
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Recurring shift ID is required' }, { status: 400 })
    }

    await prisma.recurringShift.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting recurring shift:', error)
    return NextResponse.json({ error: 'Failed to delete recurring shift' }, { status: 500 })
  }
}

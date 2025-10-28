import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// ユーザー一覧取得
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const token = searchParams.get('token')

  try {
    if (token) {
      // トークンでユーザーを取得
      const user = await prisma.user.findUnique({
        where: { token },
        include: {
          shifts: {
            orderBy: { date: 'asc' }
          },
          recurringShifts: {
            orderBy: { dayOfWeek: 'asc' }
          }
        }
      })

      if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }

      return NextResponse.json(user)
    } else {
      // 全ユーザーを取得
      const users = await prisma.user.findMany({
        include: {
          shifts: true,
          recurringShifts: true
        },
        orderBy: {
          createdAt: 'asc'
        }
      })

      return NextResponse.json(users)
    }
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
  }
}

// ユーザー作成
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, token, role } = body

    const user = await prisma.user.create({
      data: {
        name,
        token,
        role: role || 'EMPLOYEE'
      }
    })

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error creating user:', error)
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
  }
}

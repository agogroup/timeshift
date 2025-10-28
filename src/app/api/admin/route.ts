import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// 管理者情報取得
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const token = searchParams.get('token')

  try {
    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 })
    }

    const admin = await prisma.admin.findUnique({
      where: { token }
    })

    if (!admin) {
      return NextResponse.json({ error: 'Admin not found' }, { status: 404 })
    }

    return NextResponse.json(admin)
  } catch (error) {
    console.error('Error fetching admin:', error)
    return NextResponse.json({ error: 'Failed to fetch admin' }, { status: 500 })
  }
}

// 管理者作成
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, token } = body

    const admin = await prisma.admin.create({
      data: {
        name,
        token
      }
    })

    return NextResponse.json(admin)
  } catch (error) {
    console.error('Error creating admin:', error)
    return NextResponse.json({ error: 'Failed to create admin' }, { status: 500 })
  }
}

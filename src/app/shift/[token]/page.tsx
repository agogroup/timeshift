'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { UserWithShifts, Shift } from '@/types'
import ShiftCalendar from '@/components/ShiftCalendar'
import Link from 'next/link'

export default function EmployeeShiftPage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string

  const [user, setUser] = useState<UserWithShifts | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1)

  useEffect(() => {
    fetchUser()
  }, [token])

  const fetchUser = async () => {
    try {
      const res = await fetch(`/api/users?token=${token}`)
      if (!res.ok) {
        throw new Error('User not found')
      }
      const data = await res.json()
      setUser(data)
    } catch (error) {
      console.error('Error fetching user:', error)
      alert('ユーザーが見つかりません')
    } finally {
      setLoading(false)
    }
  }

  const handleMonthChange = (year: number, month: number) => {
    setCurrentYear(year)
    setCurrentMonth(month)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">読み込み中...</div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-red-600">ユーザーが見つかりません</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">{user.name}さんのシフト</h1>
              <p className="text-gray-600 text-sm">トークン: {user.token}</p>
            </div>
            <Link
              href={`/shift/${token}/recurring`}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
            >
              固定シフト設定
            </Link>
          </div>
        </div>

        <ShiftCalendar
          userId={user.id}
          token={token}
          year={currentYear}
          month={currentMonth}
          onMonthChange={handleMonthChange}
        />
      </div>
    </div>
  )
}

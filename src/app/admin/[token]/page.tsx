'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Admin, UserWithShifts, Shift } from '@/types'
import AdminShiftTable from '@/components/AdminShiftTable'

export default function AdminPage() {
  const params = useParams()
  const token = params.token as string

  const [admin, setAdmin] = useState<Admin | null>(null)
  const [users, setUsers] = useState<UserWithShifts[]>([])
  const [shifts, setShifts] = useState<Shift[]>([])
  const [loading, setLoading] = useState(true)
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1)

  useEffect(() => {
    fetchAdmin()
  }, [token])

  useEffect(() => {
    if (admin) {
      fetchData()
    }
  }, [admin, currentYear, currentMonth])

  const fetchAdmin = async () => {
    try {
      const res = await fetch(`/api/admin?token=${token}`)
      if (!res.ok) throw new Error('Admin not found')
      const data = await res.json()
      setAdmin(data)
    } catch (error) {
      console.error('Error fetching admin:', error)
      alert('管理者が見つかりません')
    } finally {
      setLoading(false)
    }
  }

  const fetchData = async () => {
    try {
      // ユーザー一覧取得
      const usersRes = await fetch('/api/users')
      const usersData = await usersRes.json()
      setUsers(usersData)

      // シフト一覧取得
      const shiftsRes = await fetch(`/api/shifts?year=${currentYear}&month=${currentMonth}`)
      const shiftsData = await shiftsRes.json()
      setShifts(shiftsData)
    } catch (error) {
      console.error('Error fetching data:', error)
    }
  }

  const handleGenerateShifts = async () => {
    if (!confirm(`${currentYear}年${currentMonth}月のシフトを固定シフトから生成しますか？`)) {
      return
    }

    try {
      const res = await fetch('/api/admin/generate-shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: currentYear, month: currentMonth })
      })

      const data = await res.json()
      alert(`${data.count}件のシフトを生成しました`)
      fetchData()
    } catch (error) {
      console.error('Error generating shifts:', error)
      alert('シフト生成に失敗しました')
    }
  }

  const handleConfirmShifts = async () => {
    if (!confirm(`${currentYear}年${currentMonth}月のシフトを確定しますか？`)) {
      return
    }

    try {
      // 該当月の全シフトを確定状態に更新
      const updatePromises = shifts
        .filter(shift => shift.status !== 'CONFIRMED')
        .map(shift =>
          fetch('/api/shifts', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: shift.id, status: 'CONFIRMED' })
          })
        )

      await Promise.all(updatePromises)
      alert('シフトを確定しました')
      fetchData()
    } catch (error) {
      console.error('Error confirming shifts:', error)
      alert('シフト確定に失敗しました')
    }
  }

  const handleMonthChange = (delta: number) => {
    let newMonth = currentMonth + delta
    let newYear = currentYear

    if (newMonth > 12) {
      newMonth = 1
      newYear++
    } else if (newMonth < 1) {
      newMonth = 12
      newYear--
    }

    setCurrentYear(newYear)
    setCurrentMonth(newMonth)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">読み込み中...</div>
      </div>
    )
  }

  if (!admin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-red-600">管理者が見つかりません</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">管理者ダッシュボード</h1>
          <p className="text-gray-600">管理者: {admin.name}</p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => handleMonthChange(-1)}
                className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300 transition"
              >
                ← 前月
              </button>
              <h2 className="text-xl font-semibold">
                {currentYear}年 {currentMonth}月
              </h2>
              <button
                onClick={() => handleMonthChange(1)}
                className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300 transition"
              >
                次月 →
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleGenerateShifts}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
              >
                固定シフトから生成
              </button>
              <button
                onClick={handleConfirmShifts}
                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition"
              >
                シフトを確定
              </button>
            </div>
          </div>
        </div>

        <AdminShiftTable
          users={users}
          shifts={shifts}
          year={currentYear}
          month={currentMonth}
          onUpdate={fetchData}
        />
      </div>
    </div>
  )
}

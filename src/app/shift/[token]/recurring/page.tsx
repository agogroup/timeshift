'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { UserWithShifts, RecurringShift } from '@/types'
import { DAY_OF_WEEK_JP } from '@/types'
import Link from 'next/link'

export default function RecurringShiftPage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string

  const [user, setUser] = useState<UserWithShifts | null>(null)
  const [recurringShifts, setRecurringShifts] = useState<RecurringShift[]>([])
  const [loading, setLoading] = useState(true)

  // 各曜日の固定シフト入力フォーム
  const [weeklyShifts, setWeeklyShifts] = useState<{
    [key: number]: { startTime: string; endTime: string; isActive: boolean; id?: string }
  }>({})

  useEffect(() => {
    fetchUser()
  }, [token])

  const fetchUser = async () => {
    try {
      const res = await fetch(`/api/users?token=${token}`)
      if (!res.ok) throw new Error('User not found')
      const data = await res.json()
      setUser(data)

      // 既存の固定シフトを取得
      const shiftsRes = await fetch(`/api/recurring-shifts?userId=${data.id}`)
      const shiftsData = await shiftsRes.json()
      setRecurringShifts(shiftsData)

      // フォームに既存データをセット
      const formData: any = {}
      shiftsData.forEach((shift: RecurringShift) => {
        formData[shift.dayOfWeek] = {
          startTime: shift.startTime,
          endTime: shift.endTime,
          isActive: shift.isActive,
          id: shift.id
        }
      })
      setWeeklyShifts(formData)
    } catch (error) {
      console.error('Error fetching user:', error)
      alert('ユーザーが見つかりません')
    } finally {
      setLoading(false)
    }
  }

  const handleShiftChange = (dayOfWeek: number, field: 'startTime' | 'endTime' | 'isActive', value: string | boolean) => {
    setWeeklyShifts(prev => ({
      ...prev,
      [dayOfWeek]: {
        ...prev[dayOfWeek],
        [field]: value
      }
    }))
  }

  const handleSave = async () => {
    if (!user) return

    try {
      for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
        const shift = weeklyShifts[dayOfWeek]

        if (shift && shift.startTime && shift.endTime) {
          if (shift.id) {
            // 更新
            await fetch('/api/recurring-shifts', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: shift.id,
                startTime: shift.startTime,
                endTime: shift.endTime,
                isActive: shift.isActive
              })
            })
          } else {
            // 新規作成
            await fetch('/api/recurring-shifts', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId: user.id,
                dayOfWeek,
                startTime: shift.startTime,
                endTime: shift.endTime,
                isActive: shift.isActive
              })
            })
          }
        } else if (shift && shift.id && (!shift.startTime || !shift.endTime)) {
          // 削除
          await fetch(`/api/recurring-shifts?id=${shift.id}`, {
            method: 'DELETE'
          })
        }
      }

      alert('固定シフトを保存しました')
      router.push(`/shift/${token}`)
    } catch (error) {
      console.error('Error saving recurring shifts:', error)
      alert('保存に失敗しました')
    }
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
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h1 className="text-2xl font-bold text-gray-800">固定シフト設定</h1>
              <Link
                href={`/shift/${token}`}
                className="text-blue-600 hover:underline"
              >
                ← シフト一覧に戻る
              </Link>
            </div>
            <p className="text-gray-600">毎週同じ曜日・時間に勤務する場合は、ここで設定できます</p>
          </div>

          <div className="space-y-4">
            {[0, 1, 2, 3, 4, 5, 6].map(dayOfWeek => {
              const shift = weeklyShifts[dayOfWeek] || { startTime: '', endTime: '', isActive: true }
              return (
                <div key={dayOfWeek} className="flex items-center gap-4 p-4 border rounded-lg">
                  <div className="w-16 font-semibold text-gray-700">
                    {DAY_OF_WEEK_JP[dayOfWeek]}曜日
                  </div>
                  <input
                    type="time"
                    value={shift.startTime}
                    onChange={(e) => handleShiftChange(dayOfWeek, 'startTime', e.target.value)}
                    className="border rounded px-3 py-2"
                  />
                  <span className="text-gray-600">-</span>
                  <input
                    type="time"
                    value={shift.endTime}
                    onChange={(e) => handleShiftChange(dayOfWeek, 'endTime', e.target.value)}
                    className="border rounded px-3 py-2"
                  />
                  <label className="flex items-center gap-2 ml-4">
                    <input
                      type="checkbox"
                      checked={shift.isActive}
                      onChange={(e) => handleShiftChange(dayOfWeek, 'isActive', e.target.checked)}
                      className="w-4 h-4"
                    />
                    <span className="text-sm text-gray-600">有効</span>
                  </label>
                </div>
              )
            })}
          </div>

          <div className="mt-8 flex gap-4">
            <button
              onClick={handleSave}
              className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
            >
              保存する
            </button>
            <Link
              href={`/shift/${token}`}
              className="flex-1 bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300 transition font-semibold text-center"
            >
              キャンセル
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

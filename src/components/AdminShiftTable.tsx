'use client'

import { useState } from 'react'
import { UserWithShifts, Shift } from '@/types'
import { getDaysInMonth, formatDate } from '@/lib/utils'

interface AdminShiftTableProps {
  users: UserWithShifts[]
  shifts: Shift[]
  year: number
  month: number
  onUpdate: () => void
}

export default function AdminShiftTable({ users, shifts, year, month, onUpdate }: AdminShiftTableProps) {
  const [editingShift, setEditingShift] = useState<string | null>(null)
  const [editStartTime, setEditStartTime] = useState('')
  const [editEndTime, setEditEndTime] = useState('')

  const days = getDaysInMonth(year, month)
  const shiftsMap = new Map<string, Shift>()

  shifts.forEach(shift => {
    const key = `${shift.userId}-${formatDate(new Date(shift.date))}`
    shiftsMap.set(key, shift)
  })

  const handleEditStart = (shift: Shift) => {
    setEditingShift(shift.id)
    setEditStartTime(shift.startTime)
    setEditEndTime(shift.endTime)
  }

  const handleSaveEdit = async (shiftId: string) => {
    try {
      await fetch('/api/shifts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: shiftId,
          startTime: editStartTime,
          endTime: editEndTime
        })
      })
      setEditingShift(null)
      onUpdate()
    } catch (error) {
      console.error('Error updating shift:', error)
      alert('更新に失敗しました')
    }
  }

  const handleDeleteShift = async (shiftId: string) => {
    if (!confirm('このシフトを削除しますか？')) return

    try {
      await fetch(`/api/shifts?id=${shiftId}`, {
        method: 'DELETE'
      })
      onUpdate()
    } catch (error) {
      console.error('Error deleting shift:', error)
      alert('削除に失敗しました')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">下書き</span>
      case 'SUBMITTED':
        return <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-1 rounded">提出済</span>
      case 'CONFIRMED':
        return <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded">確定</span>
      default:
        return null
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className="border p-2 bg-gray-100 sticky left-0 z-10">従業員</th>
            {days.map(day => (
              <th key={formatDate(day)} className="border p-2 bg-gray-100 min-w-32">
                {day.getDate()}日
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {users.map(user => (
            <tr key={user.id}>
              <td className="border p-2 font-semibold sticky left-0 bg-white z-10">
                {user.name}
              </td>
              {days.map(day => {
                const key = `${user.id}-${formatDate(day)}`
                const shift = shiftsMap.get(key)

                return (
                  <td key={formatDate(day)} className="border p-2">
                    {shift ? (
                      <div className="space-y-1">
                        {editingShift === shift.id ? (
                          <div className="space-y-1">
                            <input
                              type="time"
                              value={editStartTime}
                              onChange={(e) => setEditStartTime(e.target.value)}
                              className="w-full border rounded px-1 py-1 text-sm"
                            />
                            <input
                              type="time"
                              value={editEndTime}
                              onChange={(e) => setEditEndTime(e.target.value)}
                              className="w-full border rounded px-1 py-1 text-sm"
                            />
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleSaveEdit(shift.id)}
                                className="flex-1 bg-blue-600 text-white text-xs px-2 py-1 rounded hover:bg-blue-700"
                              >
                                保存
                              </button>
                              <button
                                onClick={() => setEditingShift(null)}
                                className="bg-gray-300 text-xs px-2 py-1 rounded hover:bg-gray-400"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {shift.isException ? (
                              <div className="text-center text-red-600 font-bold">休み</div>
                            ) : (
                              <>
                                <div className="text-sm">
                                  {shift.startTime} - {shift.endTime}
                                </div>
                                {shift.recurringShiftId && (
                                  <div className="text-xs text-blue-600">固定</div>
                                )}
                              </>
                            )}
                            <div className="flex justify-between items-center">
                              {getStatusBadge(shift.status)}
                            </div>
                            {shift.status !== 'CONFIRMED' && (
                              <div className="flex gap-1 mt-1">
                                <button
                                  onClick={() => handleEditStart(shift)}
                                  className="flex-1 bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded hover:bg-blue-200"
                                >
                                  編集
                                </button>
                                <button
                                  onClick={() => handleDeleteShift(shift.id)}
                                  className="bg-red-100 text-red-700 text-xs px-2 py-1 rounded hover:bg-red-200"
                                >
                                  削除
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="text-center text-gray-400 text-sm">-</div>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

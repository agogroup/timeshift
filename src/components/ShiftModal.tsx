'use client'

import { useState, useEffect } from 'react'
import { Shift } from '@/types'
import { formatDate } from '@/lib/utils'

interface ShiftModalProps {
  userId: string
  date: Date
  existingShift?: Shift
  onClose: () => void
}

export default function ShiftModal({ userId, date, existingShift, onClose }: ShiftModalProps) {
  const [startTime, setStartTime] = useState(existingShift?.startTime || '09:00')
  const [endTime, setEndTime] = useState(existingShift?.endTime || '17:00')
  const [note, setNote] = useState(existingShift?.note || '')
  const [isException, setIsException] = useState(existingShift?.isException || false)
  const [loading, setLoading] = useState(false)

  const isConfirmed = existingShift?.status === 'CONFIRMED'

  const handleSave = async () => {
    setLoading(true)
    try {
      if (existingShift) {
        // 更新
        await fetch('/api/shifts', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: existingShift.id,
            startTime: isException ? existingShift.startTime : startTime,
            endTime: isException ? existingShift.endTime : endTime,
            note,
            isException,
            status: 'SUBMITTED'
          })
        })
      } else {
        // 新規作成
        await fetch('/api/shifts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            date: formatDate(date),
            startTime,
            endTime,
            note,
            isException,
            status: 'SUBMITTED'
          })
        })
      }
      onClose()
    } catch (error) {
      console.error('Error saving shift:', error)
      alert('保存に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!existingShift) return
    if (!confirm('このシフトを削除しますか？')) return

    setLoading(true)
    try {
      await fetch(`/api/shifts?id=${existingShift.id}`, {
        method: 'DELETE'
      })
      onClose()
    } catch (error) {
      console.error('Error deleting shift:', error)
      alert('削除に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold mb-4">
          {formatDate(date)} のシフト
        </h2>

        {isConfirmed && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded mb-4">
            このシフトは確定済みです
          </div>
        )}

        <div className="space-y-4">
          {existingShift?.recurringShiftId && (
            <div className="text-sm text-blue-600 bg-blue-50 p-2 rounded">
              ※ 固定シフトから生成されたシフトです
            </div>
          )}

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isException}
              onChange={(e) => setIsException(e.target.checked)}
              disabled={isConfirmed}
              className="w-4 h-4"
            />
            <span>この日は休み</span>
          </label>

          {!isException && (
            <>
              <div>
                <label className="block text-sm font-semibold mb-1">開始時刻</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  disabled={isConfirmed}
                  className="w-full border rounded px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">終了時刻</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  disabled={isConfirmed}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-semibold mb-1">メモ</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={isConfirmed}
              className="w-full border rounded px-3 py-2"
              rows={3}
            />
          </div>
        </div>

        <div className="mt-6 flex gap-2">
          {!isConfirmed && (
            <>
              <button
                onClick={handleSave}
                disabled={loading}
                className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition disabled:bg-gray-400"
              >
                {loading ? '保存中...' : '保存'}
              </button>
              {existingShift && (
                <button
                  onClick={handleDelete}
                  disabled={loading}
                  className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition disabled:bg-gray-400"
                >
                  削除
                </button>
              )}
            </>
          )}
          <button
            onClick={onClose}
            className="bg-gray-200 text-gray-700 px-4 py-2 rounded hover:bg-gray-300 transition"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  )
}

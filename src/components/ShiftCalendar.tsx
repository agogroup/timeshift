'use client'

import { useEffect, useState } from 'react'
import { Shift } from '@/types'
import { getDaysInMonth, getDayOfWeek, formatDate } from '@/lib/utils'
import { DAY_OF_WEEK_JP } from '@/types'
import ShiftModal from './ShiftModal'

interface ShiftCalendarProps {
  userId: string
  token: string
  year: number
  month: number
  onMonthChange: (year: number, month: number) => void
}

export default function ShiftCalendar({ userId, token, year, month, onMonthChange }: ShiftCalendarProps) {
  const [shifts, setShifts] = useState<Shift[]>([])
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    fetchShifts()
  }, [userId, year, month])

  const fetchShifts = async () => {
    try {
      const res = await fetch(`/api/shifts?userId=${userId}&year=${year}&month=${month}`)
      const data = await res.json()
      setShifts(data)
    } catch (error) {
      console.error('Error fetching shifts:', error)
    }
  }

  const handleMonthChange = (delta: number) => {
    let newMonth = month + delta
    let newYear = year

    if (newMonth > 12) {
      newMonth = 1
      newYear++
    } else if (newMonth < 1) {
      newMonth = 12
      newYear--
    }

    onMonthChange(newYear, newMonth)
  }

  const handleDateClick = (date: Date) => {
    setSelectedDate(date)
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setSelectedDate(null)
    fetchShifts()
  }

  const days = getDaysInMonth(year, month)
  const shiftsMap = new Map<string, Shift>(
    shifts.map(shift => [formatDate(new Date(shift.date)), shift])
  )

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <button
          onClick={() => handleMonthChange(-1)}
          className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300 transition"
        >
          ← 前月
        </button>
        <h2 className="text-2xl font-bold text-gray-800">
          {year}年 {month}月
        </h2>
        <button
          onClick={() => handleMonthChange(1)}
          className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300 transition"
        >
          次月 →
        </button>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {DAY_OF_WEEK_JP.map((day, index) => (
          <div
            key={index}
            className={`text-center font-semibold p-2 ${
              index === 0 ? 'text-red-600' : index === 6 ? 'text-blue-600' : 'text-gray-700'
            }`}
          >
            {day}
          </div>
        ))}

        {days.map(day => {
          const dateStr = formatDate(day)
          const shift = shiftsMap.get(dateStr)
          const dayOfWeek = getDayOfWeek(day)
          const isToday = formatDate(new Date()) === dateStr

          return (
            <div
              key={dateStr}
              onClick={() => handleDateClick(day)}
              className={`
                min-h-24 p-2 border rounded cursor-pointer transition
                ${isToday ? 'border-blue-500 border-2' : 'border-gray-200'}
                ${dayOfWeek === 0 ? 'bg-red-50' : dayOfWeek === 6 ? 'bg-blue-50' : 'bg-white'}
                hover:border-blue-400 hover:shadow-md
              `}
            >
              <div className={`text-sm font-semibold mb-1 ${
                dayOfWeek === 0 ? 'text-red-600' : dayOfWeek === 6 ? 'text-blue-600' : 'text-gray-700'
              }`}>
                {day.getDate()}
              </div>
              {shift && (
                <div className={`text-xs p-1 rounded ${
                  shift.recurringShiftId ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                } ${shift.status === 'CONFIRMED' ? 'font-bold' : ''}`}>
                  {shift.isException ? (
                    <div className="text-center font-bold text-red-600">休み</div>
                  ) : (
                    <>
                      <div>{shift.startTime}</div>
                      <div>-</div>
                      <div>{shift.endTime}</div>
                      {shift.status === 'CONFIRMED' && (
                        <div className="text-center mt-1">✓</div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-6 flex gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-blue-100 border border-blue-300 rounded"></div>
          <span>固定シフト</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div>
          <span>手動入力</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-white border-2 border-blue-500 rounded"></div>
          <span>今日</span>
        </div>
      </div>

      {showModal && selectedDate && (
        <ShiftModal
          userId={userId}
          date={selectedDate}
          existingShift={shiftsMap.get(formatDate(selectedDate))}
          onClose={handleCloseModal}
        />
      )}
    </div>
  )
}

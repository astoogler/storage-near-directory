'use client'

import type { BusinessHours } from '@/lib/types'

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export function OpenNowBadge({ hours }: { hours: BusinessHours | null }) {
  if (!hours) return null

  const now = new Date()
  const dayKey = DAY_KEYS[now.getDay()]
  const todayHours = hours[dayKey]

  if (!todayHours || todayHours.closed) {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
        Closed
      </span>
    )
  }

  const currentMinutes = now.getHours() * 60 + now.getMinutes()
  const [openH, openM] = todayHours.open.split(':').map(Number)
  const [closeH, closeM] = todayHours.close.split(':').map(Number)
  const openMinutes = openH * 60 + openM
  const closeMinutes = closeH * 60 + closeM

  const isOpen = currentMinutes >= openMinutes && currentMinutes < closeMinutes

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        isOpen
          ? 'bg-green-100 text-green-800'
          : 'bg-red-100 text-red-800'
      }`}
    >
      {isOpen ? 'Open Now' : 'Closed'}
    </span>
  )
}

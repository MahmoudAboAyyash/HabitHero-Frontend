const berlinDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const shortDate = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
})

export const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

export function todayInBerlin() {
  return berlinDate.format(new Date())
}

export function shiftDate(date, days) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

export function weekStart(date) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay()
  return shiftDate(date, -((day + 6) % 7))
}

export function weekLabel(start) {
  return shortDate.formatRange(new Date(`${start}T00:00:00Z`),
    new Date(`${shiftDate(start, 6)}T00:00:00Z`))
}

export function completedInWeek(habit, start) {
  const end = shiftDate(start, 7)
  return (habit.completedDates ?? []).filter(date => date >= start && date < end).length
}

export function streakFor(habit, start) {
  let week = completedInWeek(habit, start) >= habit.targetPerWeek ? start : shiftDate(start, -7)
  let streak = 0
  while (completedInWeek(habit, week) >= habit.targetPerWeek) {
    streak++
    week = shiftDate(week, -7)
  }
  return streak
}

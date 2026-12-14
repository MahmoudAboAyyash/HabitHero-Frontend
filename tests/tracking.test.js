import assert from 'node:assert/strict'
import { test } from 'vitest'
import { completedInWeek, shiftDate, streakFor, weekStart } from '../src/tracking.js'

test('Monday starts a week even when the week spans two years', () => {
  assert.equal(weekStart('2027-01-03'), '2026-12-28')
  assert.equal(weekStart('2027-01-04'), '2027-01-04')
})

test('shifting dates keeps the correct calendar day across a month and leap day', () => {
  assert.equal(shiftDate('2028-03-01', -1), '2028-02-29')
  assert.equal(shiftDate('2027-01-31', 1), '2027-02-01')
})

test('weekly totals include Monday through Sunday and exclude adjacent weeks', () => {
  const habit = { completedDates: ['2026-12-06', '2026-12-07', '2026-12-13', '2026-12-14'] }
  assert.equal(completedInWeek(habit, '2026-12-07'), 2)
  assert.equal(completedInWeek({}, '2026-12-07'), 0)
})

test('an unfinished current week preserves the previous streak', () => {
  const habit = { targetPerWeek: 2, completedDates: ['2026-11-30', '2026-12-01', '2026-12-07'] }
  assert.equal(streakFor(habit, '2026-12-07'), 1)
})

test('reaching the current weekly target grows the streak', () => {
  const habit = { targetPerWeek: 2, completedDates: ['2026-11-30', '2026-12-01', '2026-12-07', '2026-12-08'] }
  assert.equal(streakFor(habit, '2026-12-07'), 2)
})

test('a missed finished week breaks the streak', () => {
  const habit = { targetPerWeek: 2, completedDates: ['2026-11-30', '2026-12-01', '2026-12-14'] }
  assert.equal(streakFor(habit, '2026-12-14'), 0)
})

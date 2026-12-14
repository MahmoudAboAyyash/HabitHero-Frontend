import assert from 'node:assert/strict'
import { test } from 'vitest'
import { completedInWeek, shiftDate, streakFor, weekStart } from '../src/tracking.js'

// Feste Kalenderdaten machen die Berechnungen unabhängig vom Tag des Testlaufs.
/** Der Sonntag im Januar gehört noch zur letzten im Dezember begonnenen Woche. */
test('Monday starts a week even when the week spans two years', () => {
  assert.equal(weekStart('2027-01-03'), '2026-12-28')
  assert.equal(weekStart('2027-01-04'), '2027-01-04')
})

/** Ein Tag vor dem 1. März im Schaltjahr ist der 29. Februar. Auf den 31. Januar folgt der 1. Februar. */
test('shifting dates keeps the correct calendar day across a month and leap day', () => {
  assert.equal(shiftDate('2028-03-01', -1), '2028-02-29')
  assert.equal(shiftDate('2027-01-31', 1), '2027-02-01')
})

/** Montag und Sonntag zählen mit. Einträge aus Nachbarwochen bleiben außen vor. */
test('weekly totals include Monday through Sunday and exclude adjacent weeks', () => {
  const habit = { completedDates: ['2026-12-06', '2026-12-07', '2026-12-13', '2026-12-14'] }
  assert.equal(completedInWeek(habit, '2026-12-07'), 2)
  assert.equal(completedInWeek({}, '2026-12-07'), 0)
})

/** Solange die aktuelle Woche läuft, bleibt die Serie der Vorwoche erhalten. */
test('an unfinished current week preserves the previous streak', () => {
  const habit = { targetPerWeek: 2, completedDates: ['2026-11-30', '2026-12-01', '2026-12-07'] }
  assert.equal(streakFor(habit, '2026-12-07'), 1)
})

/** Sobald das Wochenziel erreicht ist, zählt die laufende Woche zur Serie. */
test('reaching the current weekly target grows the streak', () => {
  const habit = { targetPerWeek: 2, completedDates: ['2026-11-30', '2026-12-01', '2026-12-07', '2026-12-08'] }
  assert.equal(streakFor(habit, '2026-12-07'), 2)
})

/** Eine abgeschlossene Woche ohne erfülltes Ziel unterbricht die Serie. */
test('a missed finished week breaks the streak', () => {
  const habit = { targetPerWeek: 2, completedDates: ['2026-11-30', '2026-12-01', '2026-12-14'] }
  assert.equal(streakFor(habit, '2026-12-14'), 0)
})

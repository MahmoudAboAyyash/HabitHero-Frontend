<script setup>
import { computed } from 'vue'
import { completedInWeek, shiftDate, weekLabel } from '../tracking'

const props = defineProps({
  habits: { type: Array, required: true },
  week: { type: String, required: true },
})

const rows = computed(() => [3, 2, 1, 0].map(offset => {
  const start = shiftDate(props.week, -7 * offset)
  const achieved = props.habits.filter(habit => completedInWeek(habit, start) >= habit.targetPerWeek).length
  return { start, label: offset ? weekLabel(start) : 'Diese Woche', achieved }
}))
</script>

<template>
  <section class="panel stats-panel" aria-labelledby="stats-title">
    <h2 id="stats-title">Wochenstatistik</h2>
    <p class="muted">Erreichte Ziele pro Woche, berechnet anhand deiner aktuellen Wochenziele.</p>
    <p v-if="!habits.length" class="empty-note">Lege eine Gewohnheit an, um deinen Fortschritt zu sehen.</p>
    <ul v-else class="stats-list">
      <li v-for="row in rows" :key="row.start">
        <div class="stats-label">
          <span>{{ row.label }}</span>
          <strong>{{ row.achieved }} / {{ habits.length }}</strong>
        </div>
        <progress :value="row.achieved" :max="habits.length"
          :aria-label="`${row.label}: ${row.achieved} von ${habits.length} Zielen erreicht`" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.stats-list { list-style: none; padding: 0; margin-top: 20px; display: grid; gap: 14px; }
.stats-label { display: flex; justify-content: space-between; gap: 12px; font-size: .88rem; }
.stats-label strong { color: var(--ink); }
.stats-list progress { display: block; width: 100%; margin-top: 6px; height: 7px; }
.empty-note { margin-top: 16px; }
</style>

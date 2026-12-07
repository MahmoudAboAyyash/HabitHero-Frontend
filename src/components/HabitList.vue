<script setup>
import { computed, ref } from 'vue'
import { completedInWeek, shiftDate, streakFor, weekdays } from '../tracking'

const props = defineProps({
  habits: { type: Array, required: true },
  week: { type: String, required: true },
  today: { type: String, required: true },
  busy: Boolean,
})
const emit = defineEmits(['edit', 'delete', 'complete'])
const openId = ref(null)

const cards = computed(() => props.habits.map(habit => {
  const completions = new Set(habit.completedDates ?? [])
  return {
    habit,
    doneToday: completions.has(props.today),
    count: completedInWeek(habit, props.week),
    streak: streakFor(habit, props.week),
    days: weekdays.map((label, index) => {
      const date = shiftDate(props.week, index)
      return { label, date, done: completions.has(date) }
    }),
  }
}))

function choose(action, habit) {
  openId.value = null
  emit(action, habit)
}

function closeWhenLeaving(event) {
  if (!event.currentTarget.contains(event.relatedTarget)) openId.value = null
}

function closeMenu(event) {
  event.currentTarget.querySelector('button').focus()
  openId.value = null
}
</script>

<template>
  <ul class="habit-list">
    <li v-for="{ habit, count, streak, days, doneToday } in cards" :key="habit.id" class="habit-card">
      <div class="card-header">
        <div class="card-title">
          <h3>{{ habit.name }}</h3>
          <p v-if="habit.description" class="muted">{{ habit.description }}</p>
        </div>
        <div class="habit-actions" @focusout="closeWhenLeaving" @keydown.esc.stop="closeMenu">
          <button type="button" class="icon-button" :aria-label="`Aktionen für ${habit.name}`"
            :aria-expanded="openId === habit.id" :aria-controls="openId === habit.id ? `habit-menu-${habit.id}` : undefined"
            @click="openId = openId === habit.id ? null : habit.id">⋯</button>
          <div v-if="openId === habit.id" :id="`habit-menu-${habit.id}`" class="habit-actions-list">
            <button type="button" :disabled="busy" @click="choose('edit', habit)">Bearbeiten</button>
            <button type="button" class="danger" :disabled="busy" @click="choose('delete', habit)">Löschen</button>
          </div>
        </div>
      </div>

      <div class="progress-label">
        <strong>{{ count }} von {{ habit.targetPerWeek }} diese Woche</strong>
        <span v-if="count >= habit.targetPerWeek" class="goal">Ziel erreicht</span>
      </div>
      <progress :value="Math.min(count, habit.targetPerWeek)" :max="habit.targetPerWeek"
        :aria-label="`Wochenfortschritt für ${habit.name}`" />

      <ul class="week-days" aria-label="Wochentage">
        <li v-for="day in days" :key="day.date" :class="{ today: day.date === today, completed: day.done }"
          :aria-label="`${day.label}: ${day.done ? 'erledigt' : 'offen'}`">
          <span>{{ day.label }}</span>
          <span class="day-mark" aria-hidden="true">{{ day.done ? '✓' : '·' }}</span>
        </li>
      </ul>

      <div class="card-footer">
        <button type="button" class="check-button" :class="{ checked: doneToday }" :disabled="busy"
          :aria-label="`${habit.name}: heute erledigt`" :aria-pressed="doneToday"
          @click="emit('complete', habit, !doneToday)">
          <span aria-hidden="true">{{ doneToday ? '✓' : '+' }}</span> Heute erledigt
        </button>
        <span class="muted streak">{{ streak }} {{ streak === 1 ? 'Woche' : 'Wochen' }} in Folge</span>
      </div>
    </li>
  </ul>
</template>

<style scoped>
.habit-list { list-style: none; padding: 0; display: grid; gap: 14px; }
.habit-card { background: var(--paper); border: 1px solid var(--line); border-radius: 20px; padding: clamp(16px, 3vw, 22px); }
.card-header, .progress-label, .card-footer { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.card-header { align-items: start; margin-bottom: 18px; }
.card-title { min-width: 0; overflow-wrap: anywhere; }
.card-title h3 { font-weight: 720; font-size: 1.24rem; line-height: 1.25; }
.card-title p { margin-top: 4px; white-space: pre-wrap; }
.habit-actions { position: relative; }
.icon-button { font-size: 1.42rem; line-height: 1; background: var(--soft); border-radius: 10px; height: 36px; width: 36px; padding: 0; }
.habit-actions-list {
  position: absolute; z-index: 1; top: calc(100% + 6px); right: 0; min-width: 142px;
  padding: 4px; display: grid; background: var(--paper); border: 1px solid var(--line);
  border-radius: 12px; box-shadow: 0 8px 20px #15302522;
}
.habit-actions-list button { background: transparent; padding: 8px 10px; text-align: left; }
.habit-actions-list button:hover { background: var(--soft); }
.danger { color: #a52832; }
.progress-label { font-size: .84rem; margin-bottom: 7px; }
.goal { color: var(--green); }
.habit-card progress { display: block; width: 100%; height: 8px; }
.week-days { list-style: none; padding: 0; margin: 15px 0; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
.week-days li { display: grid; justify-items: center; padding: 5px 0; font-size: .73rem; border-radius: 8px; background: var(--soft); color: var(--muted); border: 1px solid transparent; }
.week-days .today { border-color: var(--green); }
.week-days .completed { background: #e2efc9; color: var(--green); }
.day-mark { font-size: 1rem; line-height: 1.2; }
.card-footer { flex-wrap: wrap; }
.check-button { background: var(--soft); color: var(--green); border: 1px solid var(--line); }
.check-button.checked { background: var(--green); color: white; border-color: var(--green); }
.streak { white-space: nowrap; }
</style>

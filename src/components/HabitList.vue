<script setup>
import { computed, ref } from 'vue'
import { Check, Ellipsis, Flame } from '@lucide/vue'
import { symbols, suggested } from '../symbols'
import { completedInWeek, shiftDate, streakFor, weekdays } from '../tracking'

const props = defineProps({
  habits: { type: Array, required: true },
  week: { type: String, required: true },
  today: { type: String, required: true },
  busy: Boolean,
  icons: Object,
})
const emit = defineEmits(['edit', 'delete', 'complete'])
const openId = ref(null)

const cards = computed(() =>
  props.habits.map((habit) => {
    const completions = new Set(habit.completedDates ?? [])
    return {
      habit,
      symbol: props.icons[habit.id] ?? suggested(habit.name),
      doneToday: completions.has(props.today),
      count: completedInWeek(habit, props.week),
      streak: streakFor(habit, props.week),
      days: weekdays.map((label, index) => {
        const date = shiftDate(props.week, index)
        return { label, date, done: completions.has(date) }
      }),
    }
  }),
)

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
  <ul class="list">
    <li
      class="habit panel"
      v-for="{ habit, symbol, count, doneToday, days, streak } in cards"
      :key="habit.id"
    >
      <div class="badge" :class="'tone' + (symbol % 6)">
        <component :is="symbols[symbol]" />
      </div>
      <div class="info">
        <h3>{{ habit.name }}</h3>
        <p v-if="habit.description">{{ habit.description }}</p>
        <span v-if="streak" class="streak"
          ><Flame />{{ streak }} {{ streak === 1 ? 'Woche' : 'Wochen' }} in
          Folge</span
        >
      </div>
      <div class="track">
        <div class="between">
          <b>{{ count }} / {{ habit.targetPerWeek }}</b>
          {{ count >= habit.targetPerWeek ? 'Ziel erreicht' : 'diese Woche' }}
        </div>
        <div class="dots">
          <span
            v-for="d in days"
            :key="d.date"
            :title="d.label + (d.done ? ' erledigt' : ' offen')"
            :class="{ filled: d.done, current: d.date === today }"
            ><Check v-if="d.done" />{{ d.done ? '' : d.label[0] }}</span
          >
        </div>
      </div>
      <button
        class="tick"
        :aria-pressed="doneToday"
        :aria-label="habit.name + ': heute erledigt'"
        :title="doneToday ? 'Rückgängig' : 'Heute erledigt'"
        :disabled="busy"
        @click="emit('complete', habit, !doneToday)"
      >
        <Check />
      </button>
      <div
        class="actions"
        @focusout="closeWhenLeaving"
        @keydown.esc.stop="closeMenu"
      >
        <button
          class="more"
          :aria-label="'Aktionen für ' + habit.name"
          :aria-expanded="openId === habit.id"
          @click="openId = openId === habit.id ? null : habit.id"
        >
          <Ellipsis />
        </button>
        <div class="menu" v-if="openId === habit.id">
          <button
            :disabled="busy"
            @mousedown.prevent
            @click="choose('edit', habit)"
          >
            Bearbeiten
          </button>
          <button
            class="error"
            :disabled="busy"
            @mousedown.prevent
            @click="choose('delete', habit)"
          >
            Löschen
          </button>
        </div>
      </div>
    </li>
  </ul>
</template>

<script setup>
import { computed, ref } from 'vue'
import { completedInWeek, shiftDate, weekLabel } from '../tracking'
import { ArrowUpRight, Target, CircleCheck, CalendarDays } from '@lucide/vue'
import { streakFor, weekdays } from '../tracking'

const props = defineProps({
  habits: { type: Array, required: true },
  week: { type: String, required: true },
  today: String,
  goals: Number,
  expanded: Boolean,
})

const rows = computed(() =>
  [3, 2, 1, 0].map((offset) => {
    const start = shiftDate(props.week, -7 * offset)
    const achieved = props.habits.filter(
      (habit) => completedInWeek(habit, start) >= habit.targetPerWeek,
    ).length
    return { start, label: offset ? weekLabel(start) : 'Diese Woche', achieved }
  }),
)

const dates = computed(() => {
  const totals = {}
  for (const h of props.habits)
    for (const d of h.completedDates ?? []) totals[d] = (totals[d] ?? 0) + 1
  return totals
})
const days = computed(() =>
  weekdays.map((label, i) => {
    const date = shiftDate(props.week, i)
    return { label, date, count: dates.value[date] || 0 }
  }),
)
const calendar = computed(() =>
  Array.from({ length: 7 * (props.expanded ? 53 : 15) }, (_, i) =>
    shiftDate(props.week, i - 7 * (props.expanded ? 52 : 14)),
  ),
)
const selected = ref('')
const details = ref(null)
function inspect(date) {
  selected.value = date
  details.value.showModal()
}
defineEmits(['expand'])
</script>
<template>
  <aside>
    <section class="panel">
      <div class="between">
        <h2>Diese Woche</h2>
        <button
          class="round"
          v-if="!expanded"
          aria-label="Statistik öffnen"
          @click="$emit('expand')"
        >
          <ArrowUpRight />
        </button>
      </div>
      <p class="muted">{{ weekLabel(week) }}</p>
      <div class="bars">
        <button
          v-for="d in days"
          :key="d.date"
          :disabled="d.date > today"
          :class="{ now: d.date === today }"
          @click="inspect(d.date)"
          :title="d.label + ' · ' + d.count + ' erledigt'"
        >
          <b>{{ d.date > today ? '' : d.count }}</b>
          <div>
            <i
              :style="{ height: (100 * d.count) / (habits.length || 1) + '%' }"
            ></i>
          </div>
          {{ d.label }}
        </button>
      </div>
      <div class="metric">
        <CircleCheck />Erledigungen
        <b>{{ days.reduce((a, d) => a + d.count, 0) }}</b>
      </div>
      <div class="metric">
        <Target />Wochenziele erreicht <b>{{ goals }} / {{ habits.length }}</b>
      </div>
    </section>
    <section class="panel heat">
      <div class="between">
        <h2>Aktivität</h2>
        <CalendarDays />
      </div>
      <p class="muted">Letzte {{ expanded ? 53 : 15 }} Wochen</p>
      <div class="scroll">
        <div
          class="grid"
          :style="{
            gridTemplateColumns: 'repeat(' + (expanded ? 53 : 15) + ',1fr)',
          }"
        >
          <button
            v-for="d in calendar"
            :key="d"
            :title="d + ': ' + (dates[d] || 0)"
            :aria-label="d + ': ' + (dates[d] || 0)"
            :disabled="d > today"
            @click="inspect(d)"
            :class="
              'level' + Math.ceil((4 * (dates[d] || 0)) / (habits.length || 1))
            "
          ></button>
        </div>
      </div>
      <div class="legend">
        Weniger <i v-for="i in 5" :key="i" :class="'level' + (i - 1)"></i> Mehr
      </div>
    </section>
    <section class="panel" v-if="expanded">
      <h2>Wochenziele</h2>
      <p class="muted">Auf Basis deiner aktuellen Ziele</p>
      <div v-for="r in rows" :key="r.start" class="metric">
        {{ r.label }}<b>{{ r.achieved }} / {{ habits.length }}</b>
      </div>
    </section>
    <section v-if="expanded" class="panel">
      <h2>Serien</h2>
      <p class="muted">Wochen in Folge mit erreichtem Ziel</p>
      <div class="metric" v-for="h in habits" :key="h.id">
        {{ h.name }}<b>{{ streakFor(h, week) }}</b>
      </div>
    </section>
    <dialog ref="details" @close="selected = ''">
      <div class="panel">
        <h2>{{ selected.split('-').reverse().join('.') }}</h2>
        <p v-if="!dates[selected]">Keine Erledigungen</p>
        <p
          v-for="h in habits.filter((h) =>
            h.completedDates?.includes(selected),
          )"
          :key="h.id"
        >
          ✓ {{ h.name }}
        </p>
        <button class="primary save" @click="details.close()">Schließen</button>
      </div>
    </dialog>
  </aside>
</template>

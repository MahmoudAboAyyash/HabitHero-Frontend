
<script setup>
defineProps({
  habits: {
    type: Array,
    required: true
  },
  busy: Boolean
})

const emit = defineEmits(['edit', 'delete'])

function choose(event, action, habit) {
  event.currentTarget.closest('details').open = false
  emit(action, habit)
}
</script>

<template>
  <section>
    <h2>Meine Gewohnheiten</h2>

    <div
      v-for="habit in habits"
      :key="habit.id"
      class="habit-card"
    >
      <details class="habit-actions" name="habit-actions" @keydown.esc="$event.currentTarget.open = false">
        <summary :aria-label="`Aktionen für ${habit.name}`">⋯</summary>
        <div class="habit-actions-list">
          <button type="button" :disabled="busy" @click="choose($event, 'edit', habit)">Bearbeiten</button>
          <button type="button" :disabled="busy" @click="choose($event, 'delete', habit)">Löschen</button>
        </div>
      </details>
      <h3>{{ habit.name }}</h3>
      <p>{{ habit.description }}</p>
      <p>Ziel: {{ habit.targetPerWeek }}x pro Woche</p>
      <p>Status: {{ habit.active ? 'Aktiv' : 'Inaktiv' }}</p>
    </div>
  </section>
</template>

<style scoped>
section {
  width: 100%;
  max-width: 600px;
  margin: 30px auto;
}

h2 {
  text-align: center;
  margin-bottom: 25px;
}

.habit-card {
  position: relative;
  background-color: #f0fdf4;
  color: #166534;
  padding: 20px 60px 20px 20px;
  margin: 15px 0;
  border: 1px solid #bbf7d0;
  border-radius: 12px;
}

.habit-actions {
  position: absolute;
  top: 12px;
  right: 12px;
}

.habit-actions summary {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 24px;
  line-height: 1;
}

.habit-actions summary:hover,
.habit-actions[open] summary {
  background: #dcfce7;
}

.habit-actions-list {
  position: absolute;
  z-index: 1;
  top: calc(100% + 4px);
  right: 0;
  display: grid;
  min-width: 128px;
  padding: 4px;
  border: 1px solid #bbf7d0;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 4px 12px #0002;
}

.habit-actions-list button {
  padding: 8px 12px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #166534;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.habit-actions-list button:last-child {
  color: #991b1b;
}

.habit-actions-list button:not(:disabled):hover {
  background: #f3f4f6;
}
</style>

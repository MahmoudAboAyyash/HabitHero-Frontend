<script setup>
import { ref, onMounted } from 'vue'
import HabitList from './components/HabitList.vue'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'https://habithero-backend-gbkh.onrender.com'
const habitsUrl = `${apiBaseUrl}/api/habits`

const habits = ref([])
const loading = ref(true)
const error = ref('')
const name = ref('')
const description = ref('')
const targetPerWeek = ref('')
const saving = ref(false)
const editingId = ref(null)
const nameInput = ref(null)
const saveError = ref('')
const saveStatus = ref('')
const deletingId = ref(null)
const deleteError = ref('')
const deleteStatus = ref('')

onMounted(async () => {
  try {
    const response = await fetch(habitsUrl)

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    habits.value = await response.json()
  } catch {
    error.value = 'Die Habits konnten nicht geladen werden.'
  } finally {
    loading.value = false
  }
})

function resetForm() {
  editingId.value = null
  name.value = ''
  description.value = ''
  targetPerWeek.value = ''
  saveError.value = ''
  saveStatus.value = ''
}

function editHabit(habit) {
  resetForm()
  editingId.value = habit.id
  name.value = habit.name
  description.value = habit.description ?? ''
  targetPerWeek.value = habit.targetPerWeek
  nameInput.value?.focus()
}

async function saveHabit() {
  const id = editingId.value
  saving.value = true
  saveError.value = ''
  saveStatus.value = ''

  try {
    const response = await fetch(id === null ? habitsUrl : `${habitsUrl}/${id}`, {
      method: id === null ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.value,
        description: description.value,
        targetPerWeek: targetPerWeek.value
      })
    })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const savedHabit = await response.json()
    if (id === null) {
      habits.value.push(savedHabit)
    } else {
      habits.value = habits.value.map(habit => habit.id === id ? savedHabit : habit)
    }
    resetForm()
    saveStatus.value = id === null ? 'Gewohnheit gespeichert.' : 'Änderungen gespeichert.'
  } catch {
    saveError.value = 'Die Gewohnheit konnte nicht gespeichert werden.'
  } finally {
    saving.value = false
  }
}

async function deleteHabit(habit) {
  if (deletingId.value !== null || !window.confirm(`„${habit.name}“ löschen?`)) return

  deletingId.value = habit.id
  deleteError.value = ''
  deleteStatus.value = ''
  try {
    const response = await fetch(`${habitsUrl}/${habit.id}`, { method: 'DELETE' })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    habits.value = habits.value.filter(({ id }) => id !== habit.id)
    if (editingId.value === habit.id) resetForm()
    deleteStatus.value = 'Gewohnheit gelöscht.'
  } catch {
    deleteError.value = 'Die Gewohnheit konnte nicht gelöscht werden.'
  } finally {
    deletingId.value = null
  }
}
</script>

<template>
  <main>
    <h1>HabitHero</h1>
    <p>Build better habits!</p>

    <p v-if="loading">Habits werden geladen …</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <template v-else>
      <form class="habit-form" @submit.prevent="saveHabit">
        <h2>{{ editingId === null ? 'Gewohnheit anlegen' : 'Gewohnheit bearbeiten' }}</h2>

        <label for="habit-name">Name</label>
        <input id="habit-name" ref="nameInput" v-model.trim="name" required maxlength="100" :disabled="saving" />

        <label for="habit-description">Beschreibung</label>
        <textarea id="habit-description" v-model.trim="description" maxlength="255" :disabled="saving"></textarea>

        <label for="habit-target">Wie oft pro Woche?</label>
        <input id="habit-target" v-model.number="targetPerWeek" type="number" min="1" max="7" required :disabled="saving" />

        <button type="submit" :disabled="saving || !name || targetPerWeek === ''">
          {{ saving ? 'Wird gespeichert …' : 'Speichern' }}
        </button>
        <button v-if="editingId !== null" type="button" :disabled="saving" @click="resetForm">
          Abbrechen
        </button>
        <p v-if="saveError" role="alert">{{ saveError }}</p>
        <p v-if="saveStatus" role="status">{{ saveStatus }}</p>
      </form>

      <HabitList
        v-if="habits.length"
        :habits="habits"
        :busy="saving || deletingId !== null"
        @edit="editHabit"
        @delete="deleteHabit"
      />
      <p v-else>Du hast noch keine Gewohnheiten angelegt.</p>
      <p v-if="deleteError" role="alert">{{ deleteError }}</p>
      <p v-if="deleteStatus" role="status">{{ deleteStatus }}</p>
    </template>
  </main>
</template>

<style scoped>
main {
  width: 100%;
  max-width: 900px;
  margin: 40px auto;
  padding: 20px;
  font-family: Arial, sans-serif;
  box-sizing: border-box;
}

h1 {
  color: #16a34a;
  text-align: center;
}

main > p {
  text-align: center;
}

.habit-form {
  display: grid;
  gap: 8px;
  max-width: 600px;
  margin: 24px auto;
}

.habit-form input,
.habit-form textarea,
.habit-form button {
  padding: 8px 12px;
  font: inherit;
}

.habit-form button {
  justify-self: start;
  margin-top: 8px;
}
</style>
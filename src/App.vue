<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import AccountForm from './components/AccountForm.vue'
import HabitList from './components/HabitList.vue'
import WeeklyStats from './components/WeeklyStats.vue'
import { completedInWeek, todayInBerlin, weekLabel, weekStart } from './tracking'

const api = import.meta.env.VITE_API_BASE_URL ?? 'https://habithero-backend-gbkh.onrender.com'
const sessionKey = 'habithero.session'
const session = ref(readSession())
const showAccount = ref(false)
const authError = ref('')
const authNotice = ref('')
const authBusy = ref(false)
const habits = ref([])
const loading = ref(true)
const loadError = ref('')
const busy = ref(false)
const today = ref(todayInBerlin())
const week = computed(() => weekStart(today.value))
const weeklyChecks = computed(() => habits.value.reduce((sum, habit) => sum + completedInWeek(habit, week.value), 0))
const goalsReached = computed(() => habits.value.filter(habit => completedInWeek(habit, week.value) >= habit.targetPerWeek).length)
const name = ref('')
const description = ref('')
const targetPerWeek = ref('')
const editingId = ref(null)
const nameInput = ref(null)
const status = ref('')
const error = ref('')
let dateTimer
let loadVersion = 0

function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey))
    return typeof saved?.token === 'string' && typeof saved?.username === 'string' ? saved : null
  } catch {
    return null
  }
}

function setSession(value) {
  session.value = value
  if (value) sessionStorage.setItem(sessionKey, JSON.stringify(value))
  else sessionStorage.removeItem(sessionKey)
}

function request(path, { method = 'GET', body, authenticate = true } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (authenticate && session.value) headers.Authorization = `Bearer ${session.value.token}`
  return fetch(`${api}/api/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
}

async function loadHabits() {
  const version = ++loadVersion
  loading.value = true
  habits.value = []
  loadError.value = ''
  try {
    let response = await request('habits')
    if (version !== loadVersion) return
    if (response.status === 401 && session.value) {
      setSession(null)
      resetForm()
      authNotice.value = 'Deine Sitzung ist abgelaufen. Melde dich erneut an.'
      response = await request('habits')
    }
    if (!response.ok) throw new Error()
    const loaded = await response.json()
    if (version === loadVersion) habits.value = loaded
  } catch {
    if (version === loadVersion) loadError.value = 'Die Gewohnheiten konnten nicht geladen werden.'
  } finally {
    if (version === loadVersion) loading.value = false
  }
}

function refreshDate() {
  today.value = todayInBerlin()
}

onMounted(() => {
  loadHabits()
  dateTimer = window.setInterval(refreshDate, 15_000)
  window.addEventListener('focus', refreshDate)
})
onUnmounted(() => {
  window.clearInterval(dateTimer)
  window.removeEventListener('focus', refreshDate)
})

function resetForm() {
  editingId.value = null
  name.value = ''
  description.value = ''
  targetPerWeek.value = ''
  status.value = ''
  error.value = ''
}

async function authenticate(credentials, registering) {
  authBusy.value = true
  authError.value = ''
  authNotice.value = ''
  try {
    const response = await request(`auth/${registering ? 'register' : 'login'}`,
      { method: 'POST', body: credentials, authenticate: false })
    if (!response.ok) {
      authError.value = ({
        400: 'Prüfe Benutzername und Passwort.',
        401: 'Benutzername oder Passwort stimmt nicht.',
        409: 'Dieser Benutzername ist bereits vergeben.',
      })[response.status] ?? 'Die Anmeldung ist gerade fehlgeschlagen.'
      return
    }
    setSession(await response.json())
    showAccount.value = false
    resetForm()
    await loadHabits()
  } catch {
    authError.value = 'Die Anmeldung ist gerade fehlgeschlagen.'
  } finally {
    authBusy.value = false
  }
}

async function signOut() {
  authBusy.value = true
  authNotice.value = ''
  try {
    const response = await request('auth/logout', { method: 'POST' })
    if (!response.ok && response.status !== 401) throw new Error()
    setSession(null)
    resetForm()
    await loadHabits()
  } catch {
    authNotice.value = 'Die Abmeldung ist fehlgeschlagen. Versuche es erneut.'
  } finally {
    authBusy.value = false
  }
}

async function editHabit(habit) {
  resetForm()
  editingId.value = habit.id
  name.value = habit.name
  description.value = habit.description ?? ''
  targetPerWeek.value = habit.targetPerWeek
  await nextTick()
  nameInput.value?.focus()
}

async function mutate(action, successMessage, errorMessage) {
  if (busy.value || authBusy.value) return
  busy.value = true
  error.value = ''
  status.value = ''
  try {
    if (await action()) status.value = successMessage
  } catch {
    error.value = errorMessage
  } finally {
    busy.value = false
  }
}

async function checkResponse(response) {
  if (response.status === 401 && session.value) {
    setSession(null)
    resetForm()
    authNotice.value = 'Deine Sitzung ist abgelaufen. Melde dich erneut an.'
    await loadHabits()
    return false
  }
  if (!response.ok) throw new Error()
  return true
}

function replaceHabit(updated) {
  habits.value = habits.value.map(habit => habit.id === updated.id ? updated : habit)
}

function saveHabit() {
  const id = editingId.value
  return mutate(async () => {
    const response = await request(id === null ? 'habits' : `habits/${id}`, {
      method: id === null ? 'POST' : 'PUT',
      body: { name: name.value, description: description.value, targetPerWeek: targetPerWeek.value },
    })
    if (!await checkResponse(response)) return false
    const saved = await response.json()
    if (id === null) habits.value.push(saved)
    else replaceHabit(saved)
    resetForm()
    return true
  }, id === null ? 'Gewohnheit gespeichert.' : 'Änderungen gespeichert.',
  'Die Gewohnheit konnte nicht gespeichert werden.')
}

function deleteHabit(habit) {
  if (!window.confirm(`„${habit.name}“ löschen?`)) return
  return mutate(async () => {
    const response = await request(`habits/${habit.id}`, { method: 'DELETE' })
    if (!await checkResponse(response)) return false
    habits.value = habits.value.filter(({ id }) => id !== habit.id)
    if (editingId.value === habit.id) resetForm()
    return true
  }, 'Gewohnheit gelöscht.', 'Die Gewohnheit konnte nicht gelöscht werden.')
}

function completeHabit(habit, completed) {
  const date = today.value
  refreshDate()
  if (date !== today.value) {
    error.value = 'Ein neuer Tag hat begonnen. Wähle die Aktion erneut.'
    return
  }
  return mutate(async () => {
    const response = await request(`habits/${habit.id}/completions/${date}`, { method: 'PUT', body: { completed } })
    if (!await checkResponse(response)) return false
    replaceHabit(await response.json())
    return true
  }, completed ? 'Für heute als erledigt markiert.' : 'Der Haken für heute wurde entfernt.',
  'Der Tagesfortschritt konnte nicht gespeichert werden.')
}
</script>

<template>
  <header class="site-header">
    <div class="shell header-layout">
      <div class="logo"><span aria-hidden="true">✓</span> HabitHero</div>
      <div class="header-actions">
        <span>{{ session ? session.username : 'Öffentliche Demo' }}</span>
        <button v-if="session" type="button" class="secondary" :disabled="busy || authBusy" @click="signOut">Abmelden</button>
        <button v-else type="button" class="secondary" :disabled="busy || authBusy"
          :aria-expanded="showAccount" @click="showAccount = !showAccount; authError = ''">Anmelden</button>
      </div>
    </div>
  </header>

  <main class="shell">
    <AccountForm v-if="showAccount && !session" :busy="authBusy" :error="authError"
      @submit="authenticate" @close="showAccount = false" />
    <p v-if="authNotice" role="status" class="notice">{{ authNotice }}</p>

    <section class="week-summary" aria-labelledby="week-title">
      <div>
        <p class="week-date">{{ weekLabel(week) }}</p>
        <h1 id="week-title">Diese Woche</h1>
      </div>
      <dl v-if="!loading && !loadError" class="week-metrics">
        <div><dd>{{ weeklyChecks }}</dd><dt>Erledigungen</dt></div>
        <div><dd>{{ goalsReached }}<small> / {{ habits.length }}</small></dd><dt>Ziele erreicht</dt></div>
      </dl>
    </section>

    <p v-if="loading" role="status" class="notice">Gewohnheiten werden geladen …</p>
    <div v-else-if="loadError" class="panel">
      <p class="error" role="alert">{{ loadError }}</p>
      <button type="button" class="secondary" @click="loadHabits">Erneut versuchen</button>
    </div>
    <template v-else>
      <p v-if="error" class="notice error" role="alert">{{ error }}</p>
      <p v-if="status" class="notice" role="status">{{ status }}</p>

      <div class="dashboard">
        <form class="panel habit-form" @submit.prevent="saveHabit">
          <h2>{{ editingId === null ? 'Gewohnheit anlegen' : 'Gewohnheit bearbeiten' }}</h2>
          <label for="habit-name">Name</label>
          <input id="habit-name" ref="nameInput" v-model.trim="name" required maxlength="100" :disabled="busy || authBusy" />
          <label for="habit-description">Beschreibung <span class="muted">(optional)</span></label>
          <textarea id="habit-description" v-model.trim="description" rows="2" maxlength="255" :disabled="busy || authBusy"></textarea>
          <label for="habit-target">Wie oft pro Woche?</label>
          <input id="habit-target" v-model.number="targetPerWeek" type="number" min="1" max="7" required :disabled="busy || authBusy" />
          <div class="form-actions">
            <button type="submit" class="primary" :disabled="busy || authBusy || !name || targetPerWeek === ''">Speichern</button>
            <button v-if="editingId !== null" type="button" class="secondary" :disabled="busy || authBusy" @click="resetForm">Abbrechen</button>
          </div>
        </form>

        <section class="habit-column" aria-labelledby="habits-title">
          <h2 id="habits-title">Meine Gewohnheiten</h2>
          <HabitList v-if="habits.length" :habits="habits" :week="week" :today="today" :busy="busy || authBusy"
            @edit="editHabit" @delete="deleteHabit" @complete="completeHabit" />
          <p v-else class="panel muted">Du hast noch keine Gewohnheiten angelegt.</p>
        </section>

        <WeeklyStats :habits="habits" :week="week" />
      </div>
    </template>
  </main>
</template>

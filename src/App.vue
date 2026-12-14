<script setup>
import { computed, watch, nextTick, onMounted, onUnmounted, ref } from 'vue'
import AccountForm from './components/AccountForm.vue'
import HabitList from './components/HabitList.vue'
function readPreference(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function savePreference(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* Private browsing may disable storage */
  }
}
function readIcons() {
  try {
    const entries = Object.entries(
      JSON.parse(readPreference('habit-icons') || '{}'),
    )
    return Object.fromEntries(
      entries.filter(([, id]) => Number.isInteger(id) && symbols[id]),
    )
  } catch {
    return {}
  }
}
import {
  CalendarDays,
  Plus,
  Moon,
  Sun,
  LayoutDashboard,
  ChartNoAxesColumn,
  LogIn,
  LogOut,
  X,
  Check,
} from '@lucide/vue'
import { suggested, symbols } from './symbols'
import Landscape from './components/Landscape.vue'
import WeeklyStats from './components/WeeklyStats.vue'
import {
  completedInWeek,
  todayInBerlin,
  weekLabel,
  weekStart,
} from './tracking'

const api =
  import.meta.env.VITE_API_BASE_URL ??
  'https://habithero-backend-gbkh.onrender.com'
const sessionKey = 'habithero.session'
const session = ref(readSession())
const modal = ref(null)
const view = ref('overview')
const dialog = ref('')
const chosen = ref(null)
const icons = ref(readIcons())
const theme = ref(
  readPreference('theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
)
watch(
  theme,
  (value) => {
    document.documentElement.dataset.theme = value
    savePreference('theme', value)
  },
  { immediate: true },
)
const hour = ref(0)
function refreshHour() {
  hour.value = parseInt(
    new Intl.DateTimeFormat('de-DE', {
      hour: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Europe/Berlin',
    }).format(new Date()),
  )
}
refreshHour()
const greeting = computed(() =>
  hour.value < 5
    ? 'Gute Nacht'
    : hour.value < 12
      ? 'Guten Morgen'
      : hour.value < 18
        ? 'Guten Tag'
        : 'Guten Abend',
)
const dateLabel = computed(() =>
  new Date(today.value + 'T12:00Z').toLocaleDateString('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Berlin',
  }),
)
const done = computed(
  () =>
    habits.value.filter((h) => h.completedDates?.includes(today.value)).length,
)
const filter = ref('Alle')
const visible = computed(() =>
  habits.value.filter(
    (h) =>
      filter.value === 'Alle' ||
      Boolean(h.completedDates?.includes(today.value)) ===
        (filter.value === 'Erledigt'),
  ),
)
function open(type) {
  authError.value = ''
  dialog.value = type
  modal.value.showModal()
}
function close() {
  error.value = ''
  modal.value.close()
  dialog.value = ''
}
function newHabit() {
  resetForm()
  open('habit')
  nextTick(() => nameInput.value?.focus())
}
const status = ref('')
let toast
watch(status, (value) => {
  clearTimeout(toast)
  if (value) toast = setTimeout(() => (status.value = ''), 2400)
})
const authError = ref('')
const authNotice = ref('')
const authBusy = ref(false)
const habits = ref([])
const loading = ref(true)
const loadError = ref('')
const busy = ref(false)
const today = ref(todayInBerlin())
const week = computed(() => weekStart(today.value))
const weeklyChecks = computed(() =>
  habits.value.reduce(
    (sum, habit) => sum + completedInWeek(habit, week.value),
    0,
  ),
)
const goalsReached = computed(
  () =>
    habits.value.filter(
      (habit) => completedInWeek(habit, week.value) >= habit.targetPerWeek,
    ).length,
)
const name = ref('')
const description = ref('')
const targetPerWeek = ref('')
const editingId = ref(null)
const nameInput = ref(null)
const error = ref('')
let dateTimer
let loadVersion = 0

function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey))
    return typeof saved?.token === 'string' &&
      typeof saved?.username === 'string'
      ? saved
      : null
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
  if (authenticate && session.value)
    headers.Authorization = `Bearer ${session.value.token}`
  return fetch(`${api}/api/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

async function loadHabits() {
  const version = ++loadVersion
  filter.value = 'Alle'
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
    if (version === loadVersion)
      loadError.value = 'Die Gewohnheiten konnten nicht geladen werden.'
  } finally {
    if (version === loadVersion) loading.value = false
  }
}

function refreshDate() {
  refreshHour()
  today.value = todayInBerlin()
}

onMounted(() => {
  loadHabits()
  dateTimer = window.setInterval(refreshDate, 15_000)
  window.addEventListener('focus', refreshDate)
})
onUnmounted(() => {
  clearTimeout(toast)
  window.clearInterval(dateTimer)
  window.removeEventListener('focus', refreshDate)
})

function resetForm() {
  if (dialog.value === 'habit') close()
  chosen.value = null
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
    const response = await request(
      `auth/${registering ? 'register' : 'login'}`,
      { method: 'POST', body: credentials, authenticate: false },
    )
    if (!response.ok) {
      authError.value =
        {
          400: 'Prüfe Benutzername und Passwort.',
          401: 'Benutzername oder Passwort stimmt nicht.',
          409: 'Dieser Benutzername ist bereits vergeben.',
        }[response.status] ?? 'Die Anmeldung ist gerade fehlgeschlagen.'
      return
    }
    setSession(await response.json())
    close()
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
  chosen.value = icons.value[habit.id] ?? null
  open('habit')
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
  habits.value = habits.value.map((habit) =>
    habit.id === updated.id ? updated : habit,
  )
}

function saveHabit() {
  const id = editingId.value
  return mutate(
    async () => {
      const response = await request(id === null ? 'habits' : `habits/${id}`, {
        method: id === null ? 'POST' : 'PUT',
        body: {
          name: name.value,
          description: description.value,
          targetPerWeek: targetPerWeek.value,
        },
      })
      if (!(await checkResponse(response))) return false
      const saved = await response.json()
      if (id === null) habits.value.push(saved)
      else replaceHabit(saved)
      if (chosen.value !== null) {
        icons.value[saved.id] = chosen.value
        savePreference('habit-icons', JSON.stringify(icons.value))
      }
      filter.value = 'Alle'
      resetForm()
      return true
    },
    id === null ? 'Gewohnheit gespeichert.' : 'Änderungen gespeichert.',
    'Die Gewohnheit konnte nicht gespeichert werden.',
  )
}

function deleteHabit(habit) {
  if (!window.confirm(`„${habit.name}“ löschen?`)) return
  return mutate(
    async () => {
      const response = await request(`habits/${habit.id}`, { method: 'DELETE' })
      if (!(await checkResponse(response))) return false
      habits.value = habits.value.filter(({ id }) => id !== habit.id)
      if (editingId.value === habit.id) resetForm()
      return true
    },
    'Gewohnheit gelöscht.',
    'Die Gewohnheit konnte nicht gelöscht werden.',
  )
}

function completeHabit(habit, completed) {
  const date = today.value
  refreshDate()
  if (date !== today.value) {
    error.value = 'Ein neuer Tag hat begonnen. Wähle die Aktion erneut.'
    return
  }
  return mutate(
    async () => {
      const response = await request(`habits/${habit.id}/completions/${date}`, {
        method: 'PUT',
        body: { completed },
      })
      if (!(await checkResponse(response))) return false
      replaceHabit(await response.json())
      return true
    },
    completed
      ? 'Für heute als erledigt markiert.'
      : 'Der Haken für heute wurde entfernt.',
    'Der Tagesfortschritt konnte nicht gespeichert werden.',
  )
}
</script>
<template>
  <header>
    <div class="shell top">
      <div class="brand">
        <img src="/hero.svg" width="36" alt="" />HabitHero
      </div>
      <nav>
        <button
          v-for="(label, key) in { overview: 'Übersicht', stats: 'Statistik' }"
          :key="key"
          :aria-pressed="view === key"
          @click="view = key"
        >
          <component
            :is="key === 'overview' ? LayoutDashboard : ChartNoAxesColumn"
          />{{ label }}
        </button>
      </nav>
      <div class="tools">
        <button
          class="round"
          :title="
            'Design: ' +
            { auto: 'System', dark: 'Dunkel', light: 'Hell' }[theme]
          "
          aria-label="Farbschema wechseln"
          @click="theme = theme === 'dark' ? 'light' : 'dark'"
        >
          <Sun v-if="theme === 'dark'" /><Moon v-else />
        </button>
        <button
          class="login"
          :disabled="busy || authBusy"
          @click="session ? signOut() : open('account')"
        >
          <LogOut v-if="session" /><LogIn v-else />{{
            session ? 'Abmelden' : 'Anmelden'
          }}
        </button>
      </div>
    </div>
  </header>
  <main class="shell">
    <section class="hero">
      <Landscape />
      <div class="intro">
        <p class="date"><CalendarDays />{{ dateLabel }}</p>
        <h1>
          {{
            view === 'stats'
              ? 'Deine Statistik'
              : greeting + (session ? ', ' + session.username : '') + '!'
          }}
        </h1>
        <p v-if="loading">Deine Gewohnheiten werden geladen …</p>
        <p v-else-if="loadError">Deine Übersicht ist gerade nicht verfügbar.</p>
        <p v-else-if="view === 'stats'">
          {{ weeklyChecks }} Erledigungen diese Woche
        </p>
        <p v-else-if="!habits.length">Leg deine erste Gewohnheit an.</p>
        <p v-else-if="done === habits.length">
          Alles für heute geschafft. Stark!
        </p>
        <p v-else>
          Du hast heute <b>{{ done }} von {{ habits.length }}</b> Gewohnheiten
          erledigt.
        </p>
      </div>
    </section>
    <p v-if="authNotice" role="status">{{ authNotice }}</p>
    <div v-if="loadError" class="panel">
      <p role="alert">{{ loadError }}</p>
      <button class="primary" @click="loadHabits">Erneut versuchen</button>
    </div>
    <div
      v-else-if="!loading"
      class="dashboard"
      :class="{ report: view === 'stats' }"
    >
      <section v-if="view === 'overview'">
        <div class="heading">
          <h2>Meine Gewohnheiten</h2>
          <button
            class="primary"
            @click="newHabit"
            :disabled="busy || authBusy"
          >
            <Plus />Neue Gewohnheit
          </button>
        </div>
        <div class="filters">
          <button
            v-for="f in ['Alle', 'Offen', 'Erledigt']"
            :key="f"
            :aria-pressed="filter === f"
            @click="filter = f"
          >
            {{ f }}
            <small>{{
              f === 'Alle'
                ? habits.length
                : f === 'Offen'
                  ? habits.length - done
                  : done
            }}</small>
          </button>
        </div>
        <HabitList
          v-if="visible.length"
          :habits="visible"
          :icons="icons"
          :week="week"
          :today="today"
          :busy="busy || authBusy"
          @edit="editHabit"
          @delete="deleteHabit"
          @complete="completeHabit"
        />
        <div v-else class="panel empty">
          {{
            !habits.length
              ? 'Starte mit einer kleinen Routine, zum Beispiel 10 Minuten lesen.'
              : filter === 'Offen'
                ? 'Für heute ist alles erledigt!'
                : 'Heute hast du noch nichts abgehakt.'
          }}
        </div>
      </section>
      <WeeklyStats
        :habits="habits"
        :week="week"
        :today="today"
        :goals="goalsReached"
        :expanded="view === 'stats'"
        @expand="view = 'stats'"
      />
    </div>
    <footer>
      <div v-if="!session">
        Öffentliche Demo · Änderungen sind für alle sichtbar.
        <button @click="open('account')" :disabled="busy || authBusy">
          Privates Konto nutzen
        </button>
      </div>
      <div class="legal-links">
        <a href="/impressum.html">Impressum</a>
        <a href="/datenschutz.html">Datenschutz</a>
      </div>
    </footer>
  </main>
  <p
    v-if="(error && !dialog) || status"
    class="toast"
    role="status"
    @click="error = ''"
  >
    {{ error || status }}
  </p>
  <dialog
    ref="modal"
    @cancel.prevent="!busy && !authBusy && close()"
    :aria-label="dialog === 'account' ? 'Konto' : 'Gewohnheit'"
  >
    <AccountForm
      v-if="dialog === 'account'"
      :busy="authBusy"
      :error="authError"
      @submit="authenticate"
      @close="close"
    />
    <form v-if="dialog === 'habit'" class="panel" @submit.prevent="saveHabit">
      <div class="heading">
        <h2>
          {{ editingId === null ? 'Neue Gewohnheit' : 'Gewohnheit bearbeiten' }}
        </h2>
        <button
          type="button"
          class="round"
          aria-label="Schließen"
          @click="close"
          :disabled="busy"
        >
          <X />
        </button>
      </div>
      <p v-if="!session" class="muted">
        Öffentliche Demo · Alle können diesen Eintrag sehen und ändern. Bitte gib keine persönlichen Daten ein.
      </p>
      <label
        >Name<input
          ref="nameInput"
          v-model.trim="name"
          required
          maxlength="100"
          placeholder="z. B. Lesen"
      /></label>
      <label
        >Beschreibung (optional)<textarea
          v-model.trim="description"
          rows="2"
          maxlength="255"
          placeholder="10 Seiten vor dem Schlafen"
        ></textarea>
      </label>
      <label>Wie oft pro Woche?</label>
      <div class="options">
        <button
          type="button"
          v-for="n in 7"
          :key="n"
          :aria-pressed="targetPerWeek === n"
          @click="targetPerWeek = n"
        >
          {{ n }}
        </button>
      </div>
      <label>Symbol auf diesem Gerät</label>
      <div class="options symbols">
        <button
          type="button"
          v-for="(icon, i) in symbols"
          :key="i"
          :class="'tone' + (i % 6)"
          :aria-label="
            [
              'Buch',
              'Hantel',
              'Studium',
              'Wasser',
              'Blatt',
              'Herz',
              'Musik',
              'Schritte',
              'Sonne',
              'Code',
              'Fahrrad',
              'Kaffee',
            ][i]
          "
          :aria-pressed="(chosen ?? suggested(name)) === i"
          @click="chosen = i"
        >
          <component :is="icon" />
        </button>
      </div>
      <p class="error" v-if="error">{{ error }}</p>
      <button
        type="submit"
        class="primary save"
        :disabled="busy || authBusy || !name || !targetPerWeek"
      >
        <Check />Speichern
      </button>
    </form>
  </dialog>
</template>

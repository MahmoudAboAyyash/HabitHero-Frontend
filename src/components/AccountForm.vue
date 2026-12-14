<script setup>
import { ref } from 'vue'

defineProps({ busy: Boolean, error: String })
const emit = defineEmits(['submit', 'close'])
const registering = ref(false)
const username = ref('')
const password = ref('')

function submit() {
  emit('submit', { username: username.value, password: password.value }, registering.value)
  password.value = ''
}
</script>

<template>
  <form class="panel account-form" aria-labelledby="account-title" @submit.prevent="submit">
    <div class="section-heading">
      <h2 id="account-title">{{ registering ? 'Konto erstellen' : 'Anmelden' }}</h2>
      <button type="button" class="secondary" :disabled="busy" @click="emit('close')">Schließen</button>
    </div>
    <p class="muted">Dein Konto hat eine eigene Liste. Die Demo-Liste bleibt öffentlich.</p>
    <div class="form-grid">
      <label>Benutzername
        <input v-model.trim="username" autocomplete="username" required minlength="3" maxlength="32"
          pattern="[A-Za-z0-9._\-]{3,32}" :disabled="busy" />
      </label>
      <label>Passwort
        <input v-model="password" type="password" :autocomplete="registering ? 'new-password' : 'current-password'"
          required minlength="12" maxlength="128" :disabled="busy" />
      </label>
    </div>
    <p v-if="registering" class="muted">Wähle mindestens 12 Zeichen für dein Passwort.</p>
    <p class="muted">
      <a class="privacy-link" href="/datenschutz.html" target="_blank" rel="noopener">
        Datenschutz (neuer Tab)
      </a>
    </p>
    <div class="form-actions">
      <button class="primary" type="submit" :disabled="busy">
        {{ busy ? 'Bitte warten …' : registering ? 'Konto erstellen' : 'Anmelden' }}
      </button>
      <button type="button" class="secondary" :disabled="busy" @click="registering = !registering">
        {{ registering ? 'Zum Login' : 'Neues Konto' }}
      </button>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </form>
</template>

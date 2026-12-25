<template>
  <AuthLayout :title="t('login.welcome')" :subtitle="t('login.subtitle')">
    <div v-if="errorMessage" ref="alertRef" class="auth-alert" role="alert" tabindex="-1">
      {{ errorMessage }}
    </div>

    <form ref="formRef" class="login-form" novalidate @submit.prevent="submit">
      <!-- Email -->
      <div class="field">
        <label for="login-email">{{ t('login.email') }}</label>
        <div class="field-control" :class="{ invalid: emailError }">
          <svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
          <input
            id="login-email"
            required
            :aria-invalid="emailError"
            :aria-describedby="emailError ? 'login-email-error' : undefined"
            v-model="email"
            type="email"
            autocomplete="email"
            :placeholder="t('login.emailPlaceholder')"
            @input="emailError = false"
          />
        </div>
        <Transition name="fade">
          <p v-if="emailError" id="login-email-error" class="field-error">{{ t('login.emailInvalid') }}</p>
        </Transition>
      </div>

      <!-- Password -->
      <div class="field">
        <div class="field-label-row">
          <label for="login-password">{{ t('login.password') }}</label>
          <RouterLink to="/forgot-password" class="field-link">{{ t('login.forgot') }}</RouterLink>
        </div>
        <div class="field-control" :class="{ invalid: passwordError }">
          <svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <input
            id="login-password"
            required
            :aria-invalid="passwordError"
            :aria-describedby="passwordError ? 'login-password-error' : undefined"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            :placeholder="t('login.passwordPlaceholder')"
            @input="passwordError = false"
          />
          <button
            type="button"
            class="field-toggle"
            :aria-label="showPassword ? t('register.hidePassword') : t('register.showPassword')"
            @click="showPassword = !showPassword"
          >
            <svg v-if="!showPassword" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
                  </button>
        </div>
        <Transition name="fade">
          <p v-if="passwordError" id="login-password-error" class="field-error">{{ t('login.passwordRequired') }}</p>
        </Transition>
      </div>

      <!-- Remember -->
      <label class="remember">
        <input v-model="remember" type="checkbox" />
        <span>{{ t('login.remember') }}</span>
      </label>

      <!-- Submit -->
      <button type="submit" class="login-submit" :disabled="loading">
        <span v-if="loading" class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
        {{ loading ? t('login.signingIn') : t('login.signIn') }}
      </button>
      <p v-if="loading && slowConnection" class="slow-hint" role="status" aria-live="polite">
        {{ t('login.slowConnection') }}
      </p>
    </form>

    <!-- Footer links -->
    <div class="auth-footer">
      <p>
        {{ t('login.noAccount') }}
        <router-link :to="{ name: 'student-register' }">{{ t('login.studentRegister') }}</router-link>
      </p>
    </div>
  </AuthLayout>
</template>

<script setup>
import AuthLayout from '../components/AuthLayout.vue'
import { nextTick, computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { t } from '../i18n'
import { login } from '../services/authService'
import { getApiErrorMessage } from '../services/api'
import { setAuth } from '../utils/auth'
import { loadPreferences, preferences, setPreference } from '../utils/preferences'
import { getRoleId, ROLE_IDS } from '../utils/permissions'

const router = useRouter()
const route = useRoute()


const email = ref(preferences.remembered_email || '')
const password = ref('')
const showPassword = ref(false)
const remember = ref(Boolean(preferences.remembered_email))
const loading = ref(false)
const slowConnection = ref(false)
let slowTimer = null
const emailError = ref(false)
const passwordError = ref(false)
const alertRef = ref(null)
const formRef = ref(null)

const errorKey = ref('')
const errorText = ref('')
const errorMessage = computed(() => (errorKey.value ? t(errorKey.value) : errorText.value))

function clearError() {
  errorKey.value = ''
  errorText.value = ''
}

function clearErrors() {
  clearError()
  emailError.value = false
  passwordError.value = false
}

function validateForm() {
  let valid = true

  if (!email.value || !/^\S+@\S+\.\S+$/.test(email.value.trim())) {
    emailError.value = true
    valid = false
  } else {
    emailError.value = false
  }

  if (!password.value) {
    passwordError.value = true
    valid = false
  } else {
    passwordError.value = false
  }

  return valid
}

async function submit() {
  if (loading.value) return
  clearErrors()

  if (!validateForm()) {
    await nextTick()
    formRef.value?.querySelector('[aria-invalid="true"]')?.focus()
    return
  }

  loading.value = true
  slowConnection.value = false
  clearTimeout(slowTimer)
  slowTimer = setTimeout(() => {
    if (loading.value) slowConnection.value = true
  }, 3000)

  try {
    const response = await login({
      email: email.value.trim(),
      password: password.value,
    })

    setAuth({
      token: response.data.access_token,
      user: response.data.user,
    })

    await loadPreferences()
    setPreference('remembered_email', remember.value ? email.value.trim() : null)

    const home =
      getRoleId(response.data.user) === ROLE_IDS.STUDENT
        ? '/my-learning'
        : '/dashboard'

    const redirect =
      typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
        ? route.query.redirect
        : home

    router.push(redirect)
  } catch (err) {
    console.error('Login error:', err)

    if (err.response?.status === 401) {
      errorKey.value = 'login.invalidCredentials'
    } else {
      errorText.value = getApiErrorMessage(err, t('login.loginFailed'))
    }

    await nextTick()
    alertRef.value?.focus()
  } finally {
    loading.value = false
    slowConnection.value = false
    clearTimeout(slowTimer)
  }
}
</script>

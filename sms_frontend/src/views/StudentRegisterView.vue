<template>
  <AuthLayout wide :title="t('register.title')" :subtitle="t('register.subtitle')">
    <div v-if="errorMessage" ref="alertRef" class="auth-alert" role="alert" tabindex="-1">
      {{ errorMessage }}
    </div>

    <form ref="formRef" class="register-form" novalidate @submit.prevent="submit">
      <fieldset class="form-section">
        <legend>{{ t('register.identityTitle') }}</legend>

        <!-- Student code -->
        <div class="field">
          <label for="register-student-code">{{ t('register.studentCode') }}</label>
          <div class="field-control" :class="{ invalid: errors.studentCode }">
            <svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M7 10h5M7 14h3M16 10h1M16 14h1" />
            </svg>
            <input
              id="register-student-code"
              required
              :aria-invalid="errors.studentCode"
              :aria-describedby="errors.studentCode ? 'register-student-code-error' : undefined"
              v-model="form.student_code"
              type="text"
              autocomplete="off"
              :placeholder="t('register.studentCodePlaceholder')"
              @input="errors.studentCode = false"
            />
          </div>
          <Transition name="fade">
            <p v-if="errors.studentCode" id="register-student-code-error" class="field-error">{{ t('register.studentCodeRequired') }}</p>
          </Transition>
        </div>

        <!-- School email -->
        <div class="field">
          <label for="register-email">{{ t('register.email') }}</label>
          <div class="field-control" :class="{ invalid: errors.email }">
            <svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            <input
              id="register-email"
              required
              :aria-invalid="errors.email"
              :aria-describedby="errors.email ? 'register-email-error' : undefined"
              v-model="form.email"
              type="email"
              autocomplete="email"
              @input="errors.email = false"
            />
          </div>
          <Transition name="fade">
            <p v-if="errors.email" id="register-email-error" class="field-error">{{ t('register.emailInvalid') }}</p>
          </Transition>
        </div>

        <!-- Phone -->
        <div class="field">
          <label for="register-phone">{{ t('register.phone') }}</label>
          <div class="field-control" :class="{ invalid: errors.phone }">
            <svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <path d="M7 3h3l1.5 4.5-2 1.4a12 12 0 0 0 5.6 5.6l1.4-2L21 14v3a2 2 0 0 1-2.2 2A16.8 16.8 0 0 1 4 5.2 2 2 0 0 1 6 3z" />
            </svg>
            <input
              id="register-phone"
              required
              :aria-invalid="errors.phone"
              :aria-describedby="errors.phone ? 'register-phone-error' : undefined"
              v-model="form.phone"
              type="tel"
              autocomplete="tel"
              @input="errors.phone = false"
            />
          </div>
          <Transition name="fade">
            <p v-if="errors.phone" id="register-phone-error" class="field-error">{{ t('register.phoneRequired') }}</p>
          </Transition>
        </div>
      </fieldset>

      <fieldset class="form-section">
        <legend>{{ t('register.accountTitle') }}</legend>

        <!-- Username -->
        <div class="field">
          <label for="register-username">{{ t('register.username') }}</label>
          <div class="field-control" :class="{ invalid: errors.username }">
            <svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20a7 7 0 0 1 14 0" />
            </svg>
            <input
              id="register-username"
              required
              :aria-invalid="errors.username"
              :aria-describedby="errors.username ? 'register-username-error' : undefined"
              v-model="form.username"
              type="text"
              autocomplete="username"
              :placeholder="t('register.username')"
              @input="errors.username = false"
            />
          </div>
          <Transition name="fade">
            <p v-if="errors.username" id="register-username-error" class="field-error">{{ t('register.usernameRequired') }}</p>
          </Transition>
        </div>

        <!-- Password -->
        <div class="field">
          <label for="register-password">{{ t('register.password') }}</label>
          <div class="field-control" :class="{ invalid: errors.password }">
            <svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <input
              id="register-password"
              required
              :aria-invalid="errors.password"
              :aria-describedby="errors.password ? 'register-password-error' : undefined"
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              :placeholder="t('register.passwordPlaceholder')"
              @input="errors.password = false"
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
            <p v-if="errors.password" id="register-password-error" class="field-error">{{ t('register.passwordMin') }}</p>
          </Transition>
        </div>
      </fieldset>

      <p class="form-hint">{{ t('register.hint') }}</p>

      <!-- Submit -->
      <button type="submit" class="register-submit" :disabled="loading">
        <span v-if="loading" class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
        {{ loading ? t('register.submitting') : t('register.submit') }}
      </button>
      <p v-if="loading && slowConnection" class="slow-hint" role="status" aria-live="polite">
        {{ t('register.slowConnection') }}
      </p>
    </form>

    <!-- Footer links -->
    <div class="auth-footer">
      <p>
        {{ t('register.haveAccount') }}
        <router-link :to="{ name: 'login' }">{{ t('register.loginLink') }}</router-link>
      </p>
    </div>
  </AuthLayout>
</template>

<script setup>
import AuthLayout from '../components/AuthLayout.vue'
import { nextTick, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { t } from '../i18n'
import { registerStudent } from '../services/authService'
import { getApiErrorMessage } from '../services/api'
import { getUser, isAuthenticated, setAuth } from '../utils/auth'
import { loadPreferences } from '../utils/preferences'
import { getRoleId, ROLE_IDS } from '../utils/permissions'

const router = useRouter()

// Keep the payload limited to the five fields in the registration contract.
const form = reactive({
  student_code: '',
  email: '',
  phone: '',
  username: '',
  password: '',
})

const showPassword = ref(false)
const loading = ref(false)
const slowConnection = ref(false)
let slowTimer = null
const errorMessage = ref('')
const alertRef = ref(null)
const formRef = ref(null)

const errors = reactive({
  studentCode: false,
  email: false,
  phone: false,
  username: false,
  password: false,
})

// The route is public, but a student who is already signed in belongs in their
// learning space rather than on a second registration form.
onMounted(() => {
  if (isAuthenticated() && getRoleId(getUser()) === ROLE_IDS.STUDENT) {
    router.replace('/my-learning')
  }
})

function clearError() {
  errorMessage.value = ''
}

function clearErrors() {
  clearError()
  errors.studentCode = false
  errors.email = false
  errors.phone = false
  errors.username = false
  errors.password = false
}

function validateForm() {
  let valid = true

  errors.studentCode = !form.student_code.trim()
  errors.email = !form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())
  errors.phone = !form.phone.trim()
  errors.username = !form.username.trim()
  errors.password = form.password.length < 8

  if (
    errors.studentCode ||
    errors.email ||
    errors.phone ||
    errors.username ||
    errors.password
  ) {
    valid = false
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

  // The API trims and normalizes phone numbers; send only the contract fields.
  form.student_code = form.student_code.trim()
  form.email = form.email.trim()
  form.phone = form.phone.trim()
  form.username = form.username.trim()

  loading.value = true
  slowConnection.value = false
  clearTimeout(slowTimer)
  slowTimer = setTimeout(() => {
    if (loading.value) slowConnection.value = true
  }, 3000)

  try {
    const response = await registerStudent(form)

    setAuth({
      token: response.data.access_token,
      user: response.data.user,
    })

    await loadPreferences()
    router.push('/my-learning')
  } catch (err) {
    console.error('Student registration error:', err)
    errorMessage.value = getApiErrorMessage(err, t('register.failed'))
    await nextTick()
    alertRef.value?.focus()
  } finally {
    loading.value = false
    slowConnection.value = false
    clearTimeout(slowTimer)
  }
}
</script>

<template>
  <AuthLayout :title="t('recovery.reset')" :subtitle="t('recovery.resetHelp')">
    <div v-if="successMessage" class="auth-alert auth-alert--success" role="status">
      <span>{{ successMessage }}</span>
    </div>
    <div v-else-if="errorMessage" class="auth-alert auth-alert--error" role="alert">
      <span>{{ errorMessage }}</span>
    </div>

    <form v-if="!successMessage" class="auth-form" @submit.prevent="submit">
      <label class="auth-label" for="reset-email">{{ t('login.email') }}</label>
      <input
        id="reset-email"
        v-model="email"
        class="auth-input"
        type="email"
        autocomplete="email"
        placeholder="name@school.com"
        required
      />

      <label class="auth-label" for="reset-code">{{ t('recovery.code') }}</label>
      <input
        id="reset-code"
        v-model="code"
        class="auth-input"
        type="text"
        inputmode="numeric"
        autocomplete="one-time-code"
        :placeholder="t('recovery.digits')"
        maxlength="6"
        required
      />

      <label class="auth-label" for="reset-password">{{ t('recovery.password') }}</label>
      <input
        id="reset-password"
        v-model="password"
        class="auth-input"
        type="password"
        autocomplete="new-password"
        :placeholder="t('register.passwordPlaceholder')"
        minlength="8"
        required
      />

      <label class="auth-label" for="reset-password-confirm">{{ t('recovery.confirm') }}</label>
      <input
        id="reset-password-confirm"
        v-model="confirmPassword"
        class="auth-input"
        type="password"
        autocomplete="new-password"
        :placeholder="t('recovery.repeat')"
        minlength="8"
        required
      />

      <button class="auth-submit" type="submit" :disabled="loading">
        <span v-if="loading">{{ t('recovery.resetting') }}</span>
        <span v-else>{{ t('recovery.reset') }}</span>
      </button>
    </form>

    <p class="auth-footer">
      <RouterLink to="/forgot-password" class="auth-link">{{ t('recovery.resend') }}</RouterLink>
      <span> · </span>
      <RouterLink to="/login" class="auth-link">{{ t('recovery.back') }}</RouterLink>
    </p>
  </AuthLayout>
</template>

<script setup>
import { t } from '../i18n'
import AuthLayout from '../components/AuthLayout.vue'
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { resetPassword } from '../services/authService'
import { getApiErrorMessage } from '../services/api'

const route = useRoute()
const initialEmail = typeof route.query.email === 'string' ? route.query.email : ''

const email = ref(initialEmail)
const code = ref('')
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

async function submit() {
  errorMessage.value = ''
  successMessage.value = ''

  const normalizedCode = code.value.trim()
  if (!/^\d{6}$/.test(normalizedCode)) {
    errorMessage.value = t('recovery.invalid')
    return
  }
  if (password.value.length < 8) {
    errorMessage.value = t('register.passwordMin')
    return
  }
  if (password.value !== confirmPassword.value) {
    errorMessage.value = t('recovery.mismatch')
    return
  }

  loading.value = true
  try {
    const { data } = await resetPassword({
      email: email.value.trim(),
      code: normalizedCode,
      new_password: password.value,
    })
    successMessage.value =
      data?.message || t('recovery.done')
    code.value = ''
    password.value = ''
    confirmPassword.value = ''
  } catch (error) {
    errorMessage.value = getApiErrorMessage(
      error,
      t('recovery.failed'),
    )
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-brand">
        <div class="auth-brand-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 1 1 8 0v4" />
          </svg>
        </div>
        <div>
          <p class="auth-brand-name">EduCore</p>
          <p class="auth-brand-sub">Set a new password</p>
        </div>
      </div>

      <h1 class="auth-title">Reset password</h1>
      <p class="auth-subtitle">
        Enter the 6-digit code sent to your email, then choose a new password.
      </p>

      <div v-if="successMessage" class="auth-alert auth-alert--success" role="status">
        <span>{{ successMessage }}</span>
      </div>
      <div v-else-if="errorMessage" class="auth-alert auth-alert--error" role="alert">
        <span>{{ errorMessage }}</span>
      </div>

      <form v-if="!successMessage" class="auth-form" @submit.prevent="submit">
        <label class="auth-label" for="reset-email">Email</label>
        <input
          id="reset-email"
          v-model="email"
          class="auth-input"
          type="email"
          autocomplete="email"
          placeholder="name@school.com"
          required
        />

        <label class="auth-label" for="reset-code">Reset code</label>
        <input
          id="reset-code"
          v-model="code"
          class="auth-input"
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          placeholder="6-digit code"
          maxlength="6"
          required
        />

        <label class="auth-label" for="reset-password">New password</label>
        <input
          id="reset-password"
          v-model="password"
          class="auth-input"
          type="password"
          autocomplete="new-password"
          placeholder="At least 8 characters"
          minlength="8"
          required
        />

        <label class="auth-label" for="reset-password-confirm">Confirm new password</label>
        <input
          id="reset-password-confirm"
          v-model="confirmPassword"
          class="auth-input"
          type="password"
          autocomplete="new-password"
          placeholder="Re-enter your new password"
          minlength="8"
          required
        />

        <button class="auth-submit" type="submit" :disabled="loading">
          <span v-if="loading">Resetting...</span>
          <span v-else>Reset password</span>
        </button>
      </form>

      <p class="auth-footer">
        <RouterLink to="/forgot-password" class="auth-link">Send a new code</RouterLink>
        <span> · </span>
        <RouterLink to="/login" class="auth-link">Back to sign in</RouterLink>
      </p>
    </div>
  </div>
</template>

<script setup>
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
    errorMessage.value = 'Enter the 6-digit code from your email.'
    return
  }
  if (password.value.length < 8) {
    errorMessage.value = 'New password must be at least 8 characters long.'
    return
  }
  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Passwords do not match.'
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
      data?.message || 'Password has been reset successfully. You can now sign in.'
    code.value = ''
    password.value = ''
    confirmPassword.value = ''
  } catch (error) {
    errorMessage.value = getApiErrorMessage(
      error,
      'Unable to reset password. The code may be invalid or expired.',
    )
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%);
}
.auth-card {
  width: 100%;
  max-width: 440px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  padding: 28px;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
}
.auth-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}
.auth-brand-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #2563eb;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}
.auth-brand-icon svg { width: 22px; height: 22px; }
.auth-brand-name { margin: 0; font-weight: 700; color: #0f172a; }
.auth-brand-sub { margin: 2px 0 0; font-size: 13px; color: #64748b; }
.auth-title { margin: 0; font-size: 24px; color: #0f172a; }
.auth-subtitle { margin: 10px 0 20px; color: #475569; line-height: 1.6; font-size: 14px; }
.auth-form { display: flex; flex-direction: column; gap: 10px; }
.auth-label { font-size: 14px; font-weight: 600; color: #334155; }
.auth-input {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 14px;
  outline: none;
}
.auth-input:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.12); }
.auth-submit {
  margin-top: 8px;
  padding: 12px 16px;
  border: 0;
  border-radius: 10px;
  background: #2563eb;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.auth-submit:disabled { opacity: 0.7; cursor: default; }
.auth-alert {
  padding: 12px 14px;
  border-radius: 10px;
  font-size: 14px;
  margin-bottom: 16px;
}
.auth-alert--success { background: #ecfdf5; color: #166534; border: 1px solid #bbf7d0; }
.auth-alert--error { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
.auth-footer { margin: 18px 0 0; font-size: 14px; color: #475569; text-align: center; }
.auth-link { color: #2563eb; text-decoration: none; font-weight: 600; }
</style>

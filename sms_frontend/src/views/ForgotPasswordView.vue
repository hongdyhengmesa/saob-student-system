<template>
  <AuthLayout :title="t('recovery.forgot')" :subtitle="t('recovery.forgotHelp')">
    <div v-if="successMessage" class="auth-alert auth-alert--success" role="status">
      <span>{{ successMessage }}</span>
    </div>
    <div v-else-if="errorMessage" class="auth-alert auth-alert--error" role="alert">
      <span>{{ errorMessage }}</span>
    </div>

    <form class="auth-form" @submit.prevent="submit">
      <label class="auth-label" for="forgot-email">{{ t('login.email') }}</label>
      <input
        id="forgot-email"
        v-model="email"
        class="auth-input"
        type="email"
        autocomplete="email"
        placeholder="name@school.com"
        required
      />

      <button class="auth-submit" type="submit" :disabled="loading">
        <span v-if="loading">{{ t('recovery.sending') }}</span>
        <span v-else>{{ t('recovery.send') }}</span>
      </button>
    </form>

    <p class="auth-footer">
      <RouterLink :to="resetLink" class="auth-link">{{ t('recovery.have') }}</RouterLink>
      <span> · </span>
      <RouterLink to="/login" class="auth-link">{{ t('recovery.back') }}</RouterLink>
    </p>
  </AuthLayout>
</template>

<script setup>
import { t } from '../i18n'
import AuthLayout from '../components/AuthLayout.vue'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { forgotPassword } from '../services/authService'
import { getApiErrorMessage } from '../services/api'

const router = useRouter()
const email = ref('')
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const resetLink = computed(() => ({
  path: '/reset-password',
  query: email.value.trim() ? { email: email.value.trim() } : {},
}))

async function submit() {
  errorMessage.value = ''
  successMessage.value = ''
  loading.value = true
  try {
    const { data } = await forgotPassword({ email: email.value.trim() })
    successMessage.value =
      data?.message ||
      t('recovery.sent')
    // Take the student to the reset page so they can enter the code.
    router.push({ path: '/reset-password', query: { email: email.value.trim() } })
  } catch (error) {
    errorMessage.value = getApiErrorMessage(
      error,
      t('recovery.sendFailed'),
    )
  } finally {
    loading.value = false
  }
}
</script>

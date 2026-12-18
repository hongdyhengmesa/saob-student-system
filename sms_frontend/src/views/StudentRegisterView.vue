<template>
  <div class="register-page">
    <!-- Language switch (works on both panes) -->
    <div class="register-lang">
      <LanguageSwitcher variant="dark" />
    </div>

    <!-- ───────────────────────── Brand panel ───────────────────────── -->
    <aside class="register-brand">
      <div class="brand-pattern" aria-hidden="true"></div>
      <div class="brand-orb brand-orb--one" aria-hidden="true"></div>
      <div class="brand-orb brand-orb--two" aria-hidden="true"></div>

      <div class="brand-top">
        <router-link :to="{ name: 'login' }" class="brand-logo">
          <img :src="logoUrl" alt="EduCore" class="brand-logo-img" />
          <span class="brand-logo-text">Edu<span>Core</span></span>
        </router-link>

        <span class="brand-tagline">{{ t('topbar.pages.studentRegister') }}</span>
      </div>

      <div class="brand-middle">
        <p class="brand-eyebrow">
          <span class="brand-dot"></span>
          {{ t('register.secure') }}
        </p>

        <h1 class="brand-title">
          {{ t('register.leftTitle') }}<br />
          <em>{{ t('register.leftTitleAccent') }}</em>
        </h1>

        <p class="brand-subtitle">{{ t('register.leftSubtitle') }}</p>
      </div>

      <div class="brand-bottom">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <rect x="5" y="10" width="14" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
        <span>{{ t('register.secure') }}</span>
      </div>
    </aside>

    <!-- ───────────────────────── Form panel ───────────────────────── -->
    <main class="register-main">
      <div class="register-main-inner">
        <!-- Mobile header -->
        <div class="mobile-brand">
          <router-link :to="{ name: 'login' }" class="brand-logo">
            <img :src="logoUrl" alt="EduCore" class="brand-logo-img brand-logo-img--sm" />
            <span class="brand-logo-text brand-logo-text--dark">Edu<span>Core</span></span>
          </router-link>
        </div>

        <div class="register-card">
          <div class="register-heading">
            <span class="heading-rule" aria-hidden="true"></span>
            <h1>{{ t('register.title') }}</h1>
            <p>{{ t('register.subtitle') }}</p>
          </div>

          <!-- Error alert -->
          <Transition name="slide-down">
            <div v-if="errorMessage" class="register-alert" role="alert">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5M12 16.5v.01" />
              </svg>
              <span>{{ errorMessage }}</span>
              <button type="button" aria-label="Close" @click="clearError">×</button>
            </div>
          </Transition>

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
                    v-model="form.student_code"
                    type="text"
                    autocomplete="off"
                    :placeholder="t('register.studentCodePlaceholder')"
                    @input="errors.studentCode = false"
                  />
                </div>
                <Transition name="fade">
                  <p v-if="errors.studentCode" class="field-error">{{ t('register.studentCodeRequired') }}</p>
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
                    v-model="form.email"
                    type="email"
                    autocomplete="email"
                    @input="errors.email = false"
                  />
                </div>
                <Transition name="fade">
                  <p v-if="errors.email" class="field-error">{{ t('register.emailInvalid') }}</p>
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
                    v-model="form.phone"
                    type="tel"
                    autocomplete="tel"
                    @input="errors.phone = false"
                  />
                </div>
                <Transition name="fade">
                  <p v-if="errors.phone" class="field-error">{{ t('register.phoneRequired') }}</p>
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
                    v-model="form.username"
                    type="text"
                    autocomplete="username"
                    :placeholder="t('register.username')"
                    @input="errors.username = false"
                  />
                </div>
                <Transition name="fade">
                  <p v-if="errors.username" class="field-error">{{ t('register.usernameRequired') }}</p>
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
                    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
                      <path d="M3 3l18 18" />
                      <path d="M10.6 6.1A9.9 9.9 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.2 3.8M6.6 6.7A16.8 16.8 0 0 0 2.5 12S6 18 12 18a9.6 9.6 0 0 0 3.4-.6" />
                      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                    </svg>
                  </button>
                </div>
                <Transition name="fade">
                  <p v-if="errors.password" class="field-error">{{ t('register.passwordMin') }}</p>
                </Transition>
              </div>
            </fieldset>

            <p class="form-hint">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5M12 8v.01" />
              </svg>
              {{ t('register.hint') }}
            </p>

            <!-- Submit -->
            <button type="submit" class="register-submit" :disabled="loading">
              <span v-if="loading" class="spinner"></span>
              <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {{ loading ? t('register.submitting') : t('register.submit') }}
            </button>
            <p v-if="loading && slowConnection" class="slow-hint" role="status" aria-live="polite">
              {{ t('register.slowConnection') }}
            </p>
          </form>

          <!-- Footer links -->
          <div class="register-footer">
            <p>
              {{ t('register.haveAccount') }}
              <router-link :to="{ name: 'login' }">{{ t('register.loginLink') }}</router-link>
            </p>
            <router-link :to="{ name: 'login' }" class="back-home">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              {{ t('register.backHome') }}
            </router-link>
          </div>
        </div>

        <div class="register-trust">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          {{ t('register.secure') }}
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import LanguageSwitcher from '../components/LanguageSwitcher.vue'
import logoUrl from '../assets/logo.png'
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
  clearErrors()

  if (!validateForm()) {
    errorMessage.value = t('register.fixErrors')
    shake()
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
    shake()
  } finally {
    loading.value = false
    slowConnection.value = false
    clearTimeout(slowTimer)
  }
}

function shake() {
  const el = formRef.value
  if (!el) return

  el.classList.remove('animate-shake')
  // Restart the CSS animation.
  void el.offsetWidth
  el.classList.add('animate-shake')
  setTimeout(() => el.classList.remove('animate-shake'), 500)
}
</script>

<style scoped>
.register-page {
  --paper: #fbf8f2;
  --paper-deep: #f4eee2;
  --card: #fffdf9;
  --ink: #1a2b25;
  --ink-soft: #40544b;
  --muted: #718078;
  --line: #e6dfd1;
  --forest: #173f35;
  --forest-deep: #103027;
  --accent: #d9663f;
  --accent-deep: #b74f2e;
  --gold: #e7b24c;

  position: relative;
  display: grid;
  grid-template-columns: 1fr;
  min-height: 100vh;
  background: var(--paper);
}

.register-lang {
  position: absolute;
  top: 18px;
  right: 18px;
  z-index: 30;
}

/* ───────────────────── Brand panel ───────────────────── */
.register-brand {
  position: relative;
  display: none;
  flex-direction: column;
  justify-content: space-between;
  gap: 32px;
  padding: 44px 52px 40px;
  overflow: hidden;
  color: #fff8ec;
  background:
    radial-gradient(90% 70% at 88% 4%, rgba(231, 178, 76, 0.16), transparent 58%),
    linear-gradient(155deg, #173f35 0%, #103027 55%, #0b241d 100%);
}

.brand-pattern {
  position: absolute;
  inset: 0;
  opacity: 0.5;
  background-image: radial-gradient(circle at 1px 1px, rgba(255, 248, 236, 0.16) 1px, transparent 0);
  background-size: 26px 26px;
  mask-image: linear-gradient(160deg, rgba(0, 0, 0, 0.8), transparent 72%);
  -webkit-mask-image: linear-gradient(160deg, rgba(0, 0, 0, 0.8), transparent 72%);
  pointer-events: none;
}

.brand-orb {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.brand-orb--one {
  width: 420px;
  height: 420px;
  top: -170px;
  right: -130px;
  border: 1px solid rgba(231, 178, 76, 0.16);
  box-shadow: 0 0 0 60px rgba(231, 178, 76, 0.03), 0 0 0 120px rgba(231, 178, 76, 0.02);
}

.brand-orb--two {
  width: 300px;
  height: 300px;
  left: -140px;
  bottom: -130px;
  background: radial-gradient(circle, rgba(217, 102, 63, 0.22), transparent 70%);
}

.brand-top,
.brand-middle,
.brand-bottom {
  position: relative;
  z-index: 2;
}

.brand-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
}

.brand-logo-img {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  object-fit: contain;
  flex-shrink: 0;
}

.brand-logo-img--sm {
  width: 34px;
  height: 34px;
  border-radius: 9px;
}

.brand-logo-text {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #fff8ec;
}

.brand-logo-text span {
  color: var(--gold);
}

.brand-logo-text--dark {
  color: var(--ink);
}

.brand-logo-text--dark span {
  color: var(--accent-deep);
}

.brand-tagline {
  padding: 7px 13px;
  border: 1px solid rgba(255, 248, 236, 0.2);
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: rgba(255, 248, 236, 0.8);
  background: rgba(255, 248, 236, 0.06);
  white-space: nowrap;
}

.brand-middle {
  max-width: 500px;
}

.brand-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 22px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: rgba(255, 248, 236, 0.72);
}

.brand-eyebrow .brand-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--gold);
  box-shadow: 0 0 0 4px rgba(231, 178, 76, 0.16);
}

.brand-title {
  margin: 0 0 18px;
  font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: clamp(38px, 4vw, 54px);
  font-weight: 400;
  line-height: 1.16;
  letter-spacing: -0.01em;
}

.brand-title em {
  font-style: italic;
  color: var(--gold);
}

.brand-subtitle {
  max-width: 450px;
  margin: 0;
  font-size: 14.5px;
  line-height: 1.8;
  color: rgba(233, 241, 236, 0.74);
}

.brand-bottom {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 26px;
  border-top: 1px solid rgba(255, 248, 236, 0.14);
  font-size: 12px;
  font-weight: 600;
  color: rgba(255, 248, 236, 0.78);
}

.brand-bottom svg {
  width: 17px;
  height: 17px;
  color: var(--gold);
}

/* ───────────────────── Form panel ───────────────────── */
.register-main {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 72px 20px 40px;
  background:
    radial-gradient(90% 60% at 100% 0%, var(--paper-deep) 0%, transparent 62%),
    var(--paper);
}

.register-main-inner {
  width: 100%;
  max-width: 480px;
}

.mobile-brand {
  display: flex;
  justify-content: center;
  margin-bottom: 28px;
}

.register-card {
  position: relative;
  width: 100%;
  padding: 38px 38px 32px;
  border: 1px solid var(--line);
  border-radius: 24px;
  background: var(--card);
  box-shadow: 0 28px 60px -40px rgba(16, 48, 39, 0.5), 0 4px 14px -8px rgba(16, 48, 39, 0.14);
}

.register-card::before {
  content: '';
  position: absolute;
  top: -1px;
  left: 38px;
  width: 54px;
  height: 3px;
  border-radius: 0 0 3px 3px;
  background: var(--accent);
}

.register-heading {
  margin-bottom: 26px;
}

.heading-rule {
  display: block;
  width: 26px;
  height: 2px;
  margin-bottom: 16px;
  background: var(--gold);
}

.register-heading h1 {
  margin: 0 0 8px;
  font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: 34px;
  font-weight: 400;
  line-height: 1.2;
  color: var(--ink);
}

.register-heading p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--muted);
}

.register-alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 18px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid #f0c9bd;
  background: #fdf1ed;
  color: var(--accent-deep);
  font-size: 13px;
  line-height: 1.5;
}

.register-alert svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  margin-top: 1px;
}

.register-alert span {
  flex: 1;
}

.register-alert button {
  border: 0;
  background: transparent;
  color: var(--accent);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.register-form {
  display: grid;
  gap: 20px;
}

.form-section {
  display: grid;
  gap: 17px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.form-section legend {
  width: 100%;
  margin-bottom: 14px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--line);
  font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: 17px;
  color: var(--forest);
}

.field label {
  display: inline-block;
  margin-bottom: 8px;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-soft);
}

.field-control {
  position: relative;
  display: flex;
  align-items: center;
  height: 50px;
  overflow: hidden;
  border-radius: 12px;
  border: 1.5px solid var(--line);
  background: #fdfaf4;
  transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
}

.field-control:focus-within {
  border-color: var(--forest);
  background: #ffffff;
  box-shadow: 0 0 0 4px rgba(23, 63, 53, 0.1);
}

.field-control.invalid {
  border-color: #e6a795;
  background: #fff9f7;
}

.field-icon {
  width: 18px;
  height: 18px;
  margin-left: 15px;
  color: #a3ada6;
  flex-shrink: 0;
}

.field-control:focus-within .field-icon {
  color: var(--forest);
}

.field-control input {
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  height: 100%;
  padding: 0 14px 0 10px;
  border: 0;
  outline: none;
  background: transparent;
  font-size: 14px;
  color: var(--ink);
  text-overflow: ellipsis;
}

.field-control input::placeholder {
  color: #a3ada6;
}

.field-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  margin-right: 8px;
  flex-shrink: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #a3ada6;
  cursor: pointer;
  transition: color 0.15s, background 0.15s;
}

.field-toggle:hover {
  color: var(--forest);
  background: var(--paper-deep);
}

.field-toggle svg {
  width: 18px;
  height: 18px;
}

.field-error {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--accent-deep);
}

.slow-hint {
  margin: -4px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
  text-align: center;
}

.form-hint {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: -4px 0 0;
  padding: 11px 13px;
  border-radius: 10px;
  background: #f7f1e4;
  color: var(--ink-soft);
  font-size: 11.5px;
  line-height: 1.6;
}

.form-hint svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  margin-top: 1px;
  color: #b4832a;
}

.register-submit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  height: 52px;
  border: 0;
  border-radius: 12px;
  background: var(--forest);
  color: #fff8ec;
  font-size: 14.5px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 16px 28px -16px rgba(23, 63, 53, 0.9);
  transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease, opacity 0.16s ease;
}

.register-submit:hover:not(:disabled) {
  transform: translateY(-1px);
  background: #1d4b3f;
  box-shadow: 0 20px 34px -16px rgba(23, 63, 53, 0.95);
}

.register-submit:active:not(:disabled) {
  transform: translateY(0);
}

.register-submit:disabled {
  opacity: 0.72;
  cursor: not-allowed;
  box-shadow: none;
}

.register-submit svg {
  width: 18px;
  height: 18px;
  color: var(--gold);
}

.spinner {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid rgba(255, 248, 236, 0.45);
  border-top-color: var(--gold);
  animation: spin 0.75s linear infinite;
}

.register-footer {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
  text-align: center;
}

.register-footer p {
  margin: 0 0 12px;
  font-size: 12.5px;
  color: var(--muted);
}

.register-footer p a {
  font-weight: 700;
  color: var(--accent-deep);
  text-decoration: none;
}

.register-footer p a:hover {
  text-decoration: underline;
}

.back-home {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  color: var(--ink-soft);
  text-decoration: none;
  transition: color 0.15s;
}

.back-home:hover {
  color: var(--accent-deep);
}

.back-home svg {
  width: 14px;
  height: 14px;
}

.register-trust {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-top: 22px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
}

.register-trust svg {
  width: 14px;
  height: 14px;
  color: var(--forest);
}

/* ───────────────────── Motion ───────────────────── */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-7px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(3px); }
}

.animate-shake {
  animation: shake 0.42s ease-in-out;
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ───────────────────── Responsive ───────────────────── */
@media (max-width: 1023px) {
  .register-lang {
    top: 14px;
    right: 14px;
  }
}

@media (min-width: 1024px) {
  .register-page {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  }

  .register-brand {
    display: flex;
    min-height: 100vh;
  }

  .register-main {
    min-height: 100vh;
    padding: 56px 56px 40px;
  }

  .mobile-brand {
    display: none;
  }

  .register-lang {
    top: 22px;
    right: 26px;
  }
}

@media (min-width: 1280px) {
  .register-brand {
    padding: 52px 64px 44px;
  }

  .register-main {
    padding: 56px 80px 40px;
  }
}

@media (max-width: 480px) {
  .register-main {
    padding: 72px 16px 32px;
  }

  .register-card {
    padding: 30px 22px 26px;
    border-radius: 20px;
  }

  .register-card::before {
    left: 22px;
  }

  .register-heading h1 {
    font-size: 30px;
  }
}
</style>

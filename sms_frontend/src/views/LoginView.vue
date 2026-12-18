<template>
  <div class="login-page">
    <!-- Language switch (works on both panes) -->
    <div class="login-lang">
      <LanguageSwitcher variant="dark" />
    </div>

    <!-- ───────────────────────── Brand panel ───────────────────────── -->
    <aside class="login-brand">
      <div class="brand-pattern" aria-hidden="true"></div>
      <div class="brand-orb brand-orb--one" aria-hidden="true"></div>
      <div class="brand-orb brand-orb--two" aria-hidden="true"></div>

      <div class="brand-top">
        <router-link :to="{ name: 'login' }" class="brand-logo">
          <img src="/logo.png" alt="EduCore" class="brand-logo-img brand-logo-img--left" />
        </router-link>

        <span class="brand-tagline">{{ t('login.tagline') }}</span>
      </div>

      <div class="brand-middle">
        <p class="brand-eyebrow">
          <span class="brand-dot"></span>
          {{ t('login.trustedBy') }}
        </p>

        <h1 class="brand-title">
          {{ t('login.leftTitle') }}<br />
          <em>{{ t('login.leftTitleAccent') }}</em>
        </h1>

        <p class="brand-subtitle">{{ t('login.leftSubtitle') }}</p>

        <ul class="brand-features">
          <li>
            <span class="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                <rect x="3" y="4" width="18" height="17" rx="2" />
                <path d="M8 2v4M16 2v4M3 10h18M8 14h2M14 14h2M8 17h2M14 17h2" />
              </svg>
            </span>
            {{ t('login.features.attendance') }}
          </li>
          <li>
            <span class="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </span>
            {{ t('login.features.grades') }}
          </li>
          <li>
            <span class="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                <path d="M3 3v18h18" />
                <path d="M7 15l4-4 3 3 5-6" />
              </svg>
            </span>
            {{ t('login.features.reports') }}
          </li>
        </ul>
      </div>

      <div class="brand-bottom">
        <div class="brand-stat">
          <strong>840K+</strong>
          <span>{{ t('login.heroStatStudents') }}</span>
        </div>
        <div class="brand-divider"></div>
        <div class="brand-stat">
          <strong>99.9%</strong>
          <span>{{ t('login.heroStatUptime') }}</span>
        </div>
        <div class="brand-avatars" aria-hidden="true">
          <span
            v-for="(avatar, i) in brandAvatars"
            :key="avatar.initials"
            :style="{ background: avatar.bg, color: avatar.color, zIndex: brandAvatars.length - i }"
          >{{ avatar.initials }}</span>
        </div>
      </div>
    </aside>

    <!-- ───────────────────────── Form panel ───────────────────────── -->
    <main class="login-main">
      <div class="login-main-inner">
        <!-- Mobile header -->
        <div class="mobile-brand">
          <router-link :to="{ name: 'login' }" class="brand-logo">
            <img :src="logoUrl" alt="EduCore" class="brand-logo-img brand-logo-img--sm" />
            <span class="brand-logo-text brand-logo-text--dark">Edu<span>Core</span></span>
          </router-link>
        </div>

        <div class="login-card">
          <div class="login-heading">
            <span class="heading-rule" aria-hidden="true"></span>
            <h1>{{ t('login.welcome') }}</h1>
            <p>{{ t('login.subtitle') }}</p>
          </div>

          <!-- Error alert -->
          <Transition name="slide-down">
            <div v-if="errorMessage" class="login-alert" role="alert">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5M12 16.5v.01" />
              </svg>
              <span>{{ errorMessage }}</span>
              <button type="button" aria-label="Close" @click="clearError">×</button>
            </div>
          </Transition>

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
                  v-model="email"
                  type="email"
                  autocomplete="email"
                  :placeholder="t('login.emailPlaceholder')"
                  @input="emailError = false"
                />
              </div>
              <Transition name="fade">
                <p v-if="emailError" class="field-error">{{ t('login.emailInvalid') }}</p>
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
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  :placeholder="t('login.passwordPlaceholder')"
                  @input="passwordError = false"
                />
                <button
                  type="button"
                  class="field-toggle"
                  :aria-label="showPassword ? 'Hide password' : 'Show password'"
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
                <p v-if="passwordError" class="field-error">{{ t('login.passwordRequired') }}</p>
              </Transition>
            </div>

            <!-- Remember -->
            <label class="remember">
              <input v-model="remember" type="checkbox" />
              <span>{{ t('login.remember') }}</span>
            </label>

            <!-- Submit -->
            <button type="submit" class="login-submit" :disabled="loading">
              <span v-if="loading" class="spinner"></span>
              <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <path d="M11 16l-4-4m0 0l4-4m-4 4h14" />
                <path d="M18 16v2a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2" opacity=".45" />
              </svg>
              {{ loading ? t('login.signingIn') : t('login.signIn') }}
            </button>
            <p v-if="loading && slowConnection" class="slow-hint" role="status" aria-live="polite">
              {{ t('login.slowConnection') }}
            </p>
          </form>

          <!-- Footer links -->
          <div class="login-footer">
            <p>
              {{ t('login.noAccount') }}
              <router-link :to="{ name: 'student-register' }">{{ t('login.studentRegister') }}</router-link>
            </p>
            <router-link :to="{ name: 'login' }" class="back-home">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              {{ t('login.backHome') }}
            </router-link>
          </div>
        </div>

        <div class="login-trust">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          {{ t('login.secure') }}
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import LanguageSwitcher from '../components/LanguageSwitcher.vue'
import logoUrl from '../assets/logo.png'
import { t } from '../i18n'
import { login } from '../services/authService'
import { getApiErrorMessage } from '../services/api'
import { setAuth } from '../utils/auth'
import { loadPreferences, preferences, setPreference } from '../utils/preferences'
import { getRoleId, ROLE_IDS } from '../utils/permissions'

const router = useRouter()
const route = useRoute()

const brandAvatars = [
  { initials: 'MC', bg: '#f9e9e1', color: '#c25732' },
  { initials: 'JO', bg: '#e8f1ec', color: '#2f6f5e' },
  { initials: 'PM', bg: '#f8eed8', color: '#b4832a' },
  { initials: 'SL', bg: '#e9eaf5', color: '#5d5f9c' },
]

const email = ref(preferences.remembered_email || '')
const password = ref('')
const showPassword = ref(false)
const remember = ref(Boolean(preferences.remembered_email))
const loading = ref(false)
const slowConnection = ref(false)
let slowTimer = null
const emailError = ref(false)
const passwordError = ref(false)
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

  if (!email.value || !/^\S+@\S+\.\S+$/.test(email.value)) {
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
  clearErrors()

  if (!validateForm()) {
    errorKey.value = 'login.fixErrors'
    shake()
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
.login-page {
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

.login-lang {
  position: absolute;
  top: 18px;
  right: 18px;
  z-index: 30;
}

/* ───────────────────── Brand panel ───────────────────── */
.login-brand {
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

.brand-logo-img--left {
  width: 56px;
  height: 56px;
  border-radius: 14px;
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
  max-width: 490px;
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
  max-width: 430px;
  margin: 0 0 32px;
  font-size: 14.5px;
  line-height: 1.8;
  color: rgba(233, 241, 236, 0.74);
}

.brand-features {
  display: grid;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.brand-features li {
  display: flex;
  align-items: center;
  gap: 13px;
  font-size: 13.5px;
  font-weight: 500;
  color: rgba(255, 248, 236, 0.92);
}

.feature-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 10px;
  color: var(--gold);
  background: rgba(255, 248, 236, 0.08);
  border: 1px solid rgba(255, 248, 236, 0.12);
}

.feature-icon svg {
  width: 18px;
  height: 18px;
}

.brand-bottom {
  display: flex;
  align-items: center;
  gap: 22px;
  padding-top: 26px;
  border-top: 1px solid rgba(255, 248, 236, 0.14);
}

.brand-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.brand-stat strong {
  font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: 22px;
  font-weight: 400;
  color: var(--gold);
}

.brand-stat span {
  font-size: 11px;
  color: rgba(233, 241, 236, 0.66);
}

.brand-divider {
  width: 1px;
  height: 32px;
  background: rgba(255, 248, 236, 0.14);
}

.brand-avatars {
  display: flex;
  margin-left: auto;
}

.brand-avatars span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 31px;
  height: 31px;
  margin-left: -8px;
  border-radius: 50%;
  border: 2px solid #103027;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.brand-avatars span:first-child {
  margin-left: 0;
}

/* ───────────────────── Form panel ───────────────────── */
.login-main {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 72px 20px 40px;
  background:
    radial-gradient(90% 60% at 100% 0%, var(--paper-deep) 0%, transparent 62%),
    var(--paper);
}

.login-main-inner {
  width: 100%;
  max-width: 440px;
}

.mobile-brand {
  display: flex;
  justify-content: center;
  margin-bottom: 28px;
}

.login-card {
  position: relative;
  width: 100%;
  padding: 38px 38px 32px;
  border: 1px solid var(--line);
  border-radius: 24px;
  background: var(--card);
  box-shadow: 0 28px 60px -40px rgba(16, 48, 39, 0.5), 0 4px 14px -8px rgba(16, 48, 39, 0.14);
}

.login-card::before {
  content: '';
  position: absolute;
  top: -1px;
  left: 38px;
  width: 54px;
  height: 3px;
  border-radius: 0 0 3px 3px;
  background: var(--accent);
}

.login-heading {
  margin-bottom: 26px;
}

.heading-rule {
  display: block;
  width: 26px;
  height: 2px;
  margin-bottom: 16px;
  background: var(--gold);
}

.login-heading h1 {
  margin: 0 0 8px;
  font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: 34px;
  font-weight: 400;
  line-height: 1.2;
  color: var(--ink);
}

.login-heading p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--muted);
}

.login-alert {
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

.login-alert svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  margin-top: 1px;
}

.login-alert span {
  flex: 1;
}

.login-alert button {
  border: 0;
  background: transparent;
  color: var(--accent);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.login-form {
  display: grid;
  gap: 17px;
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

.field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.field-label-row label {
  margin-bottom: 8px;
}

.field-link {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 700;
  color: var(--accent-deep);
  text-decoration: none;
}

.field-link:hover {
  text-decoration: underline;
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

.remember {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  width: fit-content;
  font-size: 13px;
  color: var(--ink-soft);
  cursor: pointer;
  user-select: none;
  margin-top: -2px;
}

.remember input {
  width: 16px;
  height: 16px;
  accent-color: var(--forest);
  cursor: pointer;
}

.login-submit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  height: 52px;
  margin-top: 3px;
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

.login-submit:hover:not(:disabled) {
  transform: translateY(-1px);
  background: #1d4b3f;
  box-shadow: 0 20px 34px -16px rgba(23, 63, 53, 0.95);
}

.login-submit:active:not(:disabled) {
  transform: translateY(0);
}

.login-submit:disabled {
  opacity: 0.72;
  cursor: not-allowed;
  box-shadow: none;
}

.login-submit svg {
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

.login-footer {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
  text-align: center;
}

.login-footer p {
  margin: 0 0 12px;
  font-size: 12.5px;
  color: var(--muted);
}

.login-footer p a {
  font-weight: 700;
  color: var(--accent-deep);
  text-decoration: none;
}

.login-footer p a:hover {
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

.login-trust {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-top: 22px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
}

.login-trust svg {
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
  .login-lang {
    top: 14px;
    right: 14px;
  }
}

@media (min-width: 1024px) {
  .login-page {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  }

  .login-brand {
    display: flex;
    min-height: 100vh;
  }

  .login-main {
    min-height: 100vh;
    padding: 64px 56px;
  }

  .mobile-brand {
    display: none;
  }

  .login-lang {
    top: 22px;
    right: 26px;
  }
}

@media (min-width: 1280px) {
  .login-brand {
    padding: 52px 64px 44px;
  }

  .login-main {
    padding: 64px 80px;
  }
}

@media (max-width: 480px) {
  .login-main {
    padding: 72px 16px 32px;
  }

  .login-card {
    padding: 30px 22px 26px;
    border-radius: 20px;
  }

  .login-card::before {
    left: 22px;
  }

  .login-heading h1 {
    font-size: 30px;
  }
}
</style>

import { reactive, watch } from 'vue'

import { isAuthenticated } from './auth'
import { locale, setLocale } from '../i18n'
import {
  getPreferences,
  updatePreferences,
} from '../services/preferencesService'

/**
 * UI preferences live in PostgreSQL via `/users/me/preferences`. They are
 * mirrored in memory for reactive components, but nothing is written to
 * localStorage or sessionStorage.
 */
export const preferences = reactive({
  locale: '',
  sidebar_collapsed: false,
  selected_course_id: null,
  read_notification_keys: [],
  remembered_email: '',
})

let loaded = false
let applying = false
let pending = {}
let flushTimer = null

function flush() {
  if (!loaded || !isAuthenticated()) return

  const patch = pending
  pending = {}
  if (Object.keys(patch).length === 0) return

  updatePreferences(patch).catch(() => {
    // Preferences are cosmetic; a failed save must not break the page.
  })
}

export function setPreference(key, value) {
  if (preferences[key] === value) return

  preferences[key] = value
  pending[key] = value

  if (flushTimer) clearTimeout(flushTimer)
  flushTimer = setTimeout(flush, 300)
}

/**
 * Load the signed-in user's preferences. Anonymous visitors keep the defaults
 * for this page view only (browser language is used when no locale is saved).
 */
export async function loadPreferences() {
  loaded = true

  if (!isAuthenticated()) return

  try {
    const data = await getPreferences()

    applying = true
    Object.assign(preferences, {
      ...preferences,
      ...data,
      read_notification_keys: Array.isArray(data?.read_notification_keys)
        ? data.read_notification_keys
        : [],
    })
    if (data?.locale) setLocale(data.locale)
    applying = false
  } catch {
    applying = false
  }

  // A preference may have changed while the initial load was in flight.
  flush()
}

// LanguageSwitcher calls setLocale() directly; persist that change too.
watch(locale, (code) => {
  if (applying || !loaded || !code) return
  setPreference('locale', code)
})

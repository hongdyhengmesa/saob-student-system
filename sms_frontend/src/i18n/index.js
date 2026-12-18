import { computed, ref } from 'vue'

import en from './locales/en'
import km from './locales/km'

/**
 * Lightweight i18n layer.
 *
 * The app only needs two locales, so instead of pulling in vue-i18n we keep a
 * tiny reactive dictionary. `t()` reads `locale.value`, which means any
 * template or computed property that calls it re-renders when the language
 * changes.
 */

export const LOCALES = [
  { code: 'en', label: 'English', native: 'English', short: 'EN' },
  { code: 'km', label: 'Khmer', native: 'ខ្មែរ', short: 'KM' },
]

const messages = { en, km }
const supported = Object.keys(messages)

function readInitialLocale() {
  if (typeof window === 'undefined') return 'en'

  const browser = (window.navigator.language || '').toLowerCase()

  // Only English and Khmer are supported. Any other browser language
  // (including Thai) falls back to English.
  return browser.startsWith('km') ? 'km' : 'en'
}

export const locale = ref(readInitialLocale())

function resolve(dictionary, key) {
  return key.split('.').reduce((value, part) => {
    if (value === undefined || value === null) return undefined
    return value[part]
  }, dictionary)
}

function interpolate(template, params) {
  if (typeof template !== 'string' || !params) return template

  return template.replace(/\{(\w+)\}/g, (match, name) => {
    const value = params[name]
    return value === undefined || value === null ? match : String(value)
  })
}

/**
 * Translate a key such as `landing.hero.titleLine1`.
 * Falls back to English and finally to the key itself, so a missing string is
 * always visible instead of rendering an empty page.
 */
export function t(key, params) {
  if (!key) return ''

  let value = resolve(messages[locale.value], key)

  if (value === undefined) {
    value = resolve(messages.en, key)
  }

  if (value === undefined) {
    return key
  }

  if (Array.isArray(value)) {
    return value.map((item) => interpolate(item, params))
  }

  return interpolate(value, params)
}

/**
 * Translate a list of strings (feature lists, etc.).
 */
export function tl(key) {
  const value = t(key)
  return Array.isArray(value) ? value : []
}

export function applyLocale(code) {
  if (typeof document === 'undefined') return

  const language = supported.includes(code) ? code : 'en'
  document.documentElement.lang = language
  document.documentElement.classList.toggle('locale-km', language === 'km')
  document.body?.classList.toggle('locale-km', language === 'km')
}

export function setLocale(code) {
  if (!supported.includes(code)) return

  locale.value = code

  // Persistence is handled by utils/preferences.js for signed-in users.
  applyLocale(code)
}

export function toggleLocale() {
  setLocale(locale.value === 'en' ? 'km' : 'en')
}

export function initI18n() {
  applyLocale(locale.value)
}

export function useI18n() {
  return {
    locale,
    locales: LOCALES,
    currentLocale: computed(() => LOCALES.find((item) => item.code === locale.value) || LOCALES[0]),
    t,
    tl,
    setLocale,
    toggleLocale,
  }
}

// Make `t` available in templates as `$t` without importing it everywhere.
export const i18nPlugin = {
  install(app) {
    initI18n()
    app.config.globalProperties.$t = t
    app.config.globalProperties.$tl = tl
    app.config.globalProperties.$locale = locale
  },
}

export default i18nPlugin

import { createApp } from 'vue'

import App from './App.vue'

import router from './router'

import i18n from './i18n'
import { loadPreferences } from './utils/preferences'

import './style.css'

import '@fortawesome/fontawesome-free/css/all.min.css'

const app = createApp(App)

// Translations, locale persistence and the <html lang> attribute
app.use(i18n)

// Use Router
app.use(router)

// Load the signed-in user's database-backed UI preferences before the first
// render so locale/sidebar state does not flash the defaults.
loadPreferences().finally(() => app.mount('#app'))

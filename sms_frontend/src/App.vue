<template>
  <MaintenanceView
    v-if="showFullScreen"
    :message="maintenance.message"
    :until="maintenance.until"
  />

  <template v-else>
    <!-- Admins keep working during maintenance and can switch it off here. -->
    <div
      v-if="maintenance.enabled"
      class="sticky top-0 z-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 md:px-6 py-2.5 bg-amber-50 border-b border-amber-200"
    >
      <div class="flex items-start gap-2.5 min-w-0">
        <WrenchIcon class="w-4 h-4 mt-0.5 text-amber-600 flex-shrink-0" />
        <div class="min-w-0">
          <p class="text-xs md:text-sm font-bold text-amber-900">
            {{ t('maintenance.adminBannerTitle') }}
          </p>
          <p class="text-[11px] md:text-xs text-amber-700">
            {{ t('maintenance.adminBannerMessage') }}
          </p>
        </div>
      </div>
      <RouterLink
        to="/settings"
        class="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition"
      >
        <Cog6ToothIcon class="w-3.5 h-3.5" />
        {{ t('maintenance.manage') }}
      </RouterLink>
    </div>

    <RouterView />
  </template>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  Cog6ToothIcon,
  WrenchIcon,
} from '@heroicons/vue/24/outline'

import MaintenanceView from './components/MaintenanceView.vue'
import { locale, t } from './i18n'
import { getMaintenanceStatus } from './services/maintenanceService'
import { getUser } from './utils/auth'
import { isAdmin as hasAdminAccess } from './utils/permissions'

// App.vue is controlled by Vue Router. During maintenance, normal users see
// one full-screen notice instead of the app; admins keep the app with a banner.
const route = useRoute()
const MAINTENANCE_EVENT = 'educore:maintenance'

const maintenance = reactive({
  enabled: false,
  message: '',
  until: null,
})

// Read the stored user whenever navigation happens so a fresh sign-in is
// reflected without having to touch the login view.
const currentUser = ref(getUser())
watch(() => route.fullPath, () => {
  currentUser.value = getUser()
})

const isAdminUser = computed(() => hasAdminAccess(currentUser.value))

// An admin who is signed out must still be able to reach the login page and
// obtain a token; without that they could never switch maintenance off.
const isLoginRoute = computed(() => route.path === '/login')

const showFullScreen = computed(
  () => maintenance.enabled && !isAdminUser.value && !isLoginRoute.value,
)

let pollTimer = null

function activate(status = {}) {
  currentUser.value = getUser()
  maintenance.enabled = true
  maintenance.message = status.message || ''
  maintenance.until = status.until || null

  if (!pollTimer && typeof window !== 'undefined') {
    pollTimer = window.setInterval(checkStatus, 15_000)
  }
}

async function checkStatus() {
  try {
    const status = await getMaintenanceStatus()

    if (!status.enabled) {
      // Maintenance finished: reload so the app starts with a clean state.
      window.location.reload()
      return
    }

    maintenance.message = status.message || ''
    maintenance.until = status.until || null
  } catch {
    // Still unreachable: keep showing the maintenance information.
  }
}

function handleApiMaintenance(event) {
  const detail = event.detail || {}

  if (detail.enabled === false) {
    window.location.reload()
    return
  }

  activate(detail)
}

onMounted(async () => {
  window.addEventListener(MAINTENANCE_EVENT, handleApiMaintenance)

  try {
    const status = await getMaintenanceStatus()
    if (status.enabled) {
      activate(status)
    }
  } catch {
    // The API is unreachable (typical while an update is being deployed), so
    // fail closed and show the maintenance information instead of a broken app.
    activate()
  }
})

onUnmounted(() => {
  window.removeEventListener(MAINTENANCE_EVENT, handleApiMaintenance)
  if (pollTimer) {
    window.clearInterval(pollTimer)
    pollTimer = null
  }
})

// Keep the browser tab title in sync with the active page and language.
watch(
  [() => route.meta?.titleKey, locale],
  () => {
    const key = route.meta?.titleKey
    document.title = key ? `${t(key)} | EduCore` : 'EduCore'
  },
  { immediate: true },
)
</script>

<style>
html,
body,
#app {
  height: 100%;
  margin: 0;
}
</style>

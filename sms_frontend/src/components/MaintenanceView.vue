<template>
  <div class="maintenance-screen min-h-screen flex items-center justify-center px-4">
    <div class="w-full max-w-lg text-center">
      <div class="w-20 h-20 mx-auto rounded-3xl bg-white shadow-xl flex items-center justify-center mb-6">
        <WrenchIcon class="w-10 h-10 text-indigo-600" />
      </div>

      <img :src="logoUrl" alt="EduCore" class="h-10 mx-auto mb-1 object-contain" />
      <h1 class="text-2xl md:text-3xl font-black text-gray-900 mt-2">
        {{ t('maintenance.title') }}
      </h1>

      <p class="text-sm md:text-base text-gray-600 mt-4 leading-relaxed">
        {{ message || t('maintenance.message') }}
      </p>

      <p
        v-if="untilText"
        class="mt-3 inline-block px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold"
      >
        {{ untilText }}
      </p>

      <div class="mt-8 flex items-center justify-center gap-2 text-xs text-gray-400">
        <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
        {{ t('maintenance.hint') }}
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-2 mt-5 px-5 py-2.5 rounded-xl bg-white border border-gray-200 text-sm font-semibold text-gray-700 shadow-sm hover:border-indigo-200 hover:text-indigo-600 transition"
        @click="refresh"
      >
        <ArrowPathIcon class="w-4 h-4" />
        {{ t('maintenance.refresh') }}
      </button>

      <p class="mt-5 text-xs text-gray-400">
        {{ t('maintenance.adminPrompt') }}
        <button
          type="button"
          class="font-semibold text-indigo-600 hover:underline"
          @click="signInAsAdmin"
        >
          {{ t('maintenance.adminSignIn') }}
        </button>
      </p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowPathIcon, WrenchIcon } from '@heroicons/vue/24/outline'

import logoUrl from '../assets/logo.png'
import { locale, t } from '../i18n'
import { clearAuth } from '../utils/auth'

const router = useRouter()

const props = defineProps({
  message: { type: String, default: '' },
  until: { type: String, default: null },
})

const untilText = computed(() => {
  if (!props.until) return ''

  const date = new Date(props.until)
  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleString(locale.value === 'km' ? 'km-KH' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
})

function refresh() {
  window.location.reload()
}

// A signed-in non-admin cannot open /login: the router guard sends them back
// to their home page, which is hidden by maintenance. Clear the old session so
// an administrator can sign in and switch maintenance off.
function signInAsAdmin() {
  clearAuth()
  router.push('/login')
}
</script>

<style scoped>
.maintenance-screen {
  background: radial-gradient(circle at 50% 0%, #eef2ff 0%, #f8fafc 55%, #f1f5f9 100%);
}
</style>

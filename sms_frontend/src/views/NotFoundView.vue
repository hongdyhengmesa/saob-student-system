<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-indigo-50 px-4">
    <div class="w-full max-w-md text-center">
      <p class="text-7xl md:text-8xl font-black text-indigo-600/15 select-none">404</p>

      <div class="w-16 h-16 mx-auto -mt-6 mb-5 rounded-2xl bg-white shadow-lg flex items-center justify-center">
        <MapIcon class="w-8 h-8 text-indigo-500" />
      </div>

      <h1 class="text-xl md:text-2xl font-black text-gray-900">
        {{ t('notFound.title') }}
      </h1>
      <p class="text-sm text-gray-500 mt-2 leading-relaxed">
        {{ t('notFound.message') }}
      </p>

      <RouterLink
        to="/"
        class="inline-flex items-center gap-2 mt-7 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold shadow-md hover:from-blue-700 hover:to-indigo-700 transition"
      >
        <HomeIcon class="w-4 h-4" />
        {{ t('common.backHome') }}
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import { HomeIcon, MapIcon } from '@heroicons/vue/24/outline'

import { t } from '../i18n'
</script>

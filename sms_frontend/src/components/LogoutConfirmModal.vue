<template>
  <Teleport to="body">
    <Transition name="logout-modal">
      <div
        v-if="show"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        @click.self="$emit('cancel')"
      >
        <div class="bg-white rounded-2xl md:rounded-3xl shadow-2xl w-full max-w-sm p-5 md:p-6 text-center">
          <div class="w-14 h-14 md:w-16 md:h-16 mx-auto rounded-full bg-red-100 flex items-center justify-center mb-4">
            <ArrowRightOnRectangleIcon class="w-7 h-7 md:w-8 md:h-8 text-red-600" />
          </div>

          <h3 class="text-lg md:text-xl font-black text-gray-900">
            {{ t('common.logoutTitle') }}
          </h3>
          <p class="text-sm text-gray-500 mt-1.5">
            {{ t('common.logoutMessage') }}
          </p>

          <div class="flex gap-3 mt-6">
            <button
              type="button"
              class="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 font-semibold text-gray-600 hover:bg-gray-50 transition"
              @click="$emit('cancel')"
            >
              {{ t('common.cancel') }}
            </button>
            <button
              type="button"
              class="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 text-white font-semibold shadow-md hover:from-red-600 hover:to-rose-700 transition"
              @click="$emit('confirm')"
            >
              {{ t('common.confirmLogout') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'
import { ArrowRightOnRectangleIcon } from '@heroicons/vue/24/outline'

import { t } from '../i18n'

const props = defineProps({
  show: Boolean,
})

const emit = defineEmits(['cancel', 'confirm'])

const handleKeydown = (event) => {
  if (event.key === 'Escape' && props.show) {
    emit('cancel')
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
.logout-modal-enter-active,
.logout-modal-leave-active {
  transition: opacity 0.2s ease;
}

.logout-modal-enter-from,
.logout-modal-leave-to {
  opacity: 0;
}

.logout-modal-enter-active > div,
.logout-modal-leave-active > div {
  transition: transform 0.2s ease;
}

.logout-modal-enter-from > div,
.logout-modal-leave-to > div {
  transform: translateY(12px) scale(0.97);
}
</style>

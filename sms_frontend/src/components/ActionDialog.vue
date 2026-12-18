<template>
  <Teleport to="body">
    <Transition name="action-dialog">
      <div
        v-if="show"
        class="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 md:p-4"
        role="dialog"
        aria-modal="true"
        @click.self="handleCancel"
      >
        <div class="bg-white w-full max-w-md rounded-2xl md:rounded-3xl shadow-2xl p-5 md:p-6 text-center">
          <div class="flex justify-center">
            <div :class="['w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center', appearance.iconWrap]">
              <component :is="appearance.icon" class="w-7 h-7 md:w-8 md:h-8" :class="appearance.iconColor" />
            </div>
          </div>

          <div class="mt-4 md:mt-5">
            <h3 class="text-lg md:text-xl font-bold text-gray-900">{{ title }}</h3>
            <p v-if="message" class="text-xs md:text-sm text-gray-500 mt-2 whitespace-pre-line">
              {{ message }}
            </p>
          </div>

          <div class="flex justify-center gap-3 mt-6 md:mt-8">
            <button
              v-if="showCancel"
              type="button"
              class="btn-outline btn text-sm md:text-base"
              @click="handleCancel"
            >
              {{ cancelText || t('common.cancel') }}
            </button>
            <button
              type="button"
              :class="['px-4 md:px-5 py-1.5 md:py-2 rounded-xl font-semibold text-white shadow-sm transition text-sm md:text-base', appearance.button]"
              :disabled="busy"
              @click="$emit('confirm')"
            >
              {{ busy ? t('common.processing') : !showCancel ? t('common.close') : confirmText || t('common.confirmAction') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  QuestionMarkCircleIcon,
  TrashIcon,
  XCircleIcon,
} from '@heroicons/vue/24/outline'

import { t } from '../i18n'

const props = defineProps({
  show: Boolean,
  variant: {
    type: String,
    default: 'primary',
  },
  title: {
    type: String,
    default: '',
  },
  message: {
    type: String,
    default: '',
  },
  confirmText: {
    type: String,
    default: '',
  },
  cancelText: {
    type: String,
    default: '',
  },
  showCancel: {
    type: Boolean,
    default: true,
  },
  busy: Boolean,
})

const emit = defineEmits(['confirm', 'cancel'])

const appearances = {
  primary: {
    icon: QuestionMarkCircleIcon,
    iconWrap: 'bg-indigo-100',
    iconColor: 'text-indigo-600',
    button: 'bg-indigo-600 hover:bg-indigo-700',
  },
  danger: {
    icon: TrashIcon,
    iconWrap: 'bg-red-100',
    iconColor: 'text-red-600',
    button: 'bg-red-500 hover:bg-red-600',
  },
  warning: {
    icon: ExclamationTriangleIcon,
    iconWrap: 'bg-amber-100',
    iconColor: 'text-amber-600',
    button: 'bg-amber-500 hover:bg-amber-600',
  },
  success: {
    icon: CheckCircleIcon,
    iconWrap: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
    button: 'bg-emerald-600 hover:bg-emerald-700',
  },
  error: {
    icon: XCircleIcon,
    iconWrap: 'bg-red-100',
    iconColor: 'text-red-600',
    button: 'bg-red-500 hover:bg-red-600',
  },
}

const appearance = computed(() => appearances[props.variant] || appearances.primary)

const handleCancel = () => {
  if (props.busy) return
  emit('cancel')
}

const handleKeydown = (event) => {
  if (event.key === 'Escape' && props.show) handleCancel()
}

onMounted(() => document.addEventListener('keydown', handleKeydown))
onUnmounted(() => document.removeEventListener('keydown', handleKeydown))
</script>

<style scoped>
.action-dialog-enter-active,
.action-dialog-leave-active {
  transition: opacity 0.2s ease;
}

.action-dialog-enter-from,
.action-dialog-leave-to {
  opacity: 0;
}

.action-dialog-enter-active > div,
.action-dialog-leave-active > div {
  transition: transform 0.2s ease;
}

.action-dialog-enter-from > div,
.action-dialog-leave-to > div {
  transform: translateY(12px) scale(0.97);
}
</style>

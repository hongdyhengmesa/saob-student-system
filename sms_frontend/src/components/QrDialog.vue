<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="qr-dialog"
      :class="{ expanded }"
      :aria-labelledby="headingId"
      @cancel.prevent="$emit('close')"
      @click.self="$emit('close')"
    >
      <div class="overflow-hidden rounded-3xl bg-white">
        <header class="flex items-center gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
            <component :is="scanner ? CameraIcon : QrCodeIcon" class="h-6 w-6" />
          </span>
          <div class="min-w-0 flex-1">
            <h2 :id="headingId" class="text-base font-bold text-slate-900 sm:text-lg">{{ title }}</h2>
            <p v-if="subtitle" class="mt-0.5 text-sm text-slate-600">{{ subtitle }}</p>
          </div>
          <slot name="controls" />
          <button
            type="button"
            class="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100"
            :aria-label="t('common.close')"
            @click="$emit('close')"
          >
            <XMarkIcon class="h-5 w-5" />
          </button>
        </header>
        <slot />
      </div>
    </dialog>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { CameraIcon, QrCodeIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { t } from '../i18n'

defineProps({ title: String, subtitle: String, scanner: Boolean, expanded: Boolean })
defineEmits(['close'])
const dialog = ref(null)
const headingId = useId()

onMounted(() => dialog.value.showModal())
onBeforeUnmount(() => dialog.value.close())
</script>

<style scoped>
.qr-dialog {
  width: min(28rem, 100vw - 24px);
  max-width: none;
  max-height: calc(100dvh - 24px);
  margin: auto;
  padding: 0;
  border: none;
  border-radius: 24px;
  overscroll-behavior: contain;
  box-shadow: 0 24px 80px #0f233944;
}
.qr-dialog.expanded { width: min(100vw - 24px, max(28rem, 100dvh - 120px)); }
.qr-dialog::backdrop { background: rgb(12 29 46 / 56%); backdrop-filter: blur(4px); }
@media (max-width: 380px) {
  header { gap: 4px; padding-inline: 10px; }
  header > span { display: none; }
}
</style>

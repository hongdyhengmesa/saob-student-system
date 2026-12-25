<template>
  <div ref="root" class="lang-switch" :class="[`lang-switch--${variant}`, { 'is-open': open }]">
    <button
      ref="trigger"
      type="button"
      class="lang-trigger"
      :aria-label="t('common.switchTo')"
      :aria-expanded="open"
      @click="toggle"
    >
      <svg class="lang-globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8M3.6 15h16.8" />
        <path d="M12 3c2.4 2.4 3.6 5.4 3.6 9s-1.2 6.6-3.6 9c-2.4-2.4-3.6-5.4-3.6-9S9.6 5.4 12 3z" />
      </svg>

      <span v-if="!compact" class="lang-current">{{ current.native }}</span>
      <span v-else class="lang-current">{{ current.short }}</span>

      <svg class="lang-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </button>

    <Teleport to="body">
      <Transition name="lang-pop">
        <div
          v-if="open"
          ref="menu"
          class="lang-menu"
          :style="menuStyle"
          role="menu"
        >
          <p class="lang-menu-title">{{ t('common.language') }}</p>

          <button
            v-for="item in LOCALES"
            :key="item.code"
            type="button"
            class="lang-option"
            :class="{ active: item.code === locale }"
            role="menuitem"
            @click="select(item.code)"
          >
            <span class="lang-option-native">{{ item.native }}</span>
            <span class="lang-option-name">{{ item.label }}</span>
            <svg v-if="item.code === locale" class="lang-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

import { LOCALES, locale, setLocale, t } from '../i18n'

const props = defineProps({
  /** dark = dark text on light surfaces, light = white text on coloured surfaces */
  variant: {
    type: String,
    default: 'dark',
  },
  /** Show only the short code (EN / KM) instead of the native name */
  compact: {
    type: Boolean,
    default: false,
  },
  /** Horizontal alignment of the dropdown relative to the trigger */
  align: {
    type: String,
    default: 'right',
  },
})

const root = ref(null)
const trigger = ref(null)
const menu = ref(null)
const open = ref(false)
const position = ref({ top: 0, left: 0 })

const current = computed(
  () => LOCALES.find((item) => item.code === locale.value) || LOCALES[0],
)

const menuStyle = computed(() => ({
  top: `${position.value.top}px`,
  left: `${position.value.left}px`,
}))

function updatePosition() {
  const el = trigger.value
  if (!el) return

  const rect = el.getBoundingClientRect()
  const width = 190
  const gap = 8

  let left = props.align === 'left' ? rect.left : rect.right - width

  // Keep the menu inside the viewport.
  left = Math.max(12, Math.min(left, window.innerWidth - width - 12))

  let top = rect.bottom + gap
  const estimatedHeight = 148

  if (top + estimatedHeight > window.innerHeight - 12) {
    top = Math.max(12, rect.top - estimatedHeight - gap)
  }

  position.value = { top, left }
}

function addListeners() {
  document.addEventListener('mousedown', onDocumentClick)
  window.addEventListener('resize', updatePosition)
  window.addEventListener('scroll', updatePosition, true)
}

function removeListeners() {
  document.removeEventListener('mousedown', onDocumentClick)
  window.removeEventListener('resize', updatePosition)
  window.removeEventListener('scroll', updatePosition, true)
}

function onDocumentClick(event) {
  if (root.value?.contains(event.target)) return
  if (menu.value?.contains(event.target)) return
  close()
}

function onEscape(event) {
  if (event.key === 'Escape') close()
}

async function openMenu() {
  open.value = true
  await nextTick()
  updatePosition()
  addListeners()
  document.addEventListener('keydown', onEscape)
}

function close() {
  open.value = false
  removeListeners()
  document.removeEventListener('keydown', onEscape)
}

function toggle() {
  if (open.value) close()
  else openMenu()
}

function select(code) {
  setLocale(code)
  close()
}

onBeforeUnmount(() => {
  removeListeners()
  document.removeEventListener('keydown', onEscape)
})
</script>

<style scoped>
.lang-switch {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
}

.lang-trigger {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 38px;
  padding: 0 11px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease,
    box-shadow 0.18s ease;
  white-space: nowrap;
}

.lang-globe {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.lang-chevron {
  width: 13px;
  height: 13px;
  opacity: 0.7;
  transition: transform 0.2s ease;
}

.lang-switch.is-open .lang-chevron {
  transform: rotate(180deg);
}

/* Dark text — for white / light surfaces */
.lang-switch--dark .lang-trigger {
  color: #374151;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
}

.lang-switch--dark .lang-trigger:hover {
  background: #f3f4f6;
  border-color: #d1d5db;
}

/* White text — for gradients and photos */
.lang-switch--light .lang-trigger {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.28);
  backdrop-filter: blur(8px);
}

.lang-switch--light .lang-trigger:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* Transparent — blends into the sidebar */
.lang-switch--ghost .lang-trigger {
  color: #4b5563;
  background: transparent;
  border: 1px solid transparent;
}

.lang-switch--ghost .lang-trigger:hover {
  background: #f3f4f6;
  color: #111827;
}

/* Dropdown (teleported so it can escape overflow-hidden containers) */
.lang-menu {
  position: fixed;
  z-index: 1000;
  width: 190px;
  padding: 6px;
  background: #ffffff;
  border: 1px solid #eef0f4;
  border-radius: 14px;
  box-shadow: 0 18px 45px -12px rgba(15, 23, 42, 0.28),
    0 4px 12px rgba(15, 23, 42, 0.06);
}

.lang-menu-title {
  margin: 2px 0 4px;
  padding: 4px 10px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #9ca3af;
}

.lang-option {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: #374151;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease;
}

.lang-option:hover {
  background: #f5f6fa;
}

.lang-option.active {
  background: rgb(var(--accent-50, 238 242 255));
  color: rgb(var(--accent-700, 67 56 202));
}

.lang-option-native {
  font-weight: 700;
  min-width: 58px;
}

.lang-option-name {
  flex: 1;
  font-size: 12px;
  color: #9ca3af;
}

.lang-option.active .lang-option-name {
  color: rgb(var(--accent-500, 99 102 241));
}

.lang-check {
  width: 14px;
  height: 14px;
  color: rgb(var(--accent-600, 79 70 229));
  flex-shrink: 0;
}

.lang-pop-enter-active,
.lang-pop-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.lang-pop-enter-from,
.lang-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.97);
}

@media (max-width: 420px) {
  .lang-current {
    display: none;
  }

  .lang-trigger {
    padding: 0 10px;
    gap: 5px;
  }
}
</style>

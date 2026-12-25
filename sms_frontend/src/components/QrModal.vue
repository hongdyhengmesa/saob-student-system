<template>
  <QrDialog
    v-if="open"
    :title="title"
    :subtitle="subtitle"
    :expanded="expanded"
    @close="$emit('close')"
  >
    <template #controls>
      <button
        type="button"
        class="hidden h-11 w-11 shrink-0 place-items-center rounded-xl text-indigo-700 hover:bg-indigo-50 sm:grid"
        :aria-label="expanded ? t('qr.shrink') : t('qr.expand')"
        :title="expanded ? t('qr.shrink') : t('qr.expand')"
        :aria-pressed="expanded"
        @click="expanded = !expanded"
      >
        <i class="fas" :class="expanded ? 'fa-compress' : 'fa-expand'" aria-hidden="true"></i>
      </button>
    </template>

    <div class="flex flex-col items-center bg-slate-50 px-4 py-5 sm:py-6">
      <div class="qr-paper" :class="{ enlarged: expanded }">
        <canvas ref="canvasRef" v-show="ready && value" role="img" :aria-label="title" />
        <span v-if="pending" role="status" class="text-sm text-slate-600">
          <i class="fas fa-spinner animate-spin mr-2"></i>{{ t('common.loading') }}
        </span>
        <p v-else-if="issueError || renderError" role="alert" class="p-5 text-center text-sm text-rose-700">{{ issueError || renderError }}</p>
      </div>
      <div v-if="!student" class="mt-3 flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <span v-if="value" role="timer" class="text-sm font-semibold tabular-nums" :class="seconds <= 10 ? 'text-amber-800' : 'text-slate-700'">
          {{ t('qr.refreshIn', { seconds }) }}
        </span>
        <button type="button" class="btn-outline text-xs" :disabled="pending" @click="$emit('refresh')">
          <i class="fas fa-rotate-right" aria-hidden="true"></i>{{ t('qr.refresh') }}
        </button>
      </div>
      <p v-if="localOnly && value" class="mt-2 text-center text-xs text-amber-800">{{ t('qr.localOnly') }}</p>
      <p v-if="ready" class="mt-4 text-center text-sm font-medium text-slate-600">
        {{ student ? t('qr.studentQrSubtitle') : t('qr.expiryHint') }}
      </p>
      <p v-if="copyError" role="alert" class="mt-2 text-sm text-rose-700">{{ copyError }}</p>
    </div>

    <footer class="grid grid-cols-3 gap-2 border-t border-slate-200 p-3 sm:p-4">
      <button
        type="button"
        class="qr-action btn-outline"
        :disabled="!value"
        @click="copyLink"
      >
        <i class="fas" :class="copied ? 'fa-check' : 'fa-copy'" aria-hidden="true"></i>
        <span aria-live="polite">{{ copied ? t('qr.copied') : student ? t('qr.copyCode') : t('qr.copyLink') }}</span>
      </button>
      <button type="button" class="qr-action btn-primary" :disabled="!ready" @click="downloadQr">
        <i class="fas fa-download" aria-hidden="true"></i>
        {{ t('qr.download') }}
      </button>
      <button type="button" class="qr-action btn-outline" :disabled="!ready" @click="printQr">
        <i class="fas fa-print" aria-hidden="true"></i>
        {{ t('qr.print') }}
      </button>
    </footer>
  </QrDialog>
</template>

<script>
import QrDialog from './QrDialog.vue'
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import QRCode from 'qrcode'
import { t } from '../i18n'

export default {
  name: 'QrModal',
  components: { QrDialog },
  props: {
    student: Boolean,
    seconds: Number,
    pending: Boolean,
    issueError: String,
    localOnly: Boolean,
    open: { type: Boolean, default: false },
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    value: { type: String, default: '' },
    fileName: { type: String, default: 'qr-code' },
  },
  emits: ['close', 'refresh'],
  setup(props) {
    const canvasRef = ref(null)
    const renderError = ref('')
    const copyError = ref('')
    const copied = ref(false)

    const ready = ref(false)
    const expanded = ref(false)
    let copyTimer
    onBeforeUnmount(() => clearTimeout(copyTimer))

    const render = async () => {
      ready.value = false
      if (!props.open) expanded.value = false
      copied.value = false
      clearTimeout(copyTimer)
      renderError.value = ''
      copyError.value = ''
      if (!props.open) return
      if (!props.value) {
        if (props.student) renderError.value = t('qr.renderError')
        return
      }

      await nextTick()
      if (!canvasRef.value) return

      try {
        // Render well above the displayed size so the canvas stays crisp on
        // high-DPI screens and downloaded/printed copies scan reliably.
        await QRCode.toCanvas(canvasRef.value, props.value, {
          scale: 20,
          margin: 4,
          errorCorrectionLevel: 'M',
          color: { dark: '#0f2234', light: '#ffffff' },
        })
        ready.value = true
      } catch (error) {
        console.error('Failed to render QR code:', error)
        renderError.value = t('qr.renderError')
      }
    }

    watch(() => [props.open, props.value], render, { immediate: true })

    const legacyCopy = (text) => {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      canvasRef.value.closest('dialog').appendChild(textarea)
      textarea.select()

      let succeeded = false
      try {
        succeeded = document.execCommand('copy')
      } catch {
        succeeded = false
      } finally {
        textarea.remove()
      }
      return succeeded
    }

    const copyLink = async () => {
      if (!props.value) return
      copyError.value = ''

      try {
        if (navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(props.value)
          } catch {
            // Clipboard API exists but can reject outside a secure context or
            // without permission. Fall back to the legacy copy path.
            if (!legacyCopy(props.value)) throw new Error('Clipboard write was blocked')
          }
        } else if (!legacyCopy(props.value)) {
          throw new Error('Clipboard API unavailable')
        }

        copied.value = true
        clearTimeout(copyTimer)
        copyTimer = setTimeout(() => (copied.value = false), 1800)
      } catch (error) {
        console.error('Failed to copy link:', error)
        copyError.value = t(props.student ? 'qr.copyCodeError' : 'qr.copyError')
      }
    }

    const downloadQr = () => {
      if (!canvasRef.value) return
      const link = document.createElement('a')
      link.download = `${props.fileName}.png`
      link.href = canvasRef.value.toDataURL('image/png')
      link.click()
    }

    const printQr = () => {
      if (!canvasRef.value) return
      const image = canvasRef.value.toDataURL('image/png')
      const win = window.open('', '_blank', 'width=520,height=680')
      if (!win) return

      const escapeHtml = (value) =>
        String(value ?? '').replace(/[&<>"']/g, (char) => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[char])

      win.document.write(`
        <html>
          <head>
            <title>${escapeHtml(props.title)}</title>
            <style>
              body { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; color: #1e1b4b; }
              h1 { font-size: 22px; margin: 0 0 4px; }
              p { margin: 0 0 18px; color: #64748b; font-size: 13px; }
              img { width: 320px; height: 320px; }
            </style>
          </head>
          <body>
            <h1>${escapeHtml(props.title)}</h1>
            <p>${escapeHtml(props.subtitle)}</p>
            ${props.student ? '' : '<p>' + escapeHtml(t('qr.expiryHint')) + '</p>'}
            <img src="${image}" alt="QR code" />
          </body>
        </html>
      `)
      win.document.close()
      win.focus()
      setTimeout(() => win.print(), 250)
    }

    return {
      t,
      canvasRef,
      expanded,
      ready,
      renderError,
      copyError,
      copied,
      copyLink,
      downloadQr,
      printQr,
    }
  },
}
</script>

<style scoped>
.qr-paper {
  display: grid;
  place-items: center;
  width: min(100%, 19rem, max(13rem, 100dvh - 22rem));
  aspect-ratio: 1;
  overflow: hidden;
  background: white;
  border: 1px solid #d4e0ea;
  border-radius: 18px;
  box-shadow: 0 4px 12px #1635500a;
}
.qr-paper.enlarged { width: min(100%, max(19rem, 100dvh - 22rem)); }
/* The QR library sets inline dimensions for the source image. */
.qr-paper canvas { width: 100% !important; height: auto !important; }
.qr-action { padding: 10px 4px; font-size: 13px; min-height: 44px; }
.qr-action:disabled { opacity: .5; }
@media (max-width: 440px) {
  .qr-action { flex-direction: column; gap: 5px; font-size: 12px; }
}
</style>

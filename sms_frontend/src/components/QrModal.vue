<template>
  <Transition name="qr-fade">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-3 md:p-4"
      @click.self="$emit('close')"
    >
      <!-- w-fit keeps the card close to the QR width; max-w keeps long titles
           from pushing it past a phone viewport. -->
      <div class="relative w-fit min-w-0 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white shadow-2xl md:max-w-sm">
        <button
          type="button"
          class="absolute top-1.5 right-1.5 z-10 text-gray-400 hover:text-gray-700 text-base p-0.5 leading-none"
          :aria-label="t('common.close')"
          @click="$emit('close')"
        >
          ✕
        </button>

        <div class="p-2">
          <!-- Header -->
          <div class="mb-1.5 min-w-0 pr-4 text-center">
            <h3 class="truncate text-xs font-bold text-gray-900">
              {{ title }}
            </h3>
            <p v-if="subtitle" class="text-[10px] text-gray-500 mt-0.5 truncate">
              {{ subtitle }}
            </p>
          </div>

          <!-- QR code -->
          <div class="flex flex-col items-center">
            <div class="relative rounded-lg border border-gray-200 bg-white shadow-sm leading-none">
              <canvas ref="canvasRef" class="block h-[120px] w-[120px]" />
              <div
                v-if="renderError"
                class="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center text-[10px] text-gray-500"
              >
                <i class="fas fa-triangle-exclamation text-lg text-amber-500"></i>
                <span>{{ renderError }}</span>
              </div>
            </div>
            <p v-if="copyError" class="mt-1.5 text-[10px] font-semibold text-red-600">
              {{ copyError }}
            </p>
          </div>

          <!-- Footer: icon-only buttons so the card stays QR-width -->
          <div class="flex items-center justify-center gap-1.5 mt-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              class="btn btn-outline btn-sm !px-2"
              :title="copied ? t('qr.copied') : t('qr.copyLink')"
              :aria-label="copied ? t('qr.copied') : t('qr.copyLink')"
              @click="copyLink"
            >
              <i class="fas" :class="copied ? 'fa-check' : 'fa-copy'"></i>
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm !px-2"
              :title="t('qr.download')"
              :aria-label="t('qr.download')"
              @click="downloadQr"
            >
              <i class="fas fa-download"></i>
            </button>
            <button
              type="button"
              class="btn btn-primary btn-sm !px-2"
              :title="t('qr.print')"
              :aria-label="t('qr.print')"
              @click="printQr"
            >
              <i class="fas fa-print"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script>
import { nextTick, ref, watch } from 'vue'
import QRCode from 'qrcode'
import { t } from '../i18n'

export default {
  name: 'QrModal',
  props: {
    open: { type: Boolean, default: false },
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    value: { type: String, default: '' },
    fileName: { type: String, default: 'qr-code' },
  },
  emits: ['close'],
  setup(props) {
    const canvasRef = ref(null)
    const renderError = ref('')
    const copyError = ref('')
    const copied = ref(false)

    const render = async () => {
      renderError.value = ''
      copyError.value = ''
      if (!props.open || !props.value) return

      await nextTick()
      if (!canvasRef.value) return

      try {
        // Render well above the displayed size so the canvas stays crisp on
        // high-DPI screens and downloaded/printed copies scan reliably.
        await QRCode.toCanvas(canvasRef.value, props.value, {
          width: 640,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: { dark: '#1e1b4b', light: '#ffffff' },
        })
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
      document.body.appendChild(textarea)
      textarea.select()

      let succeeded = false
      try {
        succeeded = document.execCommand('copy')
      } catch {
        succeeded = false
      } finally {
        document.body.removeChild(textarea)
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
        setTimeout(() => (copied.value = false), 1800)
      } catch (error) {
        console.error('Failed to copy link:', error)
        copyError.value = t('qr.copyError')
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
.qr-fade-enter-active,
.qr-fade-leave-active {
  transition: opacity 0.2s ease;
}
.qr-fade-enter-from,
.qr-fade-leave-to {
  opacity: 0;
}
</style>

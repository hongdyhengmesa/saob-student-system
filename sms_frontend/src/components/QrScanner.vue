<template>
  <Transition name="scanner-fade">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 backdrop-blur-sm md:p-6"
      @click.self="close"
    >
      <div class="max-h-[calc(100vh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl md:max-h-[calc(100vh-3rem)] md:rounded-3xl">
        <div class="flex items-start justify-between gap-3 border-b border-slate-100 p-4 md:p-5">
          <div>
            <h3 class="text-lg font-bold text-slate-900 md:text-xl">
              {{ t('qr.scanTitle') }}
            </h3>
            <p class="mt-1 text-xs text-slate-500 md:text-sm">
              {{ t('qr.scanSubtitle') }}
            </p>
          </div>
          <button
            type="button"
            class="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            :aria-label="t('common.close')"
            @click="close"
          >
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="p-4 md:p-5">
          <div class="relative aspect-square max-h-[45vh] w-full overflow-hidden rounded-2xl bg-slate-900">
            <video
              ref="videoRef"
              class="h-full w-full object-cover"
              playsinline
              muted
            />

            <!-- Framing guide -->
            <div v-if="!errorMessage" class="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div class="relative h-3/5 w-3/5 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]">
                <span class="absolute -left-0.5 -top-0.5 h-6 w-6 rounded-tl-2xl border-l-4 border-t-4 border-indigo-400"></span>
                <span class="absolute -right-0.5 -top-0.5 h-6 w-6 rounded-tr-2xl border-r-4 border-t-4 border-indigo-400"></span>
                <span class="absolute -bottom-0.5 -left-0.5 h-6 w-6 rounded-bl-2xl border-b-4 border-l-4 border-indigo-400"></span>
                <span class="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-br-2xl border-b-4 border-r-4 border-indigo-400"></span>
              </div>
            </div>

            <div
              v-if="errorMessage"
              class="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
            >
              <div class="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20">
                <i class="fas fa-video-slash text-xl text-rose-300"></i>
              </div>
              <p class="text-sm font-medium text-white/90">{{ errorMessage }}</p>
              <button
                type="button"
                class="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                @click="startCamera"
              >
                {{ t('qr.retryCamera') }}
              </button>
            </div>
          </div>

          <div class="mt-4 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2 text-xs text-slate-500">
              <span class="relative flex h-2.5 w-2.5">
                <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
              </span>
              {{ errorMessage ? t('qr.cameraIdle') : t('qr.scanning') }}
            </div>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 md:text-sm"
              @click="close"
            >
              <i class="fas fa-times"></i>
              {{ t('common.cancel') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import jsQR from 'jsqr'
import { t } from '../i18n'

export default {
  name: 'QrScanner',
  props: {
    open: { type: Boolean, default: false },
  },
  emits: ['close', 'decoded'],
  setup(props, { emit }) {
    const videoRef = ref(null)
    const errorMessage = ref('')

    let stream = null
    let animationFrame = null
    let canvas = null
    let stopped = true
    // Incremented every time a camera session starts or stops. Async work that
    // resolves after the user closes the modal (or restarts the camera) compares
    // against this token so it cannot resurrect a stale stream.
    let session = 0

    const releaseStream = (mediaStream) => {
      if (!mediaStream) return
      mediaStream.getTracks().forEach((track) => track.stop())
    }

    const stopCamera = () => {
      stopped = true
      session += 1

      if (animationFrame) {
        cancelAnimationFrame(animationFrame)
        animationFrame = null
      }

      if (stream) {
        releaseStream(stream)
        stream = null
      }

      if (videoRef.value) {
        try {
          videoRef.value.pause()
        } catch {
          // ignore: pausing a video without a source can throw
        }
        videoRef.value.srcObject = null
      }
    }

    const scanFrame = () => {
      if (stopped) return

      const video = videoRef.value
      if (!video || video.readyState !== video.HAVE_ENOUGH_DATA) {
        animationFrame = requestAnimationFrame(scanFrame)
        return
      }

      if (!canvas) {
        canvas = document.createElement('canvas')
      }

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      if (!canvas.width || !canvas.height) {
        animationFrame = requestAnimationFrame(scanFrame)
        return
      }

      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) {
        animationFrame = requestAnimationFrame(scanFrame)
        return
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
      // attemptBoth detects both dark-on-light and light-on-dark codes, which
      // matters for QR codes printed on dark labels or shown with inverted colours.
      const result = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      })

      if (result?.data) {
        stopped = true
        stopCamera()
        emit('decoded', result.data)
        emit('close')
        return
      }

      animationFrame = requestAnimationFrame(scanFrame)
    }

    const requestStream = async () => {
      const mediaDevices = navigator.mediaDevices

      try {
        return await mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        })
      } catch (error) {
        // OverconstrainedError means the camera exists but cannot satisfy the
        // requested resolution/facing mode. Retry with the simplest constraint
        // so slower laptops and older phones still work.
        if (error?.name !== 'OverconstrainedError' && error?.name !== 'ConstraintNotSatisfiedError') {
          throw error
        }
        return mediaDevices.getUserMedia({ video: true, audio: false })
      }
    }

    const startCamera = async () => {
      errorMessage.value = ''
      stopCamera()
      stopped = false
      const current = session

      if (!navigator.mediaDevices?.getUserMedia) {
        errorMessage.value = t('qr.cameraUnsupported')
        stopped = true
        return
      }

      await nextTick()

      try {
        const mediaStream = await requestStream()

        // The modal was closed or the camera restarted while we were waiting
        // for permission. Drop the stream instead of attaching it.
        if (stopped || current !== session || !videoRef.value) {
          releaseStream(mediaStream)
          return
        }

        stream = mediaStream
        videoRef.value.srcObject = mediaStream

        try {
          await videoRef.value.play()
        } catch (playError) {
          // play() rejects with AbortError when srcObject is swapped or the
          // stream is stopped mid-call. That is expected during close, so only
          // surface genuinely unexpected failures.
          if (playError?.name === 'AbortError') {
            if (current === session) stopCamera()
            return
          }
          throw playError
        }

        if (stopped || current !== session) {
          releaseStream(mediaStream)
          return
        }

        animationFrame = requestAnimationFrame(scanFrame)
      } catch (error) {
        if (current !== session) return
        console.error('Failed to start camera:', error)
        // Release any partially attached stream (for example when play()
        // failed) so the camera light does not stay on.
        stopCamera()

        if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
          errorMessage.value = t('qr.cameraDenied')
        } else if (error?.name === 'NotFoundError' || error?.name === 'OverconstrainedError') {
          errorMessage.value = t('qr.cameraNotFound')
        } else if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
          errorMessage.value = t('qr.cameraBusy')
        } else {
          errorMessage.value = t('qr.cameraError')
        }
      }
    }

    const close = () => {
      stopCamera()
      emit('close')
    }

    watch(
      () => props.open,
      (open) => {
        if (open) {
          startCamera()
        } else {
          stopCamera()
        }
      },
      { immediate: true },
    )

    onBeforeUnmount(stopCamera)

    return {
      t,
      videoRef,
      errorMessage,
      startCamera,
      close,
    }
  },
}
</script>

<style scoped>
.scanner-fade-enter-active,
.scanner-fade-leave-active {
  transition: opacity 0.2s ease;
}
.scanner-fade-enter-from,
.scanner-fade-leave-to {
  opacity: 0;
}
</style>

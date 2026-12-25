<template>
  <QrDialog
    v-if="open"
    scanner
    :title="t(classScan ? 'qr.scanClass' : 'qr.scanTitle')"
    :subtitle="t(classScan ? 'qr.rescan' : 'qr.scanSubtitle')"
    @close="close"
  >
    <div class="bg-slate-50 p-4 sm:p-5">
      <div class="relative overflow-hidden rounded-2xl bg-slate-900">
        <video
          ref="videoRef"
          v-show="!errorMessage"
          class="aspect-square max-h-[50dvh] w-full object-cover"
          playsinline
          muted
        />
        <div v-if="active" class="pointer-events-none absolute inset-0 grid place-items-center">
          <div class="scan-frame"></div>
        </div>
        <div v-else-if="!errorMessage" class="absolute inset-0 grid place-items-center">
          <i class="fas fa-spinner animate-spin text-2xl text-white"></i>
        </div>
        <div v-else class="flex flex-col items-center gap-4 bg-white px-5 py-8 text-center">
          <span class="grid h-14 w-14 place-items-center rounded-full bg-rose-50 text-rose-700">
            <i class="fas fa-video-slash text-xl"></i>
          </span>
          <p role="alert" class="text-sm leading-relaxed text-slate-700">{{ errorMessage }}</p>
          <button type="button" class="btn-primary" @click="startCamera">
            <i class="fas fa-rotate-right" aria-hidden="true"></i>
            {{ t('qr.retryCamera') }}
          </button>
        </div>
      </div>

      <div class="mt-4 flex items-center justify-between gap-3">
        <div role="status" class="flex items-center gap-2 text-sm text-slate-600">
          <span class="h-2.5 w-2.5 shrink-0 rounded-full" :class="active ? 'bg-emerald-600' : 'bg-slate-400'"></span>
          {{ errorMessage ? t('qr.cameraIdle') : active ? t('qr.scanning') : t('qr.starting') }}
        </div>
        <button type="button" class="btn-outline shrink-0" @click="close">{{ t('common.cancel') }}</button>
      </div>
    </div>
  </QrDialog>
</template>

<script>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import QrDialog from './QrDialog.vue'
import jsQR from 'jsqr'
import { t } from '../i18n'

export default {
  name: 'QrScanner',
  components: { QrDialog },
  props: {
    classScan: Boolean,
    open: { type: Boolean, default: false },
  },
  emits: ['close', 'decoded'],
  setup(props, { emit }) {
    const videoRef = ref(null)
    const active = ref(false)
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
      active.value = false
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

        await videoRef.value.play()

        if (stopped || current !== session) {
          releaseStream(mediaStream)
          return
        }

        active.value = true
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
      active,
      errorMessage,
      startCamera,
      close,
    }
  },
}
</script>

<style scoped>
.scan-frame {
  width: min(70%, 35dvh);
  aspect-ratio: 1;
  border: 3px solid white;
  border-radius: 18px;
  box-shadow: 0 0 0 100vmax rgb(8 22 38 / 45%);
}
</style>

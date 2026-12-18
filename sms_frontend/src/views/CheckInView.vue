<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/40">
    <!-- Header -->
    <header class="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-5 md:px-6">
      <div class="flex min-w-0 items-center gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-200">
          <i class="fas fa-qrcode text-white"></i>
        </div>
        <div class="min-w-0">
          <p class="truncate text-sm font-black tracking-tight text-slate-900 md:text-base">
            {{ publicInfo.school_name || 'EduCore' }}
          </p>
          <p class="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {{ t('checkIn.portal') }}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <LanguageSwitcher variant="dark" :compact="true" />
        <router-link
          to="/welcome"
          class="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 sm:inline-flex"
        >
          <i class="fas fa-arrow-left"></i>
          {{ t('common.backHome') }}
        </router-link>
      </div>
    </header>

    <main class="mx-auto w-full max-w-5xl px-4 pb-14 md:px-6">
      <!-- Hero -->
      <div class="mb-6 text-center md:mb-8">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
          <i class="fas fa-bolt"></i>
          {{ t('checkIn.badge') }}
        </span>
        <h1 class="mt-3 text-2xl font-black tracking-tight text-slate-900 md:text-4xl">
          {{ t('checkIn.title') }}
        </h1>
        <p class="mx-auto mt-2 max-w-xl text-xs text-slate-500 md:text-sm">
          {{ t('checkIn.subtitle') }}
        </p>

        <!-- Live school time & attendance rules (server-authoritative) -->
        <div class="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[10px] md:text-[11px]">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-600" :title="policy.timezone">
            <i class="fas fa-globe"></i>
            {{ serverClockLabel }}
          </span>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-700">
            <i class="fas fa-clock"></i>
            {{ t('checkIn.lateAfter', { time: lateAfterLabel }) }}
          </span>
          <span
            v-if="attendanceWindowLabel"
            class="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 font-semibold text-sky-700"
          >
            <i class="fas fa-door-open"></i>
            {{ attendanceWindowLabel }}
          </span>
          <span
            v-if="policy.isOpen === false"
            class="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 font-semibold text-rose-600"
          >
            <i class="fas fa-lock"></i>
            {{ t('checkIn.closed') }}
          </span>
        </div>
      </div>

      <div class="grid gap-4 md:gap-5 lg:grid-cols-[0.9fr,1.1fr]">
        <!-- Class / context card -->
        <section class="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl shadow-slate-200/50 md:rounded-3xl">
          <div class="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-5 text-white md:p-6">
            <div class="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10"></div>
            <div class="absolute -bottom-16 -left-8 h-40 w-40 rounded-full bg-white/5"></div>

            <div class="relative">
              <p class="text-[10px] font-bold uppercase tracking-wider text-white/60">
                {{ t('checkIn.class') }}
              </p>

              <template v-if="loadingClass">
                <div class="mt-4 space-y-3">
                  <div class="h-7 w-2/3 animate-pulse rounded-lg bg-white/20"></div>
                  <div class="h-4 w-1/2 animate-pulse rounded-lg bg-white/15"></div>
                  <div class="h-4 w-2/3 animate-pulse rounded-lg bg-white/15"></div>
                </div>
              </template>

              <template v-else-if="classInfo">
                <h2 class="mt-2 text-2xl font-black tracking-tight md:text-3xl">
                  {{ classInfo.name }}
                </h2>
                <p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/70">
                  <span v-if="classInfo.grade_level">
                    <i class="fas fa-layer-group mr-1"></i>{{ t('checkIn.grade') }} {{ classInfo.grade_level }}
                  </span>
                  <span v-if="subjectName">
                    <i class="fas fa-book mr-1"></i>{{ t('checkIn.subject') }} {{ subjectName }}
                  </span>
                  <span v-if="classInfo.room">
                    <i class="fas fa-door-open mr-1"></i>{{ classInfo.room }}
                  </span>
                </p>

                <div class="mt-5 grid grid-cols-2 gap-2">
                  <div class="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                    <p class="text-[10px] uppercase tracking-wider text-white/60">{{ t('checkIn.teacher') }}</p>
                    <p class="mt-1 truncate text-sm font-bold">{{ classInfo.teacher || '—' }}</p>
                  </div>
                  <div class="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                    <p class="text-[10px] uppercase tracking-wider text-white/60">{{ t('checkIn.students') }}</p>
                    <p class="mt-1 text-sm font-bold">{{ classInfo.studentCount }}</p>
                  </div>
                </div>
              </template>

              <template v-else>
                <h2 class="mt-2 text-2xl font-black tracking-tight md:text-3xl">
                  {{ t('checkIn.genericTitle') }}
                </h2>
                <p class="mt-2 text-xs text-white/70">
                  {{ t('checkIn.genericSubtitle') }}
                </p>
              </template>
            </div>
          </div>

          <div class="p-5 md:p-6">
            <div
              v-if="classError"
              class="mb-4 flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs text-amber-800"
            >
              <i class="fas fa-triangle-exclamation mt-0.5"></i>
              <div class="flex-1">
                <p class="font-semibold">{{ classError }}</p>
                <button
                  type="button"
                  class="mt-1 font-bold text-amber-700 underline decoration-amber-300 underline-offset-2 hover:text-amber-900"
                  @click="loadClass"
                >
                  {{ t('checkIn.retry') }}
                </button>
              </div>
            </div>

            <ul class="space-y-3">
              <li class="flex items-start gap-3">
                <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <i class="fas fa-qrcode text-xs"></i>
                </span>
                <div>
                  <p class="text-xs font-bold text-slate-800">{{ t('checkIn.tips.scan.title') }}</p>
                  <p class="text-[11px] text-slate-500">{{ t('checkIn.tips.scan.desc') }}</p>
                </div>
              </li>
              <li class="flex items-start gap-3">
                <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <i class="fas fa-clock text-xs"></i>
                </span>
                <div>
                  <p class="text-xs font-bold text-slate-800">{{ t('checkIn.tips.late.title') }}</p>
                  <p class="text-[11px] text-slate-500">{{ t('checkIn.tips.late.desc') }}</p>
                </div>
              </li>
              <li class="flex items-start gap-3">
                <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <i class="fas fa-shield-halved text-xs"></i>
                </span>
                <div>
                  <p class="text-xs font-bold text-slate-800">{{ t('checkIn.tips.safe.title') }}</p>
                  <p class="text-[11px] text-slate-500">{{ t('checkIn.tips.safe.desc') }}</p>
                </div>
              </li>
            </ul>
          </div>
        </section>

        <!-- Check-in form / result -->
        <section class="rounded-2xl border border-slate-100 bg-white p-5 shadow-xl shadow-slate-200/50 md:rounded-3xl md:p-6">
          <!-- Result -->
          <div v-if="result" class="flex h-full flex-col">
            <div class="flex flex-1 flex-col items-center justify-center py-4 text-center">
              <div
                class="flex h-16 w-16 items-center justify-center rounded-full shadow-lg"
                :class="result.alreadyCheckedIn
                  ? 'bg-amber-100 text-amber-600 shadow-amber-100'
                  : 'bg-emerald-100 text-emerald-600 shadow-emerald-100'"
              >
                <i class="fas text-2xl" :class="result.alreadyCheckedIn ? 'fa-clock-rotate-left' : 'fa-check'"></i>
              </div>

              <h2 class="mt-4 text-xl font-black tracking-tight text-slate-900 md:text-2xl">
                {{ result.alreadyCheckedIn ? t('checkIn.alreadyTitle') : t('checkIn.successTitle') }}
              </h2>
              <p class="mt-1 max-w-sm text-xs text-slate-500 md:text-sm">
                {{ result.alreadyCheckedIn ? t('checkIn.alreadyMessage') : t('checkIn.successMessage') }}
              </p>

              <div class="mt-5 w-full rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div class="flex items-center gap-3">
                  <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-black text-white shadow-md">
                    {{ initials }}
                  </div>
                  <div class="min-w-0 text-left">
                    <p class="truncate text-sm font-bold text-slate-900 md:text-base">
                      {{ result.student?.fullName }}
                    </p>
                    <p class="truncate font-mono text-[11px] text-slate-500">
                      {{ result.student?.studentCode }}
                    </p>
                  </div>
                </div>

                <div class="mt-4 grid grid-cols-2 gap-2 text-left">
                  <div class="rounded-xl bg-white p-2.5 shadow-sm">
                    <p class="text-[9px] font-bold uppercase tracking-wider text-slate-400">{{ t('checkIn.statusLabel') }}</p>
                    <span
                      class="mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                      :class="result.status === 'present'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'"
                    >
                      <i class="fas" :class="result.status === 'present' ? 'fa-check-circle' : 'fa-clock'"></i>
                      {{ result.status === 'present' ? t('checkIn.present') : t('checkIn.late') }}
                    </span>
                  </div>
                  <div class="rounded-xl bg-white p-2.5 shadow-sm">
                    <p class="text-[9px] font-bold uppercase tracking-wider text-slate-400">{{ t('checkIn.timeLabel') }}</p>
                    <p class="mt-1 font-mono text-xs font-bold text-slate-700">
                      {{ formatTime12h(result.attendance?.checkInTime) || '—' }}
                    </p>
                  </div>
                </div>

                <p v-if="result.class?.name" class="mt-2 text-[11px] font-semibold text-slate-500">
                  <i class="fas fa-graduation-cap mr-1 text-indigo-400"></i>
                  {{ result.class.name }}
                </p>
                <p v-if="result.subject?.name" class="mt-1 text-[11px] font-semibold text-slate-500">
                  <i class="fas fa-book mr-1 text-indigo-400"></i>
                  {{ t('checkIn.subject') }}: {{ result.subject.name }}
                </p>
              </div>
            </div>

            <div class="mt-4 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-200"
                @click="checkAnother"
              >
                <i class="fas fa-rotate-left"></i>
                {{ t('checkIn.checkAnother') }}
              </button>
              <router-link
                to="/welcome"
                class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:shadow-lg"
              >
                {{ t('common.backHome') }}
                <i class="fas fa-arrow-right"></i>
              </router-link>
            </div>
          </div>

          <!-- Form -->
          <form v-else class="flex h-full flex-col" @submit.prevent="submit">
            <div class="flex items-center gap-2">
              <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <i class="fas fa-user-check text-sm"></i>
              </span>
              <div>
                <h2 class="text-base font-black tracking-tight text-slate-900 md:text-lg">
                  {{ t('checkIn.formTitle') }}
                </h2>
                <p class="text-[11px] text-slate-500">{{ t('checkIn.formSubtitle') }}</p>
              </div>
            </div>

            <div class="mt-5 flex-1">
              <label for="student-code" class="mb-1.5 block text-xs font-bold text-slate-600">
                {{ t('checkIn.studentCode') }}
              </label>
              <div class="relative">
                <i class="fas fa-id-card absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"></i>
                <input
                  id="student-code"
                  ref="codeInput"
                  v-model="studentCode"
                  type="text"
                  autocomplete="off"
                  autocapitalize="characters"
                  :placeholder="t('checkIn.studentCodePlaceholder')"
                  class="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm font-mono uppercase tracking-wide text-slate-800 outline-none transition placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                >
              </div>
              <p class="mt-1.5 text-[11px] text-slate-400">
                {{ t('checkIn.studentCodeHint') }}
              </p>

              <div class="mt-3">
                <button
                  type="button"
                  class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/60 px-3 py-2.5 text-xs font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-50 md:text-sm"
                  @click="showScanner = true"
                >
                  <i class="fas fa-camera"></i>
                  {{ t('checkIn.scanWithCamera') }}
                </button>
              </div>

              <div
                v-if="errorMessage"
                class="mt-4 flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700"
              >
                <i class="fas fa-circle-exclamation mt-0.5"></i>
                <span class="font-medium">{{ errorMessage }}</span>
              </div>
            </div>

            <button
              type="submit"
              :disabled="submitting || !studentCode.trim()"
              class="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200/70 transition hover:shadow-xl hover:shadow-indigo-200/80 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              <i class="fas" :class="submitting ? 'fa-circle-notch fa-spin' : 'fa-check'"></i>
              {{ submitting ? t('checkIn.submitting') : t('checkIn.submit') }}
            </button>

            <p class="mt-3 text-center text-[10px] leading-relaxed text-slate-400">
              {{ t('checkIn.privacy') }}
            </p>
          </form>
        </section>
      </div>
    </main>

    <QrScanner
      :open="showScanner"
      @close="showScanner = false"
      @decoded="handleScannedCode"
    />
  </div>
</template>

<script>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import LanguageSwitcher from '../components/LanguageSwitcher.vue'
import QrScanner from '../components/QrScanner.vue'
import attendanceAPI from '../services/attendanceService'
import { getPublicInfo } from '../services/settingsService'
import { t } from '../i18n'

export default {
  name: 'CheckInView',
  components: { LanguageSwitcher, QrScanner },
  setup() {
    const route = useRoute()

    const classId = ref(null)
    const classInfo = ref(null)
    const loadingClass = ref(false)
    const classError = ref('')
    const subjectId = ref(null)
    const subjectName = ref('')

    const studentCode = ref('')
    const codeInput = ref(null)
    const submitting = ref(false)
    const errorMessage = ref('')
    const result = ref(null)
    const showScanner = ref(false)

    const policy = ref({
      timezone: 'Asia/Phnom_Penh',
      lateAfter: '09:00',
      attendanceOpen: '06:00',
      attendanceClose: '18:00',
      isOpen: true,
    })
    const publicInfo = ref({ school_name: '' })
    const clockNow = ref(new Date())
    let clockTimer = null

    const lateAfterLabel = computed(() =>
      attendanceAPI.formatTime12h(policy.value.lateAfter),
    )

    const attendanceWindowLabel = computed(() => {
      const open = attendanceAPI.formatTime12h(policy.value.attendanceOpen)
      const close = attendanceAPI.formatTime12h(policy.value.attendanceClose)
      return open && close ? `${open} – ${close}` : ''
    })

    const serverClockLabel = computed(() => {
      try {
        return new Intl.DateTimeFormat('en-US', {
          timeZone: policy.value.timezone || 'Asia/Phnom_Penh',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }).format(clockNow.value)
      } catch (error) {
        return clockNow.value.toLocaleTimeString()
      }
    })

    const formatTime12h = (value) => attendanceAPI.formatTime12h(value)

    const loadPolicy = async () => {
      try {
        const { data } = await attendanceAPI.getPolicy()
        policy.value = { ...policy.value, ...(data || {}) }
      } catch (error) {
        console.error('Failed to load attendance policy:', error)
      }
    }

    const loadPublicInfo = async () => {
      try {
        const { data } = await getPublicInfo()
        publicInfo.value = data || {}
      } catch (error) {
        console.error('Failed to load school info:', error)
      }
    }

    const initials = computed(() => {
      const name = result.value?.student?.fullName || ''
      return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('')
    })

    const loadClass = async () => {
      if (!classId.value) return

      loadingClass.value = true
      classError.value = ''

      try {
        const response = await attendanceAPI.getCheckInClassInfo(
          classId.value,
          subjectId.value,
        )
        const info = response.data || {}
        classInfo.value = info
        // Prefer the server's authoritative subject name when available.
        if (info.subject?.name) subjectName.value = info.subject.name
      } catch (error) {
        console.error('Failed to load class info:', error)
        classInfo.value = null
        classError.value = t('checkIn.classError')
      } finally {
        loadingClass.value = false
      }
    }

    const firstParam = (value) => (Array.isArray(value) ? value[0] : value)

    const parseQueryClass = () => {
      // Compact /c/:classId/:subjectId links and older ?class= links.
      const value = firstParam(route.params.classId) ?? firstParam(route.query.class)
      const parsed = Number(value)
      classId.value = Number.isFinite(parsed) && parsed > 0 ? parsed : null
    }

    const parseQuerySubject = () => {
      const value =
        firstParam(route.params.subjectId) ?? firstParam(route.query.subjectId)
      const parsed = Number(value)
      subjectId.value = Number.isFinite(parsed) && parsed > 0 ? parsed : null

      const nameValue = firstParam(route.query.subjectName)
      subjectName.value = nameValue ? String(nameValue) : ''
    }

    const handleScannedCode = async (raw) => {
      const text = String(raw || '').trim()

      if (!text) {
        errorMessage.value = t('checkIn.invalidQr')
        return
      }

      // Class QR codes use the compact /c/<class>/<subject> path (older ones
      // carry ?class=<id>). Use them to select the class rather than error.
      if (/^https?:\/\//i.test(text)) {
        let url = null
        try {
          url = new URL(text)
        } catch (error) {
          console.error('Failed to parse scanned URL:', error)
        }

        const direct = url
          ? url.searchParams.get('studentCode') ||
            url.searchParams.get('student') ||
            url.searchParams.get('code')
          : null

        // Only auto-submit codes coming from this app's own QR URLs. A QR
        // from an unknown origin must not silently check someone in.
        if (direct && url?.origin === window.location.origin) {
          studentCode.value = direct.trim()
          submit()
          return
        }

        const compact = url
          ? url.pathname.match(/\/c\/(\d+)(?:\/(\d+))?\/?$/)
          : null
        const scannedClass = compact
          ? Number(compact[1])
          : url
            ? Number(url.searchParams.get('class'))
            : NaN

        if (Number.isFinite(scannedClass) && scannedClass > 0) {
          const scannedSubjectRaw = compact
            ? compact[2]
            : url
              ? url.searchParams.get('subjectId')
              : null
          const scannedSubject = Number(scannedSubjectRaw)
          const hasSubject =
            Number.isFinite(scannedSubject) && scannedSubject > 0
          const sameClass = scannedClass === classId.value
          const sameSubject = !hasSubject || scannedSubject === subjectId.value

          if (hasSubject) {
            subjectId.value = scannedSubject
            const scannedName = url ? url.searchParams.get('subjectName') : null
            if (scannedName) subjectName.value = scannedName
          }

          if (sameClass && sameSubject) {
            errorMessage.value = t('checkIn.classQrScanned')
            return
          }

          classId.value = scannedClass
          await loadClass()
          showScanner.value = false
          errorMessage.value = ''
          return
        }

        errorMessage.value = t('checkIn.invalidQr')
        return
      }

      studentCode.value = text
      submit()
    }

    const submit = async () => {
      const code = studentCode.value.trim()
      errorMessage.value = ''

      if (!code) {
        errorMessage.value = t('checkIn.enterCode')
        return
      }

      // Refresh the window state in case this page stayed open across a
      // boundary; the server enforces the same rule on the request itself.
      await loadPolicy()

      if (policy.value.isOpen === false) {
        errorMessage.value = t('checkIn.windowClosed', {
          window: attendanceWindowLabel.value,
        })
        return
      }

      submitting.value = true

      try {
        const payload = { studentCode: code }
        if (classId.value && classInfo.value) payload.classId = classId.value
        if (subjectId.value) payload.subjectId = subjectId.value

        const response = await attendanceAPI.checkIn(payload)
        result.value = response.data
      } catch (error) {
        console.error('Check-in failed:', error)
        const message = error?.response?.data?.message
        if (Array.isArray(message)) {
          errorMessage.value = message.join(', ')
        } else {
          errorMessage.value = message || t('checkIn.errorGeneric')
        }
      } finally {
        submitting.value = false
      }
    }

    const checkAnother = async () => {
      result.value = null
      studentCode.value = ''
      errorMessage.value = ''
      await nextTick()
      codeInput.value?.focus()
    }

    onMounted(async () => {
      parseQueryClass()
      parseQuerySubject()

      clockTimer = setInterval(() => {
        clockNow.value = new Date()
      }, 1000)

      loadPolicy()
      loadPublicInfo()

      const nameParam = route.query.name
      const nameValue = Array.isArray(nameParam) ? nameParam[0] : nameParam
      if (nameValue) {
        classInfo.value = { name: String(nameValue), studentCount: null }
      }

      await loadClass()
      await nextTick()
      codeInput.value?.focus()
    })

    onUnmounted(() => {
      clearInterval(clockTimer)
    })

    return {
      t,
      classInfo,
      loadingClass,
      classError,
      subjectId,
      subjectName,
      studentCode,
      codeInput,
      submitting,
      errorMessage,
      result,
      showScanner,
      initials,
      loadClass,
      handleScannedCode,
      submit,
      checkAnother,
      policy,
      publicInfo,
      lateAfterLabel,
      attendanceWindowLabel,
      serverClockLabel,
      formatTime12h,
    }
  },
}
</script>

<template>
  <div class="space-y-5 md:space-y-6">
    <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="flex items-start gap-3">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <SparklesIcon class="h-5 w-5" />
        </div>
        <div>
          <h2 class="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
            {{ t('studentSpin.title') }}
          </h2>
          <p class="mt-0.5 text-xs text-gray-500 md:text-sm">
            {{ t('studentSpin.subtitle') }}
          </p>
        </div>
      </div>
    </header>

    <div
      v-if="errorMessage"
      class="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
    >
      {{ errorMessage }}
    </div>

    <section class="card card-shadow p-4 md:p-6">
      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <!-- Wheel -->
        <div class="flex flex-col items-center justify-center">
          <div class="relative aspect-square w-full max-w-[400px]">
            <!-- Pointer -->
            <div class="absolute left-1/2 top-0 z-20 -translate-x-1/2">
              <div class="h-0 w-0 border-x-8 border-t-[18px] border-x-transparent border-t-indigo-600 drop-shadow" />
            </div>

            <div
              class="absolute inset-0 rounded-full border-4 border-white shadow-xl ring-1 ring-gray-200"
              :style="wheelStyle"
            >
              <span
                v-for="(student, index) in wheelStudents"
                :key="student.id"
                class="absolute left-1/2 top-1/2 max-w-[6rem] -translate-x-1/2 -translate-y-1/2 truncate text-center text-[10px] font-bold text-gray-700"
                :style="labelStyle(index)"
              >
                {{ shortName(student) }}
              </span>
            </div>

            <div
              class="absolute left-1/2 top-1/2 z-10 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-white text-indigo-600 shadow-lg"
            >
              <SparklesIcon v-if="!spinning" class="h-7 w-7" />
              <span v-else class="text-xs font-bold">{{ t('studentSpin.spinning') }}</span>
            </div>
          </div>

          <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              class="btn-primary min-h-11 px-5"
              :disabled="!selectedClassId || wheelStudents.length === 0 || spinning"
              @click="spin"
            >
              <SparklesIcon class="h-4 w-4" />
              {{ spinning ? t('studentSpin.spinning') : (result ? t('studentSpin.spinAgain') : t('studentSpin.spin')) }}
            </button>
            <button
              type="button"
              class="btn-outline min-h-11"
              :aria-pressed="soundEnabled"
              :aria-label="t('studentSpin.sound')"
              @click="toggleSound"
            >
              <component :is="soundEnabled ? SpeakerWaveIcon : SpeakerXMarkIcon" class="h-5 w-5" />
              {{ soundEnabled ? t('studentSpin.soundOn') : t('studentSpin.soundOff') }}
            </button>
          </div>

          <p class="mt-2 text-center text-[11px] text-gray-400">
            {{ t('studentSpin.pickHint') }}
          </p>
        </div>

        <!-- Controls and result -->
        <div class="space-y-4">
          <div>
            <label class="form-label" for="spin-class">
              {{ t('studentSpin.selectClass') }}
            </label>
            <select
              id="spin-class"
              v-model="selectedClassId"
              class="form-input"
              :disabled="spinning || loading"
            >
              <option v-for="klass in classes" :key="klass.id" :value="klass.id">
                {{ klass.name }} — {{ t('studentSpin.studentsAvailable', { count: klass.student_count }) }}
              </option>
            </select>
          </div>

          <div
            class="rounded-2xl border border-gray-100 bg-gray-50/70 p-4"
            :class="{ 'opacity-50': spinning }"
          >
            <template v-if="spinning">
              <p class="text-center text-sm font-semibold text-indigo-600">
                {{ t('studentSpin.spinning') }}
              </p>
            </template>
            <template v-else-if="result">
              <p class="text-[10px] font-bold uppercase tracking-widest text-indigo-500">
                {{ t('studentSpin.resultTitle') }}
              </p>
              <p class="mt-1 text-2xl font-bold text-gray-900">
                {{ result.full_name }}
              </p>
              <dl class="mt-3 space-y-1 text-xs text-gray-500">
                <div class="flex justify-between gap-2">
                  <dt>{{ t('studentSpin.studentCode') }}</dt>
                  <dd class="font-semibold text-gray-700">{{ result.student_code }}</dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt>{{ t('studentSpin.classLabel') }}</dt>
                  <dd class="font-semibold text-gray-700">{{ result.class_name }}</dd>
                </div>
              </dl>
              <p class="mt-3 rounded-xl bg-indigo-50 px-3 py-2 text-center text-sm font-semibold text-indigo-700">
                {{ t('studentSpin.askPrompt', { name: result.full_name }) }}
              </p>
            </template>
            <template v-else>
              <p class="text-center text-sm text-gray-500">
                {{ wheelStudents.length
                  ? t('studentSpin.studentsAvailable', { count: wheelStudents.length })
                  : t('studentSpin.noStudents') }}
              </p>
            </template>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

import { SparklesIcon, SpeakerWaveIcon, SpeakerXMarkIcon } from '@heroicons/vue/24/outline'

import {
  getSpinClasses,
  getSpinStudents,
  spinStudent,
} from '../services/studentSpinService'
import { getApiErrorMessage } from '../services/api'
import { t } from '../i18n'

const classes = ref([])
const wheelStudents = ref([])
const selectedClassId = ref(null)
const loading = ref(false)
const spinning = ref(false)
const result = ref(null)
const previousId = ref(null)
const rotation = ref(0)
const errorMessage = ref('')

const SPIN_DURATION_MS = 2600
const COLORS = ['#e0e7ff', '#c7d2fe', '#ddd6fe', '#fce7f3', '#dbeafe', '#ccfbf1']
let revealTimer = null
const SOUND_KEY = 'educore.student-spin.sound'
const soundEnabled = ref(localStorage.getItem(SOUND_KEY) !== 'off')
let disposed = false
let audioContext = null
let output = null
let tickTimer = null

const ensureAudio = () => {
  if (!soundEnabled.value || disposed) return null
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null

  if (!audioContext) {
    try {
      audioContext = new AudioContextClass()
      output = audioContext.createGain()
      output.connect(audioContext.destination)
    } catch {
      // A browser may restrict audio. The class draw must still work.
      audioContext = null
      return null
    }
  }

  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {})
  }

  return audioContext
}

const toggleSound = () => {
  soundEnabled.value = !soundEnabled.value
  try {
    localStorage.setItem(SOUND_KEY, soundEnabled.value ? 'on' : 'off')
  } catch {
    // The toggle still works when persistent storage is unavailable.
  }
  if (soundEnabled.value) ensureAudio()
  if (output) {
    output.gain.setTargetAtTime(soundEnabled.value ? 1 : 0, audioContext.currentTime, 0.005)
  }
}

const playTone = ({
  frequency,
  duration = 0.06,
  volume = 0.06,
  type = 'sine',
  when = 0,
}) => {
  const ctx = audioContext
  if (!soundEnabled.value || !ctx || ctx.state !== 'running') return

  const startAt = ctx.currentTime + when
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()

  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, startAt)

  if (type === 'triangle') {
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.48, startAt + duration)
  }

  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(volume, startAt + (type === 'triangle' ? 0.002 : 0.012))
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)

  oscillator.connect(gain)
  gain.connect(output)
  oscillator.start(startAt)
  oscillator.stop(startAt + duration)
}

const startSpinSound = () => {
  stopSpinSound()
  const startedAt = performance.now()

  const tick = () => {
    const elapsed = performance.now() - startedAt
    const progress = Math.min(elapsed / SPIN_DURATION_MS, 1)
    // Short pitched clicks spread out as the wheel slows.
    const frequency = 1150 - progress * 430
    const volume = 0.085 - progress * 0.025
    playTone({ frequency, duration: 0.045, volume, type: 'triangle' })

    if (elapsed < SPIN_DURATION_MS - 120) {
      const nextDelay = 48 + progress * progress * 300
      tickTimer = setTimeout(tick, nextDelay)
    }
  }

  tick()
}

const stopSpinSound = () => {
  if (tickTimer) {
    clearTimeout(tickTimer)
    tickTimer = null
  }
}

const playResultSound = () => {
  playTone({ frequency: 660, duration: 0.3, volume: 0.09 })
  playTone({ frequency: 880, duration: 0.36, volume: 0.08, when: 0.105 })
  playTone({ frequency: 1175, duration: 0.55, volume: 0.065, when: 0.21 })
}

const segmentAngle = computed(() =>
  wheelStudents.value.length ? 360 / wheelStudents.value.length : 0,
)

const wheelStyle = computed(() => {
  const count = wheelStudents.value.length
  if (!count) return { background: '#f3f4f6' }

  const angle = 360 / count
  const segments = wheelStudents.value.map((_, index) => {
    const color = COLORS[index % COLORS.length]
    return `${color} ${index * angle}deg ${(index + 1) * angle}deg`
  })

  return {
    background: `conic-gradient(from ${-angle / 2}deg, ${segments.join(', ')})`,
    transform: `rotate(${rotation.value}deg)`,
    transitionProperty: 'transform',
    transitionDuration: spinning.value ? `${SPIN_DURATION_MS}ms` : '0ms',
    transitionTimingFunction: 'cubic-bezier(0.12, 0.72, 0.12, 1)',
  }
})

const labelStyle = (index) => {
  const angle = index * segmentAngle.value
  return {
    transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-9rem) rotate(${-angle}deg)`,
  }
}

const shortName = (student) => {
  const first = student.first_name || ''
  const initial = student.last_name ? `${student.last_name.charAt(0)}.` : ''
  return `${first} ${initial}`.trim() || student.student_code
}

const loadClasses = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    classes.value = await getSpinClasses()
    const firstWithStudents = classes.value.find((klass) => klass.student_count > 0)
    selectedClassId.value = (
      firstWithStudents || classes.value[0]
    )?.id ?? null
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, t('studentSpin.loadError'))
  } finally {
    loading.value = false
  }
}

const loadStudents = async () => {
  result.value = null
  previousId.value = null
  rotation.value = 0
  wheelStudents.value = []

  if (!selectedClassId.value) return

  errorMessage.value = ''
  try {
    wheelStudents.value = await getSpinStudents(selectedClassId.value)
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, t('studentSpin.loadError'))
  }
}

const animateTo = (index) => {
  const angle = segmentAngle.value
  const target = ((-index * angle) % 360 + 360) % 360
  const current = ((rotation.value % 360) + 360) % 360
  let delta = target - current
  if (delta < 0) delta += 360

  rotation.value += 360 * 4 + delta
}

const spin = async () => {
  if (spinning.value || !selectedClassId.value || wheelStudents.value.length === 0) {
    return
  }

  ensureAudio()
  errorMessage.value = ''
  result.value = null
  spinning.value = true

  try {
    const response = await spinStudent(selectedClassId.value, previousId.value)
    if (disposed) return
    const picked = response?.student
    const index = wheelStudents.value.findIndex(
      (student) => Number(student.id) === Number(picked?.id),
    )

    animateTo(index >= 0 ? index : 0)
    startSpinSound()

    revealTimer = setTimeout(() => {
      stopSpinSound()
      playResultSound()
      result.value = picked
      previousId.value = picked?.id ?? null
      spinning.value = false
      revealTimer = null
    }, SPIN_DURATION_MS)
  } catch (error) {
    stopSpinSound()
    spinning.value = false
    errorMessage.value = getApiErrorMessage(error, t('studentSpin.spinError'))
  }
}

watch(selectedClassId, loadStudents)

onMounted(loadClasses)

onUnmounted(() => {
  disposed = true
  if (revealTimer) clearTimeout(revealTimer)
  stopSpinSound()
  if (audioContext) {
    audioContext.close().catch(() => {})
    audioContext = null
  }
})
</script>

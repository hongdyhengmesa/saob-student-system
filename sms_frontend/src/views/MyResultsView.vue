<template>
  <div class="space-y-5 md:space-y-6">
    <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="flex items-start gap-3">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <ChartBarIcon class="h-5 w-5" />
        </div>
        <div>
          <h2 class="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">My Results</h2>
          <p class="mt-0.5 text-xs text-gray-500 md:text-sm">
            View your monthly scores, grade, and class rank.
          </p>
        </div>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
        @click="printResults"
      >
        <PrinterIcon class="h-4 w-4" />
        Print
      </button>
    </header>

    <div
      v-if="errorMessage"
      class="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
    >
      {{ errorMessage }}
    </div>

    <!-- Filters -->
    <section class="card card-shadow p-4">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label class="block">
          <span class="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Year</span>
          <select v-model="selectedYear" class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100">
            <option v-for="year in yearOptions" :key="year" :value="year">{{ year }}</option>
          </select>
        </label>

        <label class="block">
          <span class="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Semester</span>
          <select v-model="selectedSemester" class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100">
            <option value="all">All semesters</option>
            <option :value="1">Semester 1</option>
            <option :value="2">Semester 2</option>
          </select>
        </label>

        <label class="block">
          <span class="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Month</span>
          <select v-model="selectedMonth" class="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100">
            <option value="all">All months</option>
            <option v-for="month in availableMonths" :key="month.value" :value="month.value">
              {{ month.label }}
            </option>
          </select>
        </label>
      </div>
    </section>

    <!-- Summary -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="card card-shadow p-4">
        <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Average</p>
        <p class="mt-2 text-2xl font-bold" :class="averageTone(summary.average)">
          {{ formatScore(summary.average) }}<span v-if="summary.average != null" class="text-sm font-semibold">%</span>
        </p>
        <p class="mt-1 text-xs text-gray-500">Based on filtered results</p>
      </div>
      <div class="card card-shadow p-4">
        <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Latest grade</p>
        <p class="mt-2 text-2xl font-bold text-gray-900">{{ latestScore?.grade || '—' }}</p>
        <p class="mt-1 text-xs text-gray-500">{{ latestScore ? monthLabel(latestScore.month) + ' ' + latestScore.year : 'No result yet' }}</p>
      </div>
      <div class="card card-shadow p-4">
        <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Latest rank</p>
        <p class="mt-2 text-2xl font-bold text-indigo-600">{{ latestScore?.rank && latestScore.rank !== '-' ? '#' + latestScore.rank : '—' }}</p>
        <p class="mt-1 text-xs text-gray-500">{{ latestScore?.class_name || 'Class rank' }}</p>
      </div>
      <div class="card card-shadow p-4">
        <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Results</p>
        <p class="mt-2 text-2xl font-bold text-gray-900">{{ filteredScores.length }}</p>
        <p class="mt-1 text-xs text-gray-500">Score record(s)</p>
      </div>
    </section>

    <!-- Results list -->
    <section class="card card-shadow overflow-hidden">
      <div class="border-b border-gray-100 px-4 py-4 md:px-5">
        <h3 class="text-sm font-bold text-gray-900">Score records</h3>
        <p class="mt-0.5 text-xs text-gray-500">
          {{ studentName ? `Student: ${studentName}` : 'Your monthly subject scores' }}
        </p>
      </div>

      <div v-if="loading" class="px-4 py-10 text-center text-sm text-gray-500">
        Loading results...
      </div>

      <div v-else-if="filteredScores.length === 0" class="px-4 py-10 text-center">
        <p class="text-sm font-medium text-gray-700">No results found</p>
        <p class="mt-1 text-xs text-gray-500">Your scores will appear here when teachers publish them.</p>
      </div>

      <div v-else class="divide-y divide-gray-100">
        <article
          v-for="score in filteredScores"
          :key="score.id"
          class="p-4 md:p-5"
        >
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h4 class="text-sm font-bold text-gray-900">
                  {{ monthLabel(score.month) }} {{ score.year }}
                </h4>
                <span class="badge-indigo badge">{{ score.class_name }}</span>
                <span class="badge px-2 py-0.5 text-xs" :class="gradeClass(score.grade)">{{ score.grade || '—' }}</span>
              </div>
              <p class="mt-1 text-xs text-gray-500">
                Semester {{ score.semester || (score.month <= 6 ? 1 : 2) }}
                <span class="mx-1 text-gray-300">•</span>
                Rank: <span class="font-semibold text-gray-700">{{ score.rank && score.rank !== '-' ? '#' + score.rank : '—' }}</span>
              </p>
            </div>

            <div class="flex items-center gap-4 rounded-xl bg-gray-50 px-3 py-2">
              <div class="text-center">
                <p class="text-[10px] uppercase tracking-wide text-gray-400">Total</p>
                <p class="text-sm font-bold text-gray-800">{{ formatScore(score.total) }}</p>
              </div>
              <div class="text-center">
                <p class="text-[10px] uppercase tracking-wide text-gray-400">Average</p>
                <p class="text-sm font-bold" :class="averageTone(score.average)">{{ formatScore(score.average) }}%</p>
              </div>
            </div>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            <div
              v-for="subject in SUBJECTS"
              :key="subject.key"
              class="rounded-xl bg-gray-50 px-2 py-2 text-center"
            >
              <p class="text-[10px] text-gray-400">{{ subject.short }}</p>
              <p class="mt-0.5 text-sm font-semibold" :class="scoreTone(score[subject.key], subjectMaxScore(subject.key, score.class_name))">
                {{ formatScore(score[subject.key]) }}
              </p>
              <p class="text-[10px] text-gray-300">/{{ subjectMaxScore(subject.key, score.class_name) }}</p>
            </div>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ChartBarIcon, PrinterIcon } from '@heroicons/vue/24/outline'
import { getApiErrorMessage } from '../services/api'
import { getMyScores } from '../services/scoreService'
import { getUser } from '../utils/auth'
import { SCORE_SUBJECTS, subjectMaxScore } from '../utils/scoreRules'

const SUBJECTS = SCORE_SUBJECTS
const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
]

const currentUser = getUser()
const studentName = computed(() => currentUser?.full_name || currentUser?.name || currentUser?.username || '')

const loading = ref(false)
const errorMessage = ref('')
const scores = ref([])

const currentYear = new Date().getFullYear()
const selectedYear = ref(currentYear)
const selectedSemester = ref('all')
const selectedMonth = ref('all')

const yearOptions = computed(() => {
  const years = new Set([currentYear, ...scores.value.map((s) => Number(s.year)).filter(Boolean)])
  return [...years].sort((a, b) => b - a)
})

const availableMonths = computed(() => {
  const months = new Set(
    scores.value
      .filter((s) => Number(s.year) === Number(selectedYear.value))
      .filter((s) => selectedSemester.value === 'all' || Number(s.semester || (s.month <= 6 ? 1 : 2)) === Number(selectedSemester.value))
      .map((s) => Number(s.month))
      .filter(Boolean),
  )
  return MONTHS.filter((month) => months.size === 0 || months.has(month.value))
})

const filteredScores = computed(() => {
  return scores.value.filter((score) => {
    if (Number(score.year) !== Number(selectedYear.value)) return false
    const semester = Number(score.semester || (Number(score.month) <= 6 ? 1 : 2))
    if (selectedSemester.value !== 'all' && semester !== Number(selectedSemester.value)) return false
    if (selectedMonth.value !== 'all' && Number(score.month) !== Number(selectedMonth.value)) return false
    return true
  })
})

const latestScore = computed(() => filteredScores.value[0] || scores.value[0] || null)

const summary = computed(() => {
  const values = filteredScores.value
    .map((score) => Number(score.average))
    .filter((value) => Number.isFinite(value))
  if (!values.length) return { average: null }
  return {
    average: Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2)),
  }
})

const monthLabel = (value) => MONTHS.find((month) => month.value === Number(value))?.label || `Month ${value}`
const formatScore = (value) => (value === null || value === undefined || value === '' ? '—' : value)

const averageTone = (average) => {
  const value = Number(average)
  if (!Number.isFinite(value)) return 'text-gray-900'
  if (value >= 80) return 'text-emerald-600'
  if (value >= 60) return 'text-amber-600'
  return 'text-rose-600'
}

const scoreTone = (value, max) => {
  const score = Number(value)
  if (!Number.isFinite(score)) return 'text-gray-400'
  const ratio = max > 0 ? score / max : 0
  if (ratio >= 0.8) return 'text-emerald-700'
  if (ratio >= 0.5) return 'text-amber-700'
  return 'text-rose-700'
}

const gradeClass = (grade) => {
  const map = {
    A: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    B: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
    C: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    D: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
    F: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  }
  return map[grade] || 'bg-gray-50 text-gray-600 ring-1 ring-gray-200'
}

const loadScores = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const { data } = await getMyScores()
    scores.value = Array.isArray(data) ? data : []
    if (scores.value.length > 0) {
      selectedYear.value = Number(scores.value[0].year) || currentYear
    }
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Failed to load your results.')
    scores.value = []
  } finally {
    loading.value = false
  }
}

watch(selectedSemester, () => {
  if (selectedMonth.value === 'all') return
  const month = Number(selectedMonth.value)
  const sem = month <= 6 ? 1 : 2
  if (selectedSemester.value !== 'all' && sem !== Number(selectedSemester.value)) {
    selectedMonth.value = 'all'
  }
})

const printResults = () => {
  window.print()
}

onMounted(loadScores)
</script>

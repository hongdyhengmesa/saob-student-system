<template>
  <div class="space-y-4 md:space-y-5">
    <!-- Error Alert -->
    <div v-if="connectionError" class="rounded-2xl border border-rose-200 bg-rose-50 p-4">
      <div class="flex items-start gap-3">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
          <ExclamationTriangleIcon class="h-5 w-5" />
        </div>
        <div class="min-w-0 flex-1">
          <h3 class="text-sm font-bold text-rose-800">Connection error</h3>
          <p class="mt-0.5 text-sm text-rose-600">
            Cannot connect to the server. Please make sure the backend is running.
          </p>
        </div>
        <button class="btn-outline btn-sm shrink-0" @click="retryConnection">
          <ArrowPathIcon class="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="card card-shadow p-12 text-center">
      <div class="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600"></div>
      <p class="mt-4 text-sm text-gray-500">Loading report data...</p>
    </div>

    <!-- No Data State -->
    <div v-else-if="!connectionError && studentList.length === 0" class="card card-shadow p-12 text-center">
      <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
        <DocumentTextIcon class="h-7 w-7" />
      </div>
      <h3 class="text-base font-bold text-gray-800">No report data available</h3>
      <p class="mt-1 text-sm text-gray-500">No scores have been added yet.</p>
      <router-link to="/scores" class="btn-primary mt-5 inline-flex">
        <PlusIcon class="h-4 w-4" />
        Add scores first
      </router-link>
    </div>

    <template v-else-if="studentList.length > 0">
      <!-- Header -->
      <header class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-start gap-3">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <DocumentTextIcon class="h-5 w-5" />
          </div>
          <div>
            <h2 class="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
              Student Report Card
            </h2>
            <p class="mt-0.5 text-xs text-gray-500 md:text-sm">
              Official academic performance report
            </p>
          </div>
        </div>

        <div class="print-hide flex flex-wrap items-center gap-2">
          <button class="btn-outline" @click="exportPDF">
            <ArrowDownTrayIcon class="h-4 w-4" />
            <span class="hidden sm:inline">Export PDF</span>
            <span class="sm:hidden">PDF</span>
          </button>
          <button class="btn-primary shadow-btn" @click="printReport">
            <PrinterIcon class="h-4 w-4" />
            Print
          </button>
        </div>
      </header>

      <!-- Student Selector -->
      <section class="print-hide card card-shadow p-4 md:p-5">
        <div class="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
          <div class="min-w-0 space-y-4">
            <div>
              <label class="section-label">Class</label>
              <div class="flex gap-2 overflow-x-auto pb-1">
                <button
                  v-for="group in classGroups"
                  :key="group.name"
                  class="chip"
                  :class="selectedClass === group.name
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200'"
                  @click="selectClass(group.name)"
                >
                  {{ group.name }}
                  <span class="text-[10px] font-medium opacity-60">{{ group.students.length }}</span>
                </button>
              </div>
            </div>

            <div>
              <label class="section-label">Student</label>
              <div class="relative">
                <UserIcon class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <select
                  v-model="selectedStudentId"
                  class="filter-select w-full appearance-none pl-9 pr-10"
                  @change="fetchReport"
                >
                  <optgroup v-for="group in visibleGroups" :key="group.name" :label="group.name">
                    <option v-for="student in group.students" :key="student.id" :value="student.id">
                      {{ truncateText(student.student_name, 26) }} &middot; {{ monthName(student.month) }} {{ student.year }}
                    </option>
                  </optgroup>
                </select>
                <ChevronDownIcon class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              </div>
            </div>
          </div>

          <div>
            <div class="flex gap-2">
              <button class="btn-outline" :disabled="!hasPreviousStudent" @click="previousStudent">
                <ChevronLeftIcon class="h-4 w-4" />
                Previous
              </button>
              <button class="btn-outline" :disabled="!hasNextStudent" @click="nextStudent">
                Next
                <ChevronRightIcon class="h-4 w-4" />
              </button>
            </div>
            <p class="mt-2 text-right text-[11px] text-gray-400">
              {{ currentStudentIndex + 1 }} of {{ visibleStudents.length }} in {{ selectedClass }}
            </p>
          </div>
        </div>

        <!-- Class Summary -->
        <div class="mt-5 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 md:grid-cols-4">
          <div v-for="stat in classStatCards" :key="stat.label" class="rounded-xl bg-gray-50 px-3 py-3">
            <p class="text-[11px] font-medium text-gray-500">{{ stat.label }}</p>
            <p class="mt-1 text-lg font-bold" :class="stat.tone">{{ stat.value }}</p>
          </div>
        </div>
      </section>

      <!-- Report Card -->
      <article
        v-if="score.student_name"
        ref="reportRef"
        class="report-card card card-shadow mx-auto max-w-6xl overflow-hidden"
      >
        <div class="h-1 bg-indigo-600"></div>

        <div class="p-5 md:p-8">
          <!-- Masthead -->
          <div class="flex flex-col gap-5 border-b border-gray-100 pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div class="flex items-start gap-4">
              <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <AcademicCapIcon class="h-6 w-6" />
              </div>
              <div>
                <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-500">
                  Official academic report
                </p>
                <h3 class="mt-1 font-serif text-xl font-bold text-gray-900 md:text-2xl">
                  Soab Secondary School
                </h3>
                <p class="mt-1 text-xs text-gray-500">Soab, Kratie</p>
                <p class="mt-2 text-[11px] text-gray-400">Generated {{ currentDate }}</p>
              </div>
            </div>

            <div class="sm:text-right">
              <p class="text-[11px] font-medium text-gray-500">Semester average</p>
              <p class="mt-1 text-3xl font-bold" :class="averageTone(score.average)">
                {{ score.average }}%
              </p>
              <span class="badge mt-1.5" :class="performanceBadgeClass(score.average)">
                {{ performanceText }}
              </span>
            </div>
          </div>

          <!-- Student Identity -->
          <div class="mt-6 flex flex-col gap-4 rounded-2xl border border-gray-100 bg-gray-50/60 p-4 sm:flex-row sm:items-center">
            <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-sm font-bold text-white">
              {{ studentInitials(score.student_name) }}
            </div>
            <div class="min-w-0">
              <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Student</p>
              <p class="truncate text-lg font-bold text-gray-900">{{ score.student_name }}</p>
              <p class="mt-0.5 text-xs text-gray-500">
                {{ score.class_name }} &middot; {{ score.gender || 'Not specified' }}
              </p>
            </div>
            <div class="sm:ml-auto sm:text-right">
              <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Period</p>
              <p class="mt-0.5 text-sm font-semibold text-gray-800">
                {{ monthName(score.month) }} {{ score.year }}
              </p>
              <p v-if="score.semester" class="text-xs text-gray-500">
                Semester {{ score.semester }}
              </p>
            </div>
          </div>

          <!-- Academic Results -->
          <div class="mt-7">
            <div class="mb-3 flex items-center justify-between">
              <h4 class="section-title">Academic results</h4>
              <span class="text-xs text-gray-400">Maximum {{ totalMaxScore(score.class_name) }} points</span>
            </div>

            <div class="overflow-hidden rounded-2xl border border-gray-100">
              <table class="data-table w-full">
                <thead>
                  <tr>
                    <th class="min-w-[160px]">Subject</th>
                    <th class="w-24 text-center">Max</th>
                    <th class="w-24 text-center">Score</th>
                    <th class="w-40 text-center">Percentage</th>
                    <th class="w-28 text-center">Status</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  <tr v-for="subject in subjects" :key="subject.name" class="hover:bg-gray-50/60">
                    <td class="font-semibold text-gray-800">{{ subject.name }}</td>
                    <td class="text-center text-gray-400">{{ subject.maxScore }}</td>
                    <td class="text-center font-bold" :class="scoreTone(subject.score, subject.maxScore)">
                      {{ subject.score }}
                    </td>
                    <td class="text-center">
                      <div class="inline-flex min-w-[96px] flex-col items-center gap-1">
                        <span class="text-sm font-semibold tabular-nums" :class="scoreTone(subject.score, subject.maxScore)">
                          {{ subjectPercent(subject) }}%
                        </span>
                        <div class="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                          <div
                            class="h-full rounded-full transition-all"
                            :class="getProgressBarClass(subject.score, subject.maxScore)"
                            :style="{ width: subjectPercent(subject) + '%' }"
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td class="text-center">
                      <span class="badge text-[11px]" :class="passClass(subject.score, subject.maxScore)">
                        <CheckCircleIcon v-if="passText(subject.score, subject.maxScore) === 'PASS'" class="mr-1 h-3.5 w-3.5" />
                        <XCircleIcon v-else class="mr-1 h-3.5 w-3.5" />
                        {{ passText(subject.score, subject.maxScore) }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Outcome Summary -->
          <div class="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-gray-100 bg-gray-100 md:grid-cols-4">
            <div v-for="item in outcomeCards" :key="item.label" class="bg-white px-4 py-4">
              <p class="text-[11px] font-medium text-gray-500">{{ item.label }}</p>
              <p class="mt-1 text-xl font-bold" :class="item.tone">{{ item.value }}</p>
            </div>
          </div>

          <!-- Performance Message -->
          <div class="mt-6 rounded-2xl border-l-4 border-indigo-500 bg-indigo-50/60 px-4 py-3">
            <p class="text-sm leading-relaxed text-gray-700">
              {{ getPerformanceMessage() }}
            </p>
          </div>
        </div>
      </article>

      <div v-else class="card card-shadow p-10 text-center text-sm text-gray-500">
        Select a student to view their report card.
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '../services/api'
import {
  ArrowDownTrayIcon,
  PrinterIcon,
  DocumentTextIcon,
  UserIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  AcademicCapIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  PlusIcon,
} from '@heroicons/vue/24/outline'
import {
  SCORE_SUBJECTS,
  subjectMaxScore,
  totalMaxScore,
} from '../utils/scoreRules'

// ======================
// STATE
// ======================
const reportRef = ref(null)
const selectedClass = ref('')
const selectedStudentId = ref(null)
const studentList = ref([])
const currentDate = ref('')
const loading = ref(false)
const connectionError = ref(false)
const score = ref({
  student_name: '',
  class_name: '',
  gender: '',
  month: '',
  year: '',
  semester: '',
  math: 0,
  khmer: 0,
  physics: 0,
  chemistry: 0,
  biology: 0,
  geography: 0,
  history: 0,
  english: 0,
  total: 0,
  average: 0,
  grade: '',
  rank: '',
})

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const monthName = (month) => MONTH_NAMES[Number(month) - 1] || ''

const truncateText = (text, length) => {
  if (!text) return '—'
  return text.length > length ? text.substring(0, length) + '...' : text
}

const studentInitials = (name) =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?'

// ======================
// COMPUTED PROPERTIES
// ======================
const subjects = computed(() =>
  SCORE_SUBJECTS.map((subject) => ({
    name: subject.label,
    score: Number(score.value[subject.key]) || 0,
    maxScore: subjectMaxScore(subject.key, score.value.class_name),
  })),
)

const subjectPercent = (subject) =>
  Math.round((Number(subject.score) / subject.maxScore) * 100)

const classGroups = computed(() => {
  const groups = new Map()

  studentList.value.forEach((student) => {
    const className = student.class_name || 'Unassigned'
    if (!groups.has(className)) groups.set(className, [])
    groups.get(className).push(student)
  })

  return [...groups.entries()]
    .map(([name, students]) => ({
      name,
      students: [...students].sort(
        (a, b) =>
          String(a.student_name || '').localeCompare(String(b.student_name || ''), undefined, { numeric: true }) ||
          Number(a.month) - Number(b.month) ||
          Number(b.year) - Number(a.year),
      ),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
})

const visibleGroups = computed(() =>
  selectedClass.value
    ? classGroups.value.filter((group) => group.name === selectedClass.value)
    : classGroups.value,
)

const visibleStudents = computed(() =>
  visibleGroups.value.flatMap((group) => group.students),
)

const currentStudentIndex = computed(() =>
  visibleStudents.value.findIndex((student) => student.id === selectedStudentId.value),
)

const classStats = computed(() => {
  if (studentList.value.length === 0) {
    return { totalStudents: 0, classAverage: 0, highestScore: 0, passingRate: 0 }
  }

  // Compare the selected student only with classmates from the same month
  const current =
    studentList.value.find((s) => s.id === selectedStudentId.value) || score.value

  const classScores = studentList.value.filter(
    (s) =>
      s.class_name === current.class_name &&
      Number(s.month) === Number(current.month) &&
      Number(s.year) === Number(current.year),
  )

  const averages = classScores.map(s => s.average || 0)
  const classAverage = averages.length > 0 ? (averages.reduce((a, b) => a + b, 0) / averages.length).toFixed(1) : 0
  const highestScore = averages.length > 0 ? Math.max(...averages) : 0
  const passingCount = classScores.filter(s => (s.average || 0) >= 60).length
  const passingRate = classScores.length > 0 ? ((passingCount / classScores.length) * 100).toFixed(1) : 0

  return {
    totalStudents: classScores.length,
    classAverage,
    highestScore,
    passingRate,
  }
})

const classStatCards = computed(() => [
  { label: 'Students in class', value: classStats.value.totalStudents, tone: 'text-gray-900' },
  { label: 'Class average', value: `${classStats.value.classAverage}%`, tone: 'text-indigo-600' },
  { label: 'Highest score', value: `${classStats.value.highestScore}%`, tone: 'text-amber-600' },
  { label: 'Passing rate', value: `${classStats.value.passingRate}%`, tone: 'text-emerald-600' },
])

const hasPreviousStudent = computed(() => currentStudentIndex.value > 0)

const hasNextStudent = computed(() =>
  currentStudentIndex.value >= 0 && currentStudentIndex.value < visibleStudents.value.length - 1,
)

const performanceText = computed(() => {
  const avg = score.value.average || 0
  if (avg >= 90) return 'Excellent'
  if (avg >= 80) return 'Very Good'
  if (avg >= 70) return 'Good'
  if (avg >= 60) return 'Average'
  return 'Needs Improvement'
})

const outcomeCards = computed(() => [
  { label: 'Final grade', value: score.value.grade || '—', tone: gradeTone(score.value.grade) },
  {
    label: 'Class rank',
    value: score.value.rank ? `#${score.value.rank}` : '—',
    tone: 'text-indigo-600',
  },
  { label: 'Average score', value: `${score.value.average}%`, tone: averageTone(score.value.average) },
  {
    label: 'Total points',
    value: `${score.value.total ?? 0} / ${totalMaxScore(score.value.class_name)}`,
    tone: 'text-gray-900',
  },
])

// ======================
// METHODS
// ======================
const passText = (value, max) => {
  const percent = (value / max) * 100
  return percent >= 50 ? 'PASS' : 'FAIL'
}

const passClass = (value, max) => {
  const percent = (value / max) * 100
  return percent >= 50 ? 'badge-green' : 'badge-red'
}

const getProgressBarClass = (value, max) => {
  const percent = (value / max) * 100
  if (percent >= 80) return 'bg-emerald-500'
  if (percent >= 60) return 'bg-indigo-500'
  if (percent >= 50) return 'bg-amber-500'
  return 'bg-rose-500'
}

const averageTone = (average) => {
  if (average === null || average === undefined || average === '') return 'text-gray-400'
  if (average >= 80) return 'text-emerald-600'
  if (average >= 60) return 'text-indigo-600'
  if (average >= 40) return 'text-amber-600'
  return 'text-rose-600'
}

const scoreTone = (scoreValue, max) => {
  const percentage = (Number(scoreValue) / max) * 100
  if (percentage >= 80) return 'text-emerald-600'
  if (percentage >= 60) return 'text-indigo-600'
  if (percentage >= 40) return 'text-amber-600'
  return 'text-rose-600'
}

const gradeTone = (grade) => ({
  A: 'text-emerald-600',
  B: 'text-blue-600',
  C: 'text-amber-600',
  D: 'text-orange-600',
  F: 'text-rose-600',
}[grade] || 'text-gray-500')

const performanceBadgeClass = (average) => {
  if (average >= 80) return 'badge-green'
  if (average >= 60) return 'badge-blue'
  return 'badge-amber'
}

const getPerformanceMessage = () => {
  const avg = score.value.average || 0
  if (avg >= 90) {
    return 'Outstanding performance! You have excelled in all subjects. Keep up the great work!'
  } else if (avg >= 80) {
    return 'Very good performance! You are doing well. A little more effort will make you excellent!'
  } else if (avg >= 70) {
    return 'Good performance! You are on the right track. Keep working hard to improve further.'
  } else if (avg >= 60) {
    return 'Satisfactory performance. You have passed, but there is room for improvement.'
  } else {
    return 'Needs improvement. Please work harder next semester and seek help from teachers.'
  }
}

const retryConnection = () => {
  fetchAllStudents()
}

const selectClass = async (className) => {
  if (selectedClass.value === className) return

  selectedClass.value = className
  const firstStudent = visibleStudents.value[0]
  if (firstStudent && firstStudent.id !== selectedStudentId.value) {
    selectedStudentId.value = firstStudent.id
    await fetchReport()
  }
}

// ======================
// FETCH DATA
// ======================
const fetchAllStudents = async () => {
  loading.value = true
  connectionError.value = false

  try {
    const response = await api.get('/scores')
    studentList.value = response.data || []

    if (classGroups.value.length > 0) {
      if (!selectedClass.value || !classGroups.value.some((group) => group.name === selectedClass.value)) {
        selectedClass.value = classGroups.value[0].name
      }

      const firstStudent = visibleStudents.value[0]
      if (firstStudent && !visibleStudents.value.some((student) => student.id === selectedStudentId.value)) {
        selectedStudentId.value = firstStudent.id
      }

      if (selectedStudentId.value) {
        await fetchReport()
      }
    }
  } catch (error) {
    console.error('Failed to fetch students:', error)
    connectionError.value = true
    studentList.value = []
    selectedClass.value = ''
    selectedStudentId.value = null
  } finally {
    loading.value = false
  }
}

const fetchReport = async () => {
  if (!selectedStudentId.value) return

  loading.value = true
  try {
    const response = await api.get(`/scores/${selectedStudentId.value}`)
    score.value = response.data || {
      student_name: '',
      class_name: '',
      gender: '',
      month: '',
      year: '',
      semester: '',
      math: 0,
      khmer: 0,
      physics: 0,
      chemistry: 0,
      biology: 0,
      geography: 0,
      history: 0,
      english: 0,
      total: 0,
      average: 0,
      grade: '',
      rank: '',
    }
  } catch (error) {
    console.error('Report Fetch Error:', error)
    if (error.code === 'ERR_NETWORK') {
      connectionError.value = true
    }
  } finally {
    loading.value = false
  }
}

const previousStudent = async () => {
  if (currentStudentIndex.value > 0) {
    selectedStudentId.value = visibleStudents.value[currentStudentIndex.value - 1].id
    await fetchReport()
  }
}

const nextStudent = async () => {
  if (hasNextStudent.value) {
    selectedStudentId.value = visibleStudents.value[currentStudentIndex.value + 1].id
    await fetchReport()
  }
}

const exportPDF = () => {
  document.body.classList.add('printing')
  window.print()
  setTimeout(() => {
    document.body.classList.remove('printing')
  }, 100)
}

const printReport = () => {
  document.body.classList.add('printing')
  window.print()
  setTimeout(() => {
    document.body.classList.remove('printing')
  }, 100)
}

// Set current date
const setCurrentDate = () => {
  const now = new Date()
  currentDate.value = now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

onMounted(() => {
  setCurrentDate()
  fetchAllStudents()
})
</script>

<style scoped>
.section-label {
  @apply mb-2 block text-[11px] font-bold uppercase tracking-wider text-gray-400;
}

.section-title {
  @apply text-sm font-bold text-gray-800;
}

.chip {
  @apply inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition;
}

@media print {
  .print-hide {
    display: none !important;
  }

  .report-card {
    box-shadow: none !important;
    border: 1px solid #e5e7eb !important;
    margin: 0 !important;
  }

  * {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
}
</style>

<!-- Global print styles -->
<style>
@media print {
  aside, .sidebar, nav:not(.print-friendly), header:not(.print-friendly) {
    display: none !important;
  }

  main, .main-content {
    margin-left: 0 !important;
    padding: 0 !important;
    width: 100% !important;
  }

  body.printing {
    overflow: auto !important;
  }
}
</style>

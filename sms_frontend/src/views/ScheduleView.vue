<template>
  <div class="space-y-4 md:space-y-5">
    <!-- Header -->
    <header class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex items-start gap-3">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <ClockIcon class="h-5 w-5" />
        </div>
        <div>
          <h2 class="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">Class Schedule</h2>
          <p class="mt-0.5 text-xs text-gray-500 md:text-sm">
            Weekly timetable &middot; Monday&ndash;Saturday, 7:00 AM&ndash;5:00 PM
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button class="btn-outline" @click="refreshAll">
          <ArrowPathIcon class="h-4 w-4" />
          Refresh
        </button>
        <button
          class="btn-outline"
          :disabled="!sortedEntries.length"
          title="Download the current timetable as PDF"
          @click="exportPdf"
        >
          <ArrowDownTrayIcon class="h-4 w-4" />
          <span class="hidden sm:inline">Export PDF</span>
          <span class="sm:hidden">PDF</span>
        </button>
        <button v-if="canEdit" class="btn-primary shadow-btn" @click="openAddModal()">
          <PlusIcon class="h-4 w-4" />
          <span class="hidden sm:inline">Add class slot</span>
          <span class="sm:hidden">Add slot</span>
        </button>
      </div>
    </header>

    <!-- Current / upcoming class -->
    <section v-if="nowBanner" class="card card-shadow overflow-hidden">
      <div class="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:p-5">
        <div class="flex min-w-0 items-start gap-3">
          <div
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            :class="nowBanner.isCurrent ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'"
          >
            <AcademicCapIcon class="h-5 w-5" />
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="badge text-[11px]" :class="nowBanner.isCurrent ? 'badge-green' : 'badge-indigo'">
                {{ nowBanner.isCurrent ? 'Happening now' : 'Upcoming class' }}
              </span>
              <span class="text-[11px] text-gray-400">{{ nowBanner.dayLabel }} &middot; {{ nowBanner.periodLabel }}</span>
            </div>
            <p class="mt-1.5 truncate text-base font-bold text-gray-900">
              {{ nowBanner.className }} <span class="text-gray-300">&mdash;</span> {{ nowBanner.subjectName }}
            </p>
            <p class="mt-0.5 text-xs text-gray-500">
              {{ nowBanner.teacherName || 'No teacher assigned' }}
              <span v-if="nowInfo"> &middot; School time {{ nowInfo.time }}</span>
            </p>
          </div>
        </div>

        <button
          class="btn-outline shrink-0 justify-center"
          @click="jumpToAttendance(nowBanner.entry)"
        >
          <ArrowRightIcon class="h-4 w-4" />
          Mark attendance
        </button>
      </div>
    </section>

    <!-- Summary -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="card card-shadow p-4">
        <p class="text-xs font-medium text-gray-500">Total slots</p>
        <p class="mt-2 text-2xl font-bold text-gray-900">{{ stats.total }}</p>
      </div>
      <div class="card card-shadow p-4">
        <p class="text-xs font-medium text-gray-500">Morning (7&ndash;11)</p>
        <p class="mt-2 text-2xl font-bold text-amber-600">{{ stats.morning }}</p>
      </div>
      <div class="card card-shadow p-4">
        <p class="text-xs font-medium text-gray-500">Afternoon (2&ndash;5)</p>
        <p class="mt-2 text-2xl font-bold text-indigo-600">{{ stats.afternoon }}</p>
      </div>
      <div class="card card-shadow p-4">
        <p class="text-xs font-medium text-gray-500">Classes covered</p>
        <p class="mt-2 text-2xl font-bold text-emerald-600">{{ stats.classes }}</p>
      </div>
    </section>

    <!-- Filters -->
    <section class="card card-shadow space-y-4 p-4 md:p-5">
      <div class="grid gap-3 md:grid-cols-[1fr_160px_180px] md:items-end">
        <div>
          <label class="section-label">Search</label>
          <div class="relative">
            <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              v-model="search"
              type="text"
              class="filter-input w-full pl-9"
              placeholder="Search class, subject, or teacher..."
            />
          </div>
        </div>
        <div>
          <label class="section-label">Grade</label>
          <select v-model="selectedGrade" class="filter-select w-full" @change="onGradeChange">
            <option value="">All grades</option>
            <option v-for="grade in availableGrades" :key="grade" :value="grade">
              Grade {{ grade }}
            </option>
          </select>
        </div>
        <div>
          <label class="section-label">Class</label>
          <select v-model="selectedClass" class="filter-select w-full">
            <option value="">All classes</option>
            <option v-for="cls in filteredClasses" :key="cls.id" :value="cls.id">{{ cls.name }}</option>
          </select>
        </div>
      </div>

      <div>
        <div class="mb-2 flex items-center justify-between">
          <label class="section-label !mb-0">School day</label>
          <button
            v-if="selectedDay || selectedClass || selectedGrade || search"
            class="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            @click="clearFilters"
          >
            Clear filters
          </button>
        </div>
        <div class="flex gap-2 overflow-x-auto pb-1">
          <button
            class="chip"
            :class="selectedDay === 0
              ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
              : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200'"
            @click="selectedDay = 0"
          >
            All week
          </button>
          <button
            v-for="day in SCHOOL_DAYS"
            :key="day.id"
            class="chip"
            :class="selectedDay === day.id
              ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
              : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200'"
            @click="selectedDay = selectedDay === day.id ? 0 : day.id"
          >
            {{ day.label }}
          </button>
        </div>
      </div>
    </section>

    <!-- Weekly grid -->
    <section class="card card-shadow overflow-hidden">
      <div class="flex items-center justify-between border-b border-gray-100 px-4 py-3 md:px-5">
        <div>
          <p class="section-title">Weekly timetable</p>
          <p class="mt-0.5 text-[11px] text-gray-400">Click a slot to view or edit it</p>
        </div>
        <div class="flex items-center gap-2">
          <span v-if="selectedGrade" class="badge badge-indigo">Grade {{ selectedGrade }}</span>
          <span class="badge badge-indigo">{{ filteredEntries.length }} slots</span>
        </div>
      </div>

      <div class="overflow-x-auto p-3 md:p-4">
        <div class="min-w-[1050px] overflow-hidden rounded-xl border border-gray-100">
          <div class="grid grid-cols-[130px_repeat(6,minmax(0,1fr))] bg-gray-50/80">
            <div class="border-b border-r border-gray-100 px-3 py-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Period
            </div>
            <div
              v-for="day in SCHOOL_DAYS"
              :key="day.id"
              class="border-b border-r border-gray-100 px-2 py-3 text-center text-xs font-bold text-gray-600 last:border-r-0"
            >
              {{ day.short }}
            </div>
          </div>

          <div class="grid grid-cols-[130px_repeat(6,minmax(0,1fr))]">
            <template v-for="period in SCHOOL_PERIODS" :key="period.id">
              <div class="min-h-[88px] border-b border-r border-gray-100 bg-gray-50/40 px-3 py-2">
                <p class="text-xs font-semibold text-gray-700">{{ period.label }}</p>
                <p class="mt-1 text-[10px] uppercase tracking-wider" :class="period.session === 'morning' ? 'text-amber-500' : 'text-indigo-400'">
                  {{ period.session }}
                </p>
              </div>
              <div
                v-for="day in SCHOOL_DAYS"
                :key="`${day.id}-${period.id}`"
                class="min-h-[88px] border-b border-r border-gray-100 p-1.5 last:border-r-0"
              >
                <button
                  v-for="entry in entriesAt(day.id, period.id)"
                  :key="entry.id"
                  type="button"
                  class="mb-1 w-full rounded-lg border px-2 py-2 text-left transition hover:border-indigo-200 hover:bg-indigo-50"
                  :class="entry.className ? 'border-gray-100 bg-white' : 'border-gray-200 bg-gray-50'"
                  @click="canEdit ? editEntry(entry) : jumpToAttendance(entry)"
                >
                  <span class="block truncate text-[11px] font-bold text-gray-800">{{ entry.subjectName || 'Subject' }}</span>
                  <span class="mt-0.5 block truncate text-[10px] text-indigo-600">{{ entry.className || 'Class' }}</span>
                  <span v-if="entry.teacherName" class="mt-0.5 block truncate text-[10px] text-gray-400">
                    {{ entry.teacherName }}
                  </span>
                </button>
              </div>
            </template>
          </div>
        </div>
      </div>
    </section>

    <!-- Entry list -->
    <section class="card card-shadow overflow-hidden">
      <div class="border-b border-gray-100 px-4 py-3 md:px-5">
        <p class="section-title">All scheduled entries</p>
        <p class="mt-0.5 text-[11px] text-gray-400">Manage or jump straight to attendance marking</p>
      </div>

      <div v-if="filteredEntries.length === 0 && !loading" class="px-4 py-12 text-center">
        <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
          <ClockIcon class="h-6 w-6" />
        </div>
        <p class="font-semibold text-gray-800">No timetable entries</p>
        <p class="mt-1 text-xs text-gray-500">Add a class slot or adjust the filters above.</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="data-table min-w-[820px]">
          <thead>
            <tr class="bg-gray-50/80">
              <th>Day &amp; period</th>
              <th>Class</th>
              <th>Subject</th>
              <th>Teacher</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="entry in sortedEntries" :key="entry.id">
              <td>
                <p class="font-semibold text-gray-800">{{ entry.dayLabel }}</p>
                <p class="text-xs text-gray-400">{{ entry.periodLabel }}</p>
              </td>
              <td>
                <span class="badge badge-indigo">{{ entry.className || '—' }}</span>
                <p v-if="entry.classGrade" class="mt-1 text-xs text-gray-400">Grade {{ entry.classGrade }}</p>
              </td>
              <td>
                <p class="font-semibold text-gray-800">{{ entry.subjectName || '—' }}</p>
                <p v-if="entry.subjectCode" class="text-xs text-gray-400">{{ entry.subjectCode }}</p>
              </td>
              <td class="text-sm text-gray-600">{{ entry.teacherName || '—' }}</td>
              <td>
                <div class="flex items-center justify-end gap-1">
                  <button
                    class="btn-outline btn-sm"
                    @click="jumpToAttendance(entry)"
                  >
                    <ArrowRightIcon class="h-3.5 w-3.5" />
                    Mark
                  </button>
                  <button v-if="canEdit" class="icon-btn text-gray-400 hover:bg-indigo-50 hover:text-indigo-600" title="Edit slot" @click="editEntry(entry)">
                    <PencilSquareIcon class="h-4 w-4" />
                  </button>
                  <button v-if="canEdit" class="icon-btn text-gray-400 hover:bg-rose-50 hover:text-rose-600" title="Delete slot" @click="deleteEntry(entry)">
                    <TrashIcon class="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Add / Edit modal -->
    <div v-if="showModal" class="modal-backdrop" @click.self="closeModal">
      <div class="modal-panel">
        <div class="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gray-100 bg-white/95 px-5 py-4 backdrop-blur">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-widest text-indigo-500">Weekly timetable</p>
            <h3 class="mt-0.5 text-lg font-bold text-gray-900">{{ editingId ? 'Edit class slot' : 'Add class slot' }}</h3>
            <p class="mt-0.5 text-xs text-gray-500">One subject per class, day and one-hour period</p>
          </div>
          <button class="icon-btn text-gray-400 hover:bg-gray-100 hover:text-gray-700" @click="closeModal">
            <span class="text-lg leading-none">&times;</span>
          </button>
        </div>

        <div class="px-5 py-5">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label">Class <span class="text-rose-500">*</span></label>
              <select v-model="form.classId" class="form-input" @change="clearFieldError('classId')">
                <option value="">Select class</option>
                <option v-for="cls in classes" :key="cls.id" :value="cls.id">{{ cls.name }}</option>
              </select>
              <p v-if="errors.classId" class="mt-1 text-xs text-rose-600">{{ errors.classId }}</p>
            </div>
            <div>
              <label class="field-label">Subject <span class="text-rose-500">*</span></label>
              <select v-model="form.subjectId" class="form-input" @change="clearFieldError('subjectId')">
                <option value="">Select subject</option>
                <option v-for="subject in formSubjects" :key="subject.id" :value="subject.id">
                  {{ subject.name }} ({{ subject.grade_level }})
                </option>
              </select>
              <p v-if="errors.subjectId" class="mt-1 text-xs text-rose-600">{{ errors.subjectId }}</p>
            </div>
            <div>
              <label class="field-label">School day <span class="text-rose-500">*</span></label>
              <select v-model.number="form.weekday" class="form-input">
                <option v-for="day in SCHOOL_DAYS" :key="day.id" :value="day.id">{{ day.label }}</option>
              </select>
            </div>
            <div>
              <label class="field-label">Period <span class="text-rose-500">*</span></label>
              <select v-model.number="form.periodId" class="form-input">
                <option v-for="period in SCHOOL_PERIODS" :key="period.id" :value="period.id">
                  {{ period.label }} ({{ period.session }})
                </option>
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="field-label">Teacher (optional)</label>
              <select v-model="form.teacherId" class="form-input">
                <option value="">No teacher assigned</option>
                <option v-for="teacher in teachers" :key="teacher.id" :value="teacher.id">
                  {{ teacher.first_name }} {{ teacher.last_name }}
                </option>
              </select>
            </div>
          </div>

          <div class="mt-5 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-indigo-500">Slot preview</p>
            <p class="mt-1.5 text-sm font-semibold text-gray-800">
              {{ selectedClassName || 'Select a class' }} &middot;
              {{ selectedSubjectName || 'Select a subject' }}
            </p>
            <p class="mt-0.5 text-xs text-gray-500">
              {{ dayById(form.weekday)?.label }} &middot; {{ periodById(form.periodId)?.label }}
            </p>
          </div>
        </div>

        <div class="sticky bottom-0 flex items-center justify-end gap-2 border-t border-gray-100 bg-white/95 px-5 py-4 backdrop-blur">
          <button class="btn-outline" :disabled="saving" @click="closeModal">Cancel</button>
          <button class="btn-primary shadow-btn" :disabled="saving" @click="saveEntry">
            {{ saving ? 'Saving...' : (editingId ? 'Update slot' : 'Save slot') }}
          </button>
        </div>
      </div>
    </div>

    <ActionDialog
      v-bind="actionDialog"
      @confirm="confirmAction"
      @cancel="closeActionDialog"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  AcademicCapIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
} from '@heroicons/vue/24/outline'

import {
  SCHOOL_DAYS,
  SCHOOL_PERIODS,
  dayById,
  periodById,
} from '../utils/scheduleRules'
import { canManageAcademic } from '../utils/permissions'
import { useActionDialog } from '../composables/useActionDialog'

import {
  getSchedule,
  getScheduleNow,
  createScheduleEntry,
  updateScheduleEntry,
  removeScheduleEntry,
} from '../services/scheduleService'
import { getClasses } from '../services/classService'
import { getSubjects } from '../services/subjectService'
import { getTeachers } from '../services/teacherService'
import { getPublicInfo } from '../services/settingsService'

import ActionDialog from '../components/ActionDialog.vue'

const router = useRouter()
const canEdit = canManageAcademic()

const {
  actionDialog,
  askAction,
  notifySuccess,
  notifyError,
  confirmAction,
  closeActionDialog,
} = useActionDialog()

const entries = ref([])
const classes = ref([])
const subjects = ref([])
const teachers = ref([])
const nowInfo = ref(null)

const selectedClass = ref('')
const selectedGrade = ref('')
const selectedDay = ref(0)
const search = ref('')
const loading = ref(false)
const saving = ref(false)
const schoolName = ref('EduCore')

const showModal = ref(false)
const editingId = ref(null)
const errors = ref({})
const form = ref({
  classId: '',
  subjectId: '',
  teacherId: '',
  weekday: 1,
  periodId: 1,
})

const asArray = (response) => {
  const data = response?.data
  if (Array.isArray(data)) return data
  return Array.isArray(data?.data) ? data.data : []
}

const fetchAll = async () => {
  loading.value = true

  // Load each list independently: a failed timetable request must not leave
  // the class/subject dropdowns empty.
  const results = await Promise.allSettled([
    getSchedule(),
    getClasses(),
    getSubjects(),
    getTeachers(),
  ])

  const labels = ['schedule', 'classes', 'subjects', 'teachers']
  const targets = [entries, classes, subjects, teachers]
  const failed = []

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      targets[index].value = asArray(result.value)
    } else {
      failed.push(labels[index])
      console.error(`Failed to load ${labels[index]}`, result.reason)
    }
  })

  if (failed.includes('schedule')) {
    notifyError('Unable to load the class schedule.', 'Load failed')
  }

  loading.value = false
}

const fetchNow = async () => {
  try {
    const response = await getScheduleNow()
    nowInfo.value = response.data
  } catch (error) {
    console.warn('Schedule now is unavailable', error)
    nowInfo.value = null
  }
}

const fetchSchoolInfo = async () => {
  try {
    const response = await getPublicInfo()
    schoolName.value = response.data?.school_name || 'EduCore'
  } catch (error) {
    console.warn('School info is unavailable', error)
  }
}

const refreshAll = async () => {
  await Promise.all([fetchAll(), fetchNow(), fetchSchoolInfo()])
}

onMounted(() => {
  fetchAll()
  fetchNow()
  fetchSchoolInfo()
})

// ======================
// FILTERING / DISPLAY
// ======================

// Classes use "7" / "Grade 7", entries carry classGrade from the API.
const gradeToken = (value) => String(value ?? '').match(/\d+/)?.[0] || ''

const availableGrades = computed(() => {
  const grades = new Set()
  classes.value.forEach((cls) => {
    const grade = gradeToken(cls.grade_level ?? cls.grade)
    if (grade) grades.add(grade)
  })
  entries.value.forEach((entry) => {
    const grade = gradeToken(entry.classGrade)
    if (grade) grades.add(grade)
  })
  return [...grades].sort((a, b) => Number(a) - Number(b))
})

const filteredClasses = computed(() =>
  selectedGrade.value
    ? classes.value.filter(
        (cls) => gradeToken(cls.grade_level ?? cls.grade) === String(selectedGrade.value),
      )
    : classes.value,
)

const onGradeChange = () => {
  // Avoid a class selection that is no longer valid for the chosen grade.
  selectedClass.value = ''
}

const filteredEntries = computed(() =>
  entries.value.filter((entry) => {
    if (selectedGrade.value && gradeToken(entry.classGrade) !== String(selectedGrade.value)) {
      return false
    }
    if (selectedClass.value && Number(entry.classId) !== Number(selectedClass.value)) {
      return false
    }
    if (selectedDay.value && Number(entry.weekday) !== Number(selectedDay.value)) {
      return false
    }

    const term = search.value.trim().toLowerCase()
    if (!term) return true

    return [entry.className, entry.subjectName, entry.teacherName]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term))
  }),
)

const sortedEntries = computed(() =>
  [...filteredEntries.value].sort(
    (a, b) => a.weekday - b.weekday || a.periodId - b.periodId,
  ),
)

const slotMap = computed(() => {
  const map = new Map()
  filteredEntries.value.forEach((entry) => {
    const key = `${entry.weekday}-${entry.periodId}`
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(entry)
  })
  return map
})

const entriesAt = (weekday, periodId) =>
  slotMap.value.get(`${weekday}-${periodId}`) || []

// Keep the summary in sync with what the timetable and list are showing.
const stats = computed(() => ({
  total: filteredEntries.value.length,
  morning: filteredEntries.value.filter((entry) => Number(entry.periodId) <= 4).length,
  afternoon: filteredEntries.value.filter((entry) => Number(entry.periodId) >= 5).length,
  classes: new Set(filteredEntries.value.map((entry) => entry.classId)).size,
}))

const nowBanner = computed(() => {
  if (!nowInfo.value) return null

  const slot = nowInfo.value.current?.entries?.length
    ? nowInfo.value.current
    : nowInfo.value.next?.entries?.length
      ? nowInfo.value.next
      : null
  if (!slot) return null

  const entry = slot.entries[0]
  return {
    entry,
    isCurrent: Boolean(nowInfo.value.current?.entries?.length),
    dayLabel: slot.dayLabel || dayById(slot.weekday)?.label || '',
    periodLabel: slot.periodLabel || periodById(slot.periodId)?.label || '',
    className: entry.className || 'Unassigned class',
    subjectName: entry.subjectName || 'Subject',
    teacherName: entry.teacherName,
  }
})

const clearFilters = () => {
  selectedClass.value = ''
  selectedGrade.value = ''
  selectedDay.value = 0
  search.value = ''
}

// ======================
// CRUD
// ======================

const formSubjects = computed(() => {
  if (!form.value.classId) return subjects.value

  const classroom = classes.value.find(
    (cls) => Number(cls.id) === Number(form.value.classId),
  )
  if (!classroom) return subjects.value

  const grade = String(classroom.grade_level ?? classroom.name ?? '').match(/\d+/)?.[0]
  const token = (value) =>
    String(value ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')

  return subjects.value.filter((subject) => {
    const subjectGrade = token(subject.grade_level)
    return subjectGrade.startsWith(String(grade ?? ''))
  })
})

const selectedClassName = computed(
  () => classes.value.find((cls) => Number(cls.id) === Number(form.value.classId))?.name || '',
)
const selectedSubjectName = computed(
  () => subjects.value.find((subject) => Number(subject.id) === Number(form.value.subjectId))?.name || '',
)

const clearFieldError = (field) => {
  errors.value = { ...errors.value, [field]: '' }
}

const resetForm = () => {
  form.value = {
    classId: '',
    subjectId: '',
    teacherId: '',
    weekday: selectedDay.value || 1,
    periodId: 1,
  }
  errors.value = {}
}

const openAddModal = () => {
  resetForm()
  editingId.value = null
  showModal.value = true
}

const editEntry = (entry) => {
  editingId.value = entry.id
  form.value = {
    classId: entry.classId,
    subjectId: entry.subjectId,
    teacherId: entry.teacherId ?? '',
    weekday: Number(entry.weekday),
    periodId: Number(entry.periodId),
  }
  errors.value = {}
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingId.value = null
}

const validateForm = () => {
  const next = {}
  if (!form.value.classId) next.classId = 'Select a class'
  if (!form.value.subjectId) next.subjectId = 'Select a subject'

  const duplicate = entries.value.find(
    (entry) =>
      Number(entry.classId) === Number(form.value.classId) &&
      Number(entry.weekday) === Number(form.value.weekday) &&
      Number(entry.periodId) === Number(form.value.periodId) &&
      entry.id !== editingId.value,
  )
  if (duplicate) {
    next.periodId = 'This class already has a subject in that slot'
  }

  errors.value = next
  return Object.keys(next).length === 0
}

const payload = () => ({
  classId: Number(form.value.classId),
  subjectId: Number(form.value.subjectId),
  teacherId: form.value.teacherId === '' ? null : Number(form.value.teacherId),
  weekday: Number(form.value.weekday),
  periodId: Number(form.value.periodId),
})

const performSave = async () => {
  if (saving.value) return
  const data = payload()
  const wasEditing = Boolean(editingId.value)
  saving.value = true

  try {
    if (wasEditing) {
      await updateScheduleEntry(editingId.value, data)
    } else {
      await createScheduleEntry(data)
    }

    closeModal()
    await fetchAll()
    await fetchNow()
    notifySuccess(
      wasEditing ? 'Timetable slot updated.' : 'Timetable slot added.',
      'Schedule saved',
    )
  } catch (error) {
    console.error('Failed to save schedule entry', error)
    notifyError(
      error?.response?.data?.message || 'Unable to save this timetable slot.',
      'Save failed',
    )
  } finally {
    saving.value = false
  }
}

const saveEntry = () => {
  if (!validateForm()) return

  if (editingId.value) {
    askAction({
      title: 'Confirm update',
      message: 'Update this timetable slot?',
      confirmText: 'Update',
      onConfirm: performSave,
    })
  } else {
    performSave()
  }
}

const deleteEntry = (entry) => {
  askAction({
    title: 'Delete timetable slot',
    message: `Remove ${entry.className || 'this class'} from ${entry.dayLabel} ${entry.periodLabel}?`,
    confirmText: 'Delete',
    variant: 'danger',
    onConfirm: async () => {
      try {
        await removeScheduleEntry(entry.id)
        await fetchAll()
        await fetchNow()
        notifySuccess('Timetable slot removed.', 'Schedule updated')
      } catch (error) {
        console.error('Failed to delete schedule entry', error)
        notifyError('Unable to delete this timetable slot.', 'Delete failed')
      }
    },
  })
}

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char])

/** Print the currently filtered timetable through the browser's Save as PDF. */
const exportPdf = () => {
  const rows = sortedEntries.value
  if (!rows.length) {
    notifyError('There are no timetable slots to export.', 'Nothing to export')
    return
  }

  const win = window.open('', '_blank', 'width=1100,height=800')
  if (!win) {
    notifyError('Allow pop-ups to export the schedule as PDF.', 'Export blocked')
    return
  }

  const filterClassLabel = selectedClass.value
    ? classes.value.find(
        (cls) => Number(cls.id) === Number(selectedClass.value),
      )?.name || ''
    : ''
  const scope = [
    selectedGrade.value ? `Grade ${selectedGrade.value}` : 'All grades',
    filterClassLabel || 'All classes',
    selectedDay.value ? dayById(selectedDay.value)?.label || '' : 'Whole week',
  ]
    .filter(Boolean)
    .join('  ·  ')

  const pdfDays = selectedDay.value
    ? SCHOOL_DAYS.filter((day) => day.id === Number(selectedDay.value))
    : SCHOOL_DAYS

  const gridCell = (weekday, periodId) => {
    const items = rows.filter(
      (entry) =>
        Number(entry.weekday) === weekday && Number(entry.periodId) === periodId,
    )
    if (!items.length) return '<td class="empty">—</td>'
    return `<td>${items
      .map(
        (entry) => `<div class="slot">
          <div class="subject">${escapeHtml(entry.subjectName || 'Subject')}</div>
          <div class="small">${escapeHtml(entry.className || '')}</div>
          ${entry.teacherName ? `<div class="small">${escapeHtml(entry.teacherName)}</div>` : ''}
        </div>`,
      )
      .join('')}</td>`
  }

  const gridRows = SCHOOL_PERIODS.map(
    (period) => `<tr>
      <th class="period">${escapeHtml(period.label)}<span class="session">${escapeHtml(period.session)}</span></th>
      ${pdfDays.map((day) => gridCell(day.id, period.id)).join('')}
    </tr>`,
  ).join('')

  const generated = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Class Schedule</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; color: #111827; margin: 0; }
    .head { border-bottom: 3px solid #4f46e5; padding-bottom: 10px; margin-bottom: 16px; }
    h1 { font-size: 20px; margin: 0; }
    .school { font-size: 12px; color: #6b7280; margin-bottom: 2px; }
    .scope { font-size: 11px; color: #4f46e5; margin-top: 6px; font-weight: bold; }
    h2 { font-size: 13px; margin: 0 0 8px; text-transform: uppercase; letter-spacing: .06em; color: #374151; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
    th, td { border: 1px solid #d1d5db; padding: 6px; vertical-align: top; font-size: 10px; }
    thead th { background: #f3f4f6; font-size: 10px; }
    th.period { background: #f9fafb; text-align: left; white-space: nowrap; width: 90px; }
    th.period .session { display: block; font-size: 8px; color: #9ca3af; text-transform: uppercase; }
    .slot { margin-bottom: 5px; }
    .slot:last-child { margin-bottom: 0; }
    .subject { font-weight: bold; font-size: 10px; }
    .small { font-size: 9px; color: #6b7280; }
    .empty { text-align: center; color: #9ca3af; }
    .footer { margin-top: 10px; font-size: 9px; color: #9ca3af; }
    @media screen { body { max-width: 1100px; margin: 0 auto; padding: 24px; } }
  </style>
</head>
<body>
  <div class="head">
    <div class="school">${escapeHtml(schoolName.value)}</div>
    <h1>Class Schedule</h1>
    <div class="scope">${escapeHtml(scope)}</div>
  </div>

  <h2>Weekly timetable</h2>
  <table>
    <thead><tr>
      <th>Period</th>
      ${pdfDays.map((day) => `<th>${escapeHtml(day.label)}</th>`).join('')}
    </tr></thead>
    <tbody>${gridRows}</tbody>
  </table>

  <div class="footer">Generated ${escapeHtml(generated)} · ${escapeHtml(schoolName.value)}</div>
</body>
</html>`

  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 300)
}

const jumpToAttendance = (entry) => {
  if (!entry) return
  router.push({
    path: '/attendance',
    query: {
      classId: String(entry.classId),
      subjectId: String(entry.subjectId),
      ...(nowInfo.value?.date ? { date: nowInfo.value.date } : {}),
      ...(entry.id ? { scheduleId: String(entry.id) } : {}),
    },
  })
}
</script>

<style scoped>
.section-label {
  @apply mb-2 block text-[11px] font-bold uppercase tracking-wider text-gray-400;
}

.section-title {
  @apply text-sm font-bold text-gray-800;
}

.field-label {
  @apply mb-1.5 block text-xs font-semibold text-gray-600;
}

.chip {
  @apply inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition;
}

.icon-btn {
  @apply flex h-8 w-8 items-center justify-center rounded-lg transition;
}

.modal-backdrop {
  @apply fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-3 backdrop-blur-sm md:p-5;
}

.modal-panel {
  @apply max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl;
}
</style>

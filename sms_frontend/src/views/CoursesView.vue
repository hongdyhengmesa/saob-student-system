<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h2 class="text-xl md:text-2xl font-extrabold text-gray-900 flex items-center gap-2">
          <BookOpenIcon class="w-5 h-5 md:w-6 md:h-6 text-indigo-500" />
          {{ t('elearning.title') }}
        </h2>
        <p class="text-xs md:text-sm text-gray-500 mt-0.5 md:mt-1">
          {{ t('elearning.subtitle') }}
        </p>
      </div>

      <button v-if="canEdit" class="btn-primary btn gap-2" @click="openCourseModal()">
        <PlusIcon class="w-4 h-4" />
        {{ t('elearning.newCourse') }}
      </button>
    </div>

    <div
      v-if="error"
      class="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700"
    >
      <span class="flex-1">{{ error }}</span>
      <button type="button" class="text-rose-500" @click="error = ''">×</button>
    </div>

    <!-- Filters -->
    <div class="card card-shadow p-3 md:p-4 flex flex-col sm:flex-row gap-3">
      <input
        v-model="search"
        type="search"
        class="filter-input flex-1"
        :placeholder="t('common.search')"
      />
      <select v-model="statusFilter" class="filter-select sm:w-48">
        <option value="">{{ t('common.all') }}</option>
        <option value="published">{{ t('elearning.published') }}</option>
        <option value="draft">{{ t('elearning.draft') }}</option>
      </select>
    </div>

    <div
      v-if="loading"
      class="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700"
    >
      {{ t('common.loading') }}
    </div>

    <!-- Courses -->
    <div class="card card-shadow overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table">
          <thead>
            <tr>
              <th>{{ t('elearning.courseTitle') }}</th>
              <th>{{ t('elearning.subject') }}</th>
              <th>{{ t('elearning.class') }}</th>
              <th>{{ t('elearning.teacher') }}</th>
              <th>{{ t('elearning.semester') }}</th>
              <th>{{ t('elearning.status') }}</th>
              <th class="text-right">{{ t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="course in filteredCourses" :key="course.id">
              <td>
                <p class="font-semibold text-gray-800">{{ course.title }}</p>
                <p class="text-xs text-gray-400">{{ course.year }}</p>
              </td>
              <td class="text-sm">{{ subjectName(course.subject_id) }}</td>
              <td class="text-sm">{{ className(course.class_id) }}</td>
              <td class="text-sm">{{ teacherName(course.teacher_id) }}</td>
              <td class="text-sm">S{{ course.semester }}</td>
              <td>
                <span
                  class="badge"
                  :class="course.status === 'published' ? 'badge-green' : 'badge-gray'"
                >
                  {{ course.status === 'published' ? t('elearning.published') : t('elearning.draft') }}
                </span>
              </td>
              <td>
                <div class="flex items-center justify-end gap-1.5">
                  <button class="btn btn-ghost btn-sm" @click="openLessons(course)">
                    {{ t('elearning.lessons') }}
                  </button>
                  <button
                    v-if="canEdit"
                    class="btn btn-ghost btn-sm"
                    @click="openCourseModal(course)"
                  >
                    {{ t('common.edit') }}
                  </button>
                  <button
                    v-if="canEdit"
                    class="btn btn-ghost btn-sm text-rose-600"
                    @click="deleteCourse(course)"
                  >
                    {{ t('common.delete') }}
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!loading && filteredCourses.length === 0">
              <td colspan="7" class="text-center py-10 text-sm text-gray-500">
                {{ t('elearning.noCourses') }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Course form -->
    <div
      v-if="showCourseModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="closeCourseModal"
    >
      <div class="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
          <h3 class="text-lg font-bold text-gray-900">
            {{ editingCourseId ? t('elearning.editCourse') : t('elearning.newCourse') }}
          </h3>
          <button class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100" @click="closeCourseModal">×</button>
        </div>

        <form class="grid grid-cols-1 sm:grid-cols-2 gap-4" @submit.prevent="saveCourse">
          <div class="sm:col-span-2">
            <label class="form-label">{{ t('elearning.courseTitle') }}</label>
            <input v-model="courseForm.title" class="form-input" required />
          </div>

          <div class="sm:col-span-2">
            <label class="form-label">{{ t('elearning.description') }}</label>
            <textarea v-model="courseForm.description" class="form-input" rows="2"></textarea>
          </div>

          <div class="sm:col-span-2">
            <label class="form-label">{{ t('elearning.subject') }}</label>
            <select v-model="courseForm.subjectKey" class="form-input" required>
              <option value="">{{ t('elearning.selectSubject') }}</option>
              <option v-for="family in subjectFamilies" :key="family.key" :value="family.key">
                {{ family.name }}
              </option>
            </select>
            <p v-if="selectedSubjectFamily" class="mt-1 text-[11px] text-gray-400">
              {{ selectedSubjectFamily.variants.length }} grade{{ selectedSubjectFamily.variants.length === 1 ? '' : 's' }} available for this subject.
            </p>
          </div>

          <div class="sm:col-span-2">
            <label class="form-label">{{ t('elearning.grades') }}</label>
            <div v-if="availableGrades.length" class="flex flex-wrap gap-2">
              <button
                v-for="grade in availableGrades"
                :key="grade"
                type="button"
                class="chip"
                :class="courseForm.grade_levels.includes(grade)
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200'"
                @click="toggleGrade(grade)"
              >
                Grade {{ grade }}
              </button>
            </div>
            <p v-else class="text-xs text-gray-400">{{ t('elearning.selectSubjectFirst') }}</p>
            <p v-if="formError" class="mt-1 text-xs text-rose-600">{{ formError }}</p>
          </div>

          <div>
            <label class="form-label">{{ t('elearning.class') }}</label>
            <select v-model="courseForm.class_id" class="form-input">
              <option :value="null">{{ t('elearning.allClasses') }}</option>
              <option v-for="klass in availableClasses" :key="klass.id" :value="klass.id">
                {{ klass.name }}
              </option>
            </select>
            <p class="mt-1 text-[11px] text-gray-400">
              <template v-if="courseForm.grade_levels.length">
                Classes shown match selected grade{{ courseForm.grade_levels.length === 1 ? '' : 's' }}.
              </template>
              {{ t('elearning.allClassesHint') }}
            </p>
          </div>

          <div>
            <label class="form-label">{{ t('elearning.teacher') }}</label>
            <select v-model="courseForm.teacher_id" class="form-input">
              <option :value="null">{{ t('common.none') }}</option>
              <optgroup
                v-if="teacherGroups.matching.length"
                :label="`Teaches ${selectedSubjectFamily?.name || 'this subject'}`"
              >
                <option v-for="teacher in teacherGroups.matching" :key="teacher.id" :value="teacher.id">
                  {{ teacherLabel(teacher) }}
                </option>
              </optgroup>
              <optgroup v-if="teacherGroups.others.length" label="Other teachers">
                <option v-for="teacher in teacherGroups.others" :key="teacher.id" :value="teacher.id">
                  {{ teacherLabel(teacher) }}
                </option>
              </optgroup>
            </select>
            <p v-if="teacherGroups.matching.length" class="mt-1 text-[11px] text-gray-400">
              Teachers who already teach this subject are listed first.
            </p>
          </div>

          <div>
            <label class="form-label">{{ t('elearning.status') }}</label>
            <select v-model="courseForm.status" class="form-input">
              <option value="draft">{{ t('elearning.draft') }}</option>
              <option value="published">{{ t('elearning.published') }}</option>
            </select>
          </div>

          <div>
            <label class="form-label">{{ t('elearning.semester') }}</label>
            <select v-model.number="courseForm.semester" class="form-input">
              <option :value="1">1</option>
              <option :value="2">2</option>
            </select>
          </div>

          <div>
            <label class="form-label">{{ t('elearning.year') }}</label>
            <input v-model.number="courseForm.year" type="number" class="form-input" />
          </div>

          <div>
            <label class="form-label">{{ t('elearning.startDate') }}</label>
            <input v-model="courseForm.start_date" type="date" class="form-input" />
          </div>

          <div>
            <label class="form-label">{{ t('elearning.endDate') }}</label>
            <input v-model="courseForm.end_date" type="date" class="form-input" />
          </div>

          <div class="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" class="btn btn-outline" @click="closeCourseModal">
              {{ t('elearning.cancel') }}
            </button>
            <button type="submit" class="btn-primary btn" :disabled="saving">
              {{ saving ? t('common.saving') : t('elearning.save') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Lesson / enrollment panel -->
    <div
      v-if="showLessonsPanel"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="closeLessons"
    >
      <div class="w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
          <div>
            <h3 class="text-lg font-bold text-gray-900">{{ selectedCourse?.title }}</h3>
            <p class="text-xs text-gray-500">{{ t('elearning.lessons') }}</p>
          </div>
          <button class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100" @click="closeLessons">×</button>
        </div>

        <div class="flex flex-col sm:flex-row gap-4">
          <div class="flex-1">
            <div class="flex items-center justify-between mb-2">
              <h4 class="text-sm font-bold text-gray-700">{{ t('elearning.lessons') }}</h4>
              <button v-if="canEdit" class="btn-primary btn btn-sm" @click="openLessonModal()">
                <PlusIcon class="w-3.5 h-3.5" />
                {{ t('elearning.addLesson') }}
              </button>
            </div>

            <div v-if="lessons.length === 0" class="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
              {{ t('elearning.noLessons') }}
            </div>

            <div v-for="lesson in lessons" :key="lesson.id" class="rounded-xl border border-gray-100 p-3 mb-2">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <p class="text-sm font-semibold text-gray-800">
                    {{ lesson.sort_order }}. {{ lesson.title }}
                  </p>
                  <p class="text-xs text-gray-500">
                    {{ lesson.type }} · {{ lesson.duration_minutes }} min
                  </p>
                </div>
                <div v-if="canEdit" class="flex gap-1">
                  <button class="btn btn-ghost btn-sm" @click="openLessonModal(lesson)">
                    {{ t('common.edit') }}
                  </button>
                  <button class="btn btn-ghost btn-sm text-rose-600" @click="deleteLesson(lesson)">
                    {{ t('common.delete') }}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div v-if="canEdit" class="sm:w-64 border-t sm:border-t-0 sm:border-l border-gray-100 pt-4 sm:pt-0 sm:pl-4">
            <h4 class="text-sm font-bold text-gray-700 mb-2">{{ t('elearning.enrolledStudents') }}</h4>
            <select v-model.number="selectedStudentIds" multiple class="form-input h-40" :aria-label="t('elearning.selectStudents')">
              <option v-for="student in students" :key="student.id" :value="student.id">
                {{ student.name }} · {{ student.sid }}
              </option>
            </select>
            <button class="btn-primary btn btn-sm w-full mt-2" :disabled="saving" @click="saveEnrollments">
              {{ t('elearning.enroll') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Lesson form -->
    <div
      v-if="showLessonModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="closeLessonModal"
    >
      <div class="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
          <h3 class="text-lg font-bold text-gray-900">
            {{ editingLessonId ? t('elearning.editLesson') : t('elearning.addLesson') }}
          </h3>
          <button class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100" @click="closeLessonModal">×</button>
        </div>

        <form class="space-y-4" @submit.prevent="saveLesson">
          <div>
            <label class="form-label">{{ t('elearning.lessonTitle') }}</label>
            <input v-model="lessonForm.title" class="form-input" required />
          </div>

          <div>
            <label class="form-label">{{ t('elearning.summary') }}</label>
            <input v-model="lessonForm.summary" class="form-input" />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="form-label">{{ t('elearning.type') }}</label>
              <select v-model="lessonForm.type" class="form-input">
                <option value="video">{{ t('elearning.video') }}</option>
                <option value="pdf">{{ t('elearning.pdf') }}</option>
                <option value="link">{{ t('elearning.link') }}</option>
                <option value="text">{{ t('elearning.text') }}</option>
              </select>
            </div>
            <div>
              <label class="form-label">{{ t('elearning.order') }}</label>
              <input v-model.number="lessonForm.sort_order" type="number" min="0" class="form-input" />
            </div>
          </div>

          <div v-if="lessonForm.type === 'text'">
            <label class="form-label">{{ t('elearning.body') }}</label>
            <textarea v-model="lessonForm.body" class="form-input" rows="4" required></textarea>
          </div>
          <div v-else>
            <div v-if="lessonForm.type === 'video'" class="flex flex-wrap gap-4">
              <label class="inline-flex items-center gap-2 text-sm text-gray-600">
                <input v-model="lessonForm.videoSource" type="radio" value="link" />
                {{ t('elearning.videoLink') }}
              </label>
              <label class="inline-flex items-center gap-2 text-sm text-gray-600">
                <input v-model="lessonForm.videoSource" type="radio" value="upload" />
                {{ t('elearning.videoUpload') }}
              </label>
            </div>

            <div v-if="lessonForm.type === 'video' && lessonForm.videoSource === 'upload'" class="mt-2">
              <input
                type="file"
                accept="video/mp4,video/webm,video/ogg,video/quicktime"
                class="form-input"
                :disabled="uploading"
                @change="onVideoSelected"
              />
              <p v-if="lessonForm.content_url" class="mt-1 text-xs text-emerald-600">
                {{ t('elearning.videoSelected', { name: videoFileName || lessonForm.content_url }) }}
              </p>
            </div>
            <div v-else class="mt-2">
              <label class="form-label">{{ t('elearning.contentUrl') }}</label>
              <input v-model="lessonForm.content_url" type="url" class="form-input" placeholder="https://" required />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="form-label">{{ t('elearning.duration') }}</label>
              <input v-model.number="lessonForm.duration_minutes" type="number" min="0" class="form-input" />
            </div>
            <div class="flex items-end pb-2">
              <label class="inline-flex items-center gap-2 text-sm text-gray-600">
                <input v-model="lessonForm.is_published" type="checkbox" class="rounded" />
                {{ t('elearning.isPublished') }}
              </label>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button type="button" class="btn btn-outline" @click="closeLessonModal">
              {{ t('elearning.cancel') }}
            </button>
            <button type="submit" class="btn-primary btn" :disabled="saving || uploading">
              {{ uploading ? t('elearning.uploading') : saving ? t('common.saving') : t('elearning.saveLesson') }}
            </button>
          </div>
        </form>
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
import { computed, onMounted, ref, watch } from 'vue'
import { BookOpenIcon, PlusIcon } from '@heroicons/vue/24/outline'

import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import { t } from '../i18n'
import { getApiErrorMessage } from '../services/api'
import { getClasses } from '../services/classService'
import {
  createCourse,
  createLesson,
  enrollStudents,
  getCourses,
  getEnrollments,
  getLessons,
  removeCourse,
  removeLesson,
  updateCourse,
  updateLesson,
  uploadVideo,
} from '../services/elearningService'
import { getStudents } from '../services/studentService'
import { getSubjects } from '../services/subjectService'
import { getTeachers } from '../services/teacherService'
import { getUser } from '../utils/auth'
import { canManageAcademic } from '../utils/permissions'
import { optionalInteger } from '../utils/requestValidation'
import { gradeNumber } from '../utils/scoreRules'

const {
  actionDialog,
  askAction,
  notifySuccess,
  notifyError,
  confirmAction,
  closeActionDialog,
} = useActionDialog()

const canEdit = computed(() => canManageAcademic(getUser()))

const courses = ref([])
const subjects = ref([])
const classes = ref([])
const teachers = ref([])
const students = ref([])
const lessons = ref([])
const enrollments = ref([])

const loading = ref(false)
const saving = ref(false)
const uploading = ref(false)
const videoFileName = ref('')
const error = ref('')
const formError = ref('')
const search = ref('')
const statusFilter = ref('')

const showCourseModal = ref(false)
const editingCourseId = ref(null)
const emptyCourseForm = () => ({
  title: '',
  description: '',
  subjectKey: '',
  grade_levels: [],
  class_id: null,
  teacher_id: null,
  semester: 1,
  year: new Date().getFullYear(),
  status: 'draft',
  start_date: '',
  end_date: '',
})
const courseForm = ref(emptyCourseForm())

const showLessonsPanel = ref(false)
const selectedCourse = ref(null)
const selectedStudentIds = ref([])

const showLessonModal = ref(false)
const editingLessonId = ref(null)
const emptyLessonForm = () => ({
  title: '',
  summary: '',
  type: 'video',
  videoSource: 'link',
  content_url: '',
  body: '',
  duration_minutes: 0,
  sort_order: 0,
  is_published: true,
})
const lessonForm = ref(emptyLessonForm())

const asArray = (data) => (Array.isArray(data) ? data : [])

const fetchAll = async () => {
  try {
    loading.value = true
    const results = await Promise.allSettled([
      getCourses(),
      getSubjects(),
      getClasses(),
      getTeachers(),
      getStudents(),
    ])

    if (results[0].status === 'fulfilled') {
      courses.value = asArray(results[0].value.data)
      error.value = ''
    } else {
      error.value = getApiErrorMessage(results[0].reason, t('elearning.loadError'))
    }

    subjects.value = results[1].status === 'fulfilled' ? asArray(results[1].value.data) : []
    classes.value = results[2].status === 'fulfilled' ? asArray(results[2].value.data) : []
    teachers.value = results[3].status === 'fulfilled' ? asArray(results[3].value.data) : []
    students.value = results[4].status === 'fulfilled' ? asArray(results[4].value.data) : []
  } finally {
    loading.value = false
  }
}

const filteredCourses = computed(() =>
  courses.value.filter((course) => {
    const matchesSearch = course.title
      .toLowerCase()
      .includes(search.value.trim().toLowerCase())
    const matchesStatus = !statusFilter.value || course.status === statusFilter.value
    return matchesSearch && matchesStatus
  }),
)

const gradeOf = (value) => {
  const grade = gradeNumber(value)
  return grade === null ? '' : String(grade)
}

const normalizeName = (value) => String(value ?? '').trim().toLowerCase()

const teacherLabel = (teacher) =>
  `${teacher.first_name || ''} ${teacher.last_name || ''}`.trim() || teacher.email || '—'

const subjectName = (id) => {
  const subject = subjects.value.find((item) => Number(item.id) === Number(id))
  return subject ? `${subject.name} · Grade ${subject.grade_level}` : '—'
}

const className = (id) => {
  if (id === null || id === undefined) return t('elearning.allClasses')

  return (
    classes.value.find((klass) => Number(klass.id) === Number(id))?.name || '—'
  )
}

const teacherName = (id) => {
  const teacher = teachers.value.find((item) => Number(item.id) === Number(id))
  return teacher ? teacherLabel(teacher) : '—'
}

// One dropdown option per subject name; grade variants are chosen below.
const subjectFamilies = computed(() => {
  const map = new Map()

  subjects.value.forEach((subject) => {
    const key = normalizeName(subject.name)
    if (!map.has(key)) {
      map.set(key, { key, name: subject.name, variants: [] })
    }
    map.get(key).variants.push(subject)
  })

  return [...map.values()]
    .map((family) => ({
      ...family,
      variants: [...family.variants].sort(
        (a, b) => (gradeNumber(a.grade_level) ?? 0) - (gradeNumber(b.grade_level) ?? 0)
          || String(a.grade_level).localeCompare(String(b.grade_level)),
      ),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
})

const selectedSubjectFamily = computed(
  () => subjectFamilies.value.find((family) => family.key === courseForm.value.subjectKey) || null,
)

const availableGrades = computed(() =>
  (selectedSubjectFamily.value?.variants || []).map((variant) => variant.grade_level),
)

const toggleGrade = (grade) => {
  const grades = courseForm.value.grade_levels
  const index = grades.indexOf(grade)
  if (index >= 0) grades.splice(index, 1)
  else grades.push(grade)
  formError.value = ''
}

const subjectForGrade = (grade) =>
  selectedSubjectFamily.value?.variants.find(
    (variant) => String(variant.grade_level) === String(grade),
  ) || null

// Show classes for any of the selected grades. Keep the current class visible
// while editing even if an older course was assigned differently.
const availableClasses = computed(() => {
  const all = classes.value
  const selectedGrades = courseForm.value.grade_levels.map((g) => gradeOf(g)).filter(Boolean)
  if (selectedGrades.length === 0) return all

  const matching = all.filter(
    (klass) => selectedGrades.includes(gradeOf(klass.grade_level ?? klass.name)),
  )
  if (matching.length === 0) return all

  const currentId = Number(courseForm.value.class_id)
  const current = all.find((klass) => Number(klass.id) === currentId)
  if (current && !matching.some((klass) => Number(klass.id) === currentId)) {
    return [...matching, current]
  }

  return matching
})

// Teachers whose main subject matches are listed first.
const teacherGroups = computed(() => {
  const subjectKey = normalizeName(selectedSubjectFamily.value?.name)
  const matching = []
  const others = []

  teachers.value.forEach((teacher) => {
    const main = normalizeName(teacher.main_subject)
    const matches =
      subjectKey
      && main
      && (main === subjectKey || main.includes(subjectKey) || subjectKey.includes(main))

    if (matches) matching.push(teacher)
    else others.push(teacher)
  })

  return { matching, others }
})

// Changing the subject resets the grade chips. Changing grades clears an
// incompatible class and pre-selects a matching teacher for new courses.
watch(
  () => courseForm.value.subjectKey,
  () => {
    if (!showCourseModal.value) return
    courseForm.value.grade_levels = []
    courseForm.value.class_id = null
    formError.value = ''
  },
)

watch(
  () => [...courseForm.value.grade_levels],
  () => {
    if (!showCourseModal.value || editingCourseId.value) return

    const selectedGrades = courseForm.value.grade_levels.map((g) => gradeOf(g))
    const currentClass = classes.value.find(
      (klass) => Number(klass.id) === Number(courseForm.value.class_id),
    )
    if (
      currentClass
      && selectedGrades.length
      && !selectedGrades.includes(gradeOf(currentClass.grade_level ?? currentClass.name))
    ) {
      courseForm.value.class_id = null
    }

    if (!courseForm.value.teacher_id && teacherGroups.value.matching.length > 0) {
      courseForm.value.teacher_id = teacherGroups.value.matching[0].id
    }
  },
)

const openCourseModal = (course = null) => {
  editingCourseId.value = course?.id || null
  formError.value = ''
  if (course) {
    const subject = subjects.value.find(
      (item) => Number(item.id) === Number(course.subject_id),
    )
    courseForm.value = {
      title: course.title,
      description: course.description || '',
      subjectKey: subject ? normalizeName(subject.name) : '',
      grade_levels: subject?.grade_level ? [subject.grade_level] : [],
      class_id: course.class_id ?? null,
      teacher_id: course.teacher_id ?? null,
      semester: course.semester,
      year: course.year,
      status: course.status,
      start_date: course.start_date || '',
      end_date: course.end_date || '',
    }
  } else {
    courseForm.value = emptyCourseForm()
  }
  showCourseModal.value = true
}

const closeCourseModal = () => {
  showCourseModal.value = false
  editingCourseId.value = null
  formError.value = ''
}

const saveCourse = async () => {
  formError.value = ''
  if (!courseForm.value.title.trim() || !courseForm.value.subjectKey) return
  if (courseForm.value.grade_levels.length === 0) {
    formError.value = t('elearning.selectGradeRequired')
    return
  }

  const classId = optionalInteger(courseForm.value.class_id)
  const teacherId = optionalInteger(courseForm.value.teacher_id)

  if (
    (classId !== null && classId <= 0) ||
    (teacherId !== null && teacherId <= 0)
  ) {
    error.value = t('elearning.invalidSelection')
    return
  }

  const basePayload = {
    title: courseForm.value.title.trim(),
    description: courseForm.value.description.trim(),
    class_id: classId,
    teacher_id: teacherId,
    semester: Number(courseForm.value.semester),
    year: Number(courseForm.value.year),
    status: courseForm.value.status,
    start_date: courseForm.value.start_date || null,
    end_date: courseForm.value.end_date || null,
  }

  const selectedClasses = availableClasses.value
  const payloadForGrade = (grade) => {
    const subject = subjectForGrade(grade)
    if (!subject) return null

    const selectedClass = selectedClasses.find((klass) => Number(klass.id) === Number(classId))
    const classGrade = selectedClass
      ? gradeOf(selectedClass.grade_level ?? selectedClass.name)
      : ''
    const expectedGrade = gradeOf(subject.grade_level)

    return {
      ...basePayload,
      subject_id: Number(subject.id),
      // A class only belongs on a course for the same grade.
      class_id: classGrade && expectedGrade && classGrade !== expectedGrade ? null : classId,
    }
  }

  const gradePayloads = courseForm.value.grade_levels
    .map(payloadForGrade)
    .filter(Boolean)

  if (gradePayloads.length === 0) {
    formError.value = t('elearning.selectGradeRequired')
    return
  }

  try {
    saving.value = true
    if (editingCourseId.value) {
      await updateCourse(editingCourseId.value, gradePayloads[0])
      for (const payload of gradePayloads.slice(1)) {
        await createCourse(payload)
      }
    } else {
      for (const payload of gradePayloads) {
        await createCourse(payload)
      }
    }
    closeCourseModal()
    await fetchAll()
    notifySuccess(t('elearning.saved'), t('common.successTitle'))
  } catch (err) {
    const message = getApiErrorMessage(err, t('elearning.saveError'))
    error.value = message
    notifyError(message, t('common.errorTitle'))
  } finally {
    saving.value = false
  }
}

const deleteCourse = (course) => {
  askAction({
    title: t('elearning.deleteCourse'),
    message: t('elearning.deleteCourseConfirm', { name: course.title }),
    variant: 'danger',
    confirmText: t('common.delete'),
    onConfirm: async () => {
      try {
        await removeCourse(course.id)
        if (selectedCourse.value?.id === course.id) closeLessons()
        await fetchAll()
        notifySuccess(t('elearning.deleted'), t('common.successTitle'))
      } catch (err) {
        notifyError(getApiErrorMessage(err, t('elearning.saveError')), t('common.errorTitle'))
      }
    },
  })
}

const fetchLessonsAndEnrollments = async (courseId) => {
  const [lessonResult, enrollmentResult] = await Promise.allSettled([
    getLessons(courseId),
    canEdit.value ? getEnrollments(courseId) : Promise.resolve({ data: [] }),
  ])

  lessons.value = lessonResult.status === 'fulfilled' ? asArray(lessonResult.value.data) : []
  enrollments.value =
    enrollmentResult.status === 'fulfilled' ? asArray(enrollmentResult.value.data) : []
  selectedStudentIds.value = enrollments.value.map((item) => Number(item.student_id))
}

const openLessons = async (course) => {
  selectedCourse.value = course
  showLessonsPanel.value = true
  await fetchLessonsAndEnrollments(course.id)
}

const closeLessons = () => {
  showLessonsPanel.value = false
  selectedCourse.value = null
  lessons.value = []
}

const openLessonModal = (lesson = null) => {
  editingLessonId.value = lesson?.id || null
  videoFileName.value = ''
  lessonForm.value = lesson
    ? {
        title: lesson.title,
        summary: lesson.summary || '',
        type: lesson.type,
        videoSource: (lesson.content_url || '').startsWith('/media/lessons/')
          ? 'upload'
          : 'link',
        content_url: lesson.content_url || '',
        body: lesson.body || '',
        duration_minutes: lesson.duration_minutes,
        sort_order: lesson.sort_order,
        is_published: lesson.is_published,
      }
    : {
        ...emptyLessonForm(),
        sort_order: lessons.value.length + 1,
      }
  showLessonModal.value = true
}

const onVideoSelected = async (event) => {
  const file = event.target.files?.[0]
  if (!file) return

  try {
    uploading.value = true
    const { data } = await uploadVideo(file)
    lessonForm.value.content_url = data.url
    videoFileName.value = file.name
  } catch (err) {
    videoFileName.value = ''
    const message = getApiErrorMessage(err, t('elearning.videoUploadError'))
    error.value = message
    notifyError(message, t('common.errorTitle'))
  } finally {
    uploading.value = false
  }
}

const closeLessonModal = () => {
  showLessonModal.value = false
  editingLessonId.value = null
}

const saveLesson = async () => {
  if (!lessonForm.value.title.trim() || !selectedCourse.value) return

  const isUpload =
    lessonForm.value.type === 'video' &&
    lessonForm.value.videoSource === 'upload'
  if (isUpload && !lessonForm.value.content_url) {
    const message = t('elearning.videoRequired')
    error.value = message
    notifyError(message, t('common.errorTitle'))
    return
  }

  const isText = lessonForm.value.type === 'text'
  const payload = {
    title: lessonForm.value.title.trim(),
    summary: lessonForm.value.summary.trim(),
    type: lessonForm.value.type,
    content_url: isText ? null : lessonForm.value.content_url.trim(),
    body: isText ? lessonForm.value.body.trim() : null,
    duration_minutes: Number(lessonForm.value.duration_minutes) || 0,
    sort_order: Number(lessonForm.value.sort_order) || 0,
    is_published: Boolean(lessonForm.value.is_published),
  }

  try {
    saving.value = true
    if (editingLessonId.value) {
      await updateLesson(editingLessonId.value, payload)
    } else {
      await createLesson(selectedCourse.value.id, payload)
    }
    closeLessonModal()
    await fetchLessonsAndEnrollments(selectedCourse.value.id)
    notifySuccess(t('elearning.saved'), t('common.successTitle'))
  } catch (err) {
    const message = getApiErrorMessage(err, t('elearning.lessonSaveError'))
    error.value = message
    notifyError(message, t('common.errorTitle'))
  } finally {
    saving.value = false
  }
}

const deleteLesson = (lesson) => {
  askAction({
    title: t('elearning.deleteLesson'),
    message: lesson.title,
    variant: 'danger',
    confirmText: t('common.delete'),
    onConfirm: async () => {
      try {
        await removeLesson(lesson.id)
        await fetchLessonsAndEnrollments(selectedCourse.value.id)
        notifySuccess(t('elearning.deleted'), t('common.successTitle'))
      } catch (err) {
        notifyError(getApiErrorMessage(err, t('elearning.lessonSaveError')), t('common.errorTitle'))
      }
    },
  })
}

const saveEnrollments = async () => {
  if (!selectedCourse.value || selectedStudentIds.value.length === 0) return

  try {
    saving.value = true
    await enrollStudents(selectedCourse.value.id, selectedStudentIds.value)
    await fetchLessonsAndEnrollments(selectedCourse.value.id)
    notifySuccess(t('elearning.saved'), t('common.successTitle'))
  } catch (err) {
    const message = getApiErrorMessage(err, t('elearning.enrollError'))
    error.value = message
    notifyError(message, t('common.errorTitle'))
  } finally {
    saving.value = false
  }
}

onMounted(fetchAll)
</script>

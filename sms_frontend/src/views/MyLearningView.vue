<template>
  <div class="space-y-5">
    <header class="flex items-start gap-3">
      <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <AcademicCapIcon class="h-5 w-5" />
      </div>
      <div>
        <h2 class="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
          {{ t('elearning.myLearning') }}
        </h2>
        <p class="mt-0.5 text-xs text-gray-500 md:text-sm">
          {{ t('elearning.mySubtitle') }}
        </p>
      </div>
    </header>

    <div
      v-if="error"
      class="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700"
    >
      <span class="flex-1">{{ error }}</span>
      <button type="button" class="text-rose-500" @click="error = ''">×</button>
    </div>

    <div
      v-if="loading"
      class="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700"
    >
      {{ t('common.loading') }}
    </div>

    <div
      v-else-if="courses.length === 0"
      class="card card-shadow p-8 text-center text-sm text-gray-500"
    >
      {{ t('elearning.noEnrolledCourses') }}
    </div>

    <div v-else class="space-y-4">
      <section
        v-for="course in courses"
        :id="`course-${course.id}`"
        :key="course.id"
        class="card card-shadow overflow-hidden scroll-mt-24"
      >
        <div class="p-4 md:p-5">
          <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="badge"
                  :class="course.status === 'published' ? 'badge-green' : 'badge-gray'"
                >
                  {{ course.status === 'published' ? t('elearning.published') : t('elearning.draft') }}
                </span>
                <span v-if="course.is_enrolled" class="badge badge-blue">
                  {{ t('elearning.enrolledBadge') }}
                </span>
                <span class="text-xs text-gray-400">S{{ course.semester }} · {{ course.year }}</span>
              </div>
              <h3 class="mt-1.5 text-lg font-bold text-gray-900">{{ course.title }}</h3>
              <p v-if="course.description" class="mt-1 text-sm text-gray-500">
                {{ course.description }}
              </p>
            </div>

            <div class="w-full shrink-0 md:w-56">
              <div class="flex items-center justify-between text-xs text-gray-500">
                <span>{{ t('elearning.progress') }}</span>
                <span>{{ progressLabel(course) }}</span>
              </div>
              <div class="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  class="h-full rounded-full bg-emerald-500 transition-all"
                  :style="{ width: `${progressPercent(course)}%` }"
                ></div>
              </div>
            </div>
          </div>

          <div class="mt-4 flex items-center justify-between gap-3">
            <span class="text-xs text-gray-500">{{ totalLessonsLabel(course) }}</span>
            <div class="flex shrink-0 items-center gap-2">
              <button
                v-if="course.status === 'published' && course.is_enrolled === false"
                type="button"
                class="btn btn-primary btn-sm inline-flex items-center gap-1.5"
                :disabled="enrollingIds.includes(course.id)"
                @click="enrollInCourse(course)"
              >
                <span
                  v-if="enrollingIds.includes(course.id)"
                  class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                ></span>
                {{ enrollingIds.includes(course.id) ? t('elearning.enrolling') : t('elearning.enrollCourse') }}
              </button>
              <button class="btn btn-ghost btn-sm" @click="toggleCourse(course)">
                {{ expanded[course.id] ? t('elearning.close') : t('elearning.viewLessons') }}
              </button>
            </div>
          </div>
        </div>

        <div
          v-if="expanded[course.id]"
          class="border-t border-gray-100 bg-gray-50/60 p-4 md:p-5"
        >
          <div
            v-if="course.lessons.length === 0"
            class="rounded-xl border border-dashed border-gray-200 bg-white p-4 text-sm text-gray-500"
          >
            {{ t('elearning.noLessons') }}
          </div>

          <div v-else class="space-y-2">
            <article
              v-for="lesson in course.lessons"
              :key="lesson.id"
              class="rounded-xl border border-gray-100 bg-white p-3"
            >
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="badge badge-gray text-[10px] uppercase">
                      {{ lessonTypeLabel(lesson) }}
                    </span>
                    <span class="text-[11px] text-gray-400">
                      {{ lesson.sort_order }} · {{ t('elearning.duration') }}: {{ lesson.duration_minutes }}
                    </span>
                    <span v-if="isComplete(course, lesson)" class="badge badge-green">
                      {{ t('elearning.completed') }}
                    </span>
                  </div>
                  <h4 class="mt-1 text-sm font-semibold text-gray-800">{{ lesson.title }}</h4>
                  <p v-if="lesson.summary" class="mt-0.5 text-xs text-gray-500">
                    {{ lesson.summary }}
                  </p>
                </div>

                <div class="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    v-if="lesson.type === 'text' || lesson.content_url"
                    class="btn btn-outline btn-sm"
                    @click="openLesson(lesson)"
                  >
                    {{ t('elearning.openLesson') }}
                  </button>
                  <button
                    class="btn btn-sm"
                    :class="isComplete(course, lesson) ? 'btn-outline' : 'btn-primary'"
                    :disabled="busyLessonIds.includes(lesson.id)"
                    @click="toggleProgress(course, lesson)"
                  >
                    {{ isComplete(course, lesson) ? t('elearning.markIncomplete') : t('elearning.markComplete') }}
                  </button>
                </div>
              </div>
            </article>
          </div>

          <div class="mt-5">
            <h4 class="mb-2 text-sm font-bold text-gray-700">{{ t('elearning.assessments') }}</h4>
            <div v-if="course.assessments.length === 0" class="rounded-xl border border-dashed border-gray-200 bg-white p-4 text-sm text-gray-500">
              {{ t('elearning.noAssessments') }}
            </div>
            <div v-else class="space-y-2">
              <article
                v-for="item in course.assessments"
                :key="item.id"
                class="flex flex-col gap-2 rounded-xl border border-gray-100 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="badge badge-gray text-[10px] uppercase">
                      {{ item.kind === 'assignment' ? t('elearning.assignment') : item.kind === 'exam' ? t('elearning.exam') : t('elearning.quiz') }}
                    </span>
                    <span v-if="item.open_days" class="text-[11px] text-indigo-600">
                      {{ t('elearning.openForDays', { days: item.open_days }) }}
                    </span>
                    <span v-if="item.duration_minutes" class="text-[11px] text-gray-400">
                      {{ item.duration_minutes }} {{ t('elearning.minutesShort') }}
                    </span>
                    <span v-if="assessmentClosed(item)" class="badge badge-gray">
                      {{ t('elearning.closed') }}
                    </span>
                  </div>
                  <h5 class="mt-1 text-sm font-semibold text-gray-800">{{ item.title }}</h5>
                  <p v-if="showsScore(item) && bestScore(item)" class="text-xs text-emerald-600">
                    {{ t('elearning.bestScore', { score: bestScore(item).score, total: bestScore(item).maxScore }) }}
                  </p>
                  <p v-else-if="!showsScore(item)" class="text-xs text-amber-600">
                    {{ t('elearning.scoreHidden') }}
                  </p>
                </div>
                <div class="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    v-if="showsScore(item) && viewableAttempt(item)"
                    class="btn btn-outline btn-sm"
                    @click="openResult(item)"
                  >
                    {{ t('elearning.viewScore') }}
                  </button>
                  <button
                    class="btn-primary btn btn-sm"
                    :disabled="assessmentClosed(item)"
                    @click="startAssessment(course, item)"
                  >
                    {{ assessmentClosed(item) ? t('elearning.closed') : t('elearning.startAttempt') }}
                  </button>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- Inline text lessons stay in the app; links open in a new tab. -->
    <div
      v-if="selectedLesson"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="selectedLesson = null"
    >
      <div class="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
          <h3 class="text-lg font-bold text-gray-900">{{ selectedLesson.title }}</h3>
          <button
            class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
            @click="selectedLesson = null"
          >
            ×
          </button>
        </div>
        <video
          v-if="selectedLesson.type === 'video' && selectedLesson.content_url"
          class="mt-4 w-full rounded-xl bg-black"
          :src="selectedLesson.content_url"
          controls
          preload="metadata"
        ></video>
        <p v-else-if="selectedLesson.type === 'text'" class="mt-4 whitespace-pre-line text-sm leading-relaxed text-gray-700">
          {{ selectedLesson.body }}
        </p>
        <a
          v-else-if="selectedLesson.content_url"
          class="btn-primary btn mt-4 inline-flex"
          :href="selectedLesson.content_url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ t('elearning.openLesson') }}
        </a>
      </div>
    </div>

    <AssessmentAttemptModal
      v-if="activeAssessment"
      :assessment-id="activeAssessment.id"
      :title="activeAssessment.title"
      @close="activeAssessment = null"
      @submitted="reloadAssessments(activeAssessment.courseId)"
    />

    <AssessmentResultModal
      v-if="viewingAttempt"
      :attempt-id="viewingAttempt.id"
      :title="viewingAttempt.title"
      @close="viewingAttempt = null"
    />

    <ActionDialog
      v-bind="actionDialog"
      @confirm="confirmAction"
      @cancel="closeActionDialog"
    />
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { AcademicCapIcon } from '@heroicons/vue/24/outline'

import ActionDialog from '../components/ActionDialog.vue'
import AssessmentAttemptModal from '../components/AssessmentAttemptModal.vue'
import AssessmentResultModal from '../components/AssessmentResultModal.vue'
import { useActionDialog } from '../composables/useActionDialog'
import { t } from '../i18n'
import { getApiErrorMessage } from '../services/api'
import {
  getAssessments,
  getAttempts,
  getCourseProgress,
  getLessons,
  getMyCourses,
  selfEnrollCourse,
  updateLessonProgress,
} from '../services/elearningService'
import { toPositiveInteger } from '../utils/requestValidation'

const {
  actionDialog,
  notifySuccess,
  notifyError,
  confirmAction,
  closeActionDialog,
} = useActionDialog()

const route = useRoute()

const LESSON_TYPES = ['video', 'pdf', 'link', 'text']

const courses = ref([])
const expanded = ref({})
const busyLessonIds = ref([])
const enrollingIds = ref([])
const selectedLesson = ref(null)
const activeAssessment = ref(null)
const viewingAttempt = ref(null)
const loading = ref(false)
const error = ref('')

const asArray = (data) => (Array.isArray(data) ? data : [])

const showsScore = (assessment) =>
  assessment?.showScore ?? assessment?.show_score ?? true

const defaultProgress = () => ({
  courseId: null,
  completedLessons: 0,
  totalLessons: 0,
  lessons: [],
})

const lessonTypeLabel = (lesson) =>
  LESSON_TYPES.includes(lesson.type) ? t(`elearning.${lesson.type}`) : lesson.type

const progressOf = (course) => course?.progress || defaultProgress()

const progressLabel = (course) => {
  const progress = progressOf(course)
  return `${progress.completedLessons}/${progress.totalLessons}`
}

const totalLessonsLabel = (course) => {
  const progress = progressOf(course)
  return t('elearning.totalLessons', {
    completed: progress.completedLessons,
    total: progress.totalLessons,
  })
}

const progressPercent = (course) => {
  const progress = progressOf(course)
  const total = Number(progress.totalLessons) || 0

  if (total === 0) return 0

  return Math.min(
    100,
    Math.round(((Number(progress.completedLessons) || 0) / total) * 100),
  )
}

const isComplete = (course, lesson) =>
  progressOf(course).lessons.some(
    (item) =>
      Number(item.lessonId) === Number(lesson.id) && Boolean(item.completed),
  )

const loadCourseDetails = async (course) => {
  const [lessonsResult, progressResult, assessmentResult] =
    await Promise.allSettled([
      getLessons(course.id),
      getCourseProgress(course.id),
      getAssessments(course.id),
    ])

  if (lessonsResult.status === 'fulfilled') {
    course.lessons = asArray(lessonsResult.value.data)
  } else if (!error.value) {
    error.value = getApiErrorMessage(
      lessonsResult.reason,
      t('elearning.learningLoadError'),
    )
  }

  if (progressResult.status === 'fulfilled') {
    course.progress = progressResult.value.data || defaultProgress()
  } else if (!error.value) {
    error.value = getApiErrorMessage(
      progressResult.reason,
      t('elearning.learningLoadError'),
    )
  }

  if (assessmentResult.status === 'fulfilled') {
    const assessments = asArray(assessmentResult.value.data)
    const attempts = await Promise.allSettled(
      assessments.map((item) => getAttempts(item.id)),
    )
    course.assessments = assessments.map((item, index) => ({
      ...item,
      attempts: asArray(attempts[index]?.data),
    }))
  } else {
    course.assessments = []
  }
}

const reloadAssessments = async (courseId) => {
  const course = courses.value.find((item) => item.id === courseId)
  if (!course) return

  const { data } = await getAssessments(courseId)
  const assessments = asArray(data)
  const attempts = await Promise.all(
    assessments.map((item) => getAttempts(item.id)),
  )
  course.assessments = assessments.map((item, index) => ({
    ...item,
    attempts: asArray(attempts[index]?.data),
  }))
}

const bestScore = (assessment) => {
  const finished = asArray(assessment.attempts).filter(
    (attempt) =>
      ['submitted', 'graded'].includes(attempt.status) &&
      attempt.score !== null &&
      attempt.score !== undefined,
  )
  if (finished.length === 0) return null

  return finished.reduce((best, attempt) =>
    (attempt.score ?? 0) > (best.score ?? 0) ? attempt : best,
  )
}

// Prefer a fully graded attempt (the one a teacher can improve), then fall
// back to the newest submitted attempt. Opening the result fetches it again,
// so a score improved by the teacher is shown immediately.
const viewableAttempt = (assessment) => {
  const finished = asArray(assessment.attempts).filter((attempt) =>
    ['submitted', 'graded'].includes(attempt.status),
  )
  const graded = finished.filter((attempt) => attempt.status === 'graded')
  if (graded.length === 0) return finished[0] || null

  return graded.reduce((best, attempt) =>
    (attempt.score ?? 0) > (best.score ?? 0) ? attempt : best,
  )
}

const openResult = (assessment) => {
  const attempt = viewableAttempt(assessment)
  if (!attempt) return
  viewingAttempt.value = {
    id: Number(attempt.id),
    title: assessment.title,
  }
}

const assessmentClosed = (assessment) => {
  const end = assessment.windowEnd || assessment.ends_at
  return end ? Date.now() > new Date(end).getTime() : false
}

const startAssessment = (course, assessment) => {
  activeAssessment.value = {
    id: assessment.id,
    title: assessment.title,
    courseId: course.id,
  }
}

const fetchCourses = async () => {
  try {
    loading.value = true
    error.value = ''

    const { data } = await getMyCourses()
    courses.value = asArray(data).map((course) => ({
      ...course,
      lessons: [],
      assessments: [],
      progress: defaultProgress(),
    }))

    await Promise.all(courses.value.map(loadCourseDetails))
  } catch (err) {
    error.value = getApiErrorMessage(err, t('elearning.learningLoadError'))
  } finally {
    loading.value = false
  }
}

const enrollInCourse = async (course) => {
  if (enrollingIds.value.includes(course.id)) return

  try {
    enrollingIds.value = [...enrollingIds.value, course.id]
    await selfEnrollCourse(course.id)
    course.is_enrolled = true
    notifySuccess(t('elearning.enrollSuccess'), t('common.successTitle'))
  } catch (err) {
    const message = getApiErrorMessage(err, t('elearning.enrollError'))
    error.value = message
    notifyError(message, t('common.errorTitle'))
  } finally {
    enrollingIds.value = enrollingIds.value.filter((id) => id !== course.id)
  }
}

const toggleCourse = async (course) => {
  const next = !expanded.value[course.id]
  expanded.value = { ...expanded.value, [course.id]: next }

  if (next && course.lessons.length === 0) {
    await loadCourseDetails(course)
  }
}

const toggleProgress = async (course, lesson) => {
  const completing = !isComplete(course, lesson)

  try {
    busyLessonIds.value = [...busyLessonIds.value, lesson.id]
    await updateLessonProgress(lesson.id, { completed: completing })

    const { data } = await getCourseProgress(course.id)
    course.progress = data || defaultProgress()

    notifySuccess(
      t(completing ? 'elearning.markComplete' : 'elearning.markIncomplete'),
      t('common.successTitle'),
    )
  } catch (err) {
    const message = getApiErrorMessage(err, t('elearning.progressError'))
    error.value = message
    notifyError(message, t('common.errorTitle'))
  } finally {
    busyLessonIds.value = busyLessonIds.value.filter((id) => id !== lesson.id)
  }
}

const openLesson = (lesson) => {
  if (lesson.type === 'text') {
    selectedLesson.value = lesson
    return
  }

  if (lesson.content_url) {
    window.open(lesson.content_url, '_blank', 'noopener,noreferrer')
  }
}

const queryValue = (value) => (Array.isArray(value) ? value[0] : value)

/**
 * Open a lesson linked from another page, e.g.
 * /my-learning?course=3&lesson=12. Expands its course and shows the lesson so
 * a shared lesson actually leads somewhere.
 */
const applyDeepLink = async ({ notifyMissing = false } = {}) => {
  const courseId = toPositiveInteger(queryValue(route.query.course))
  const lessonId = toPositiveInteger(queryValue(route.query.lesson))

  if (!courseId || !lessonId) return

  const course = courses.value.find((item) => Number(item.id) === courseId)
  if (!course) {
    if (notifyMissing) error.value = t('elearning.sharedLessonUnavailable')
    return
  }

  if (!course.lessons || course.lessons.length === 0) {
    await loadCourseDetails(course)
  }

  const lesson = (course.lessons ?? []).find(
    (item) => Number(item.id) === lessonId,
  )
  if (!lesson) {
    if (notifyMissing) error.value = t('elearning.sharedLessonUnavailable')
    return
  }

  expanded.value = { ...expanded.value, [course.id]: true }

  await nextTick()
  document
    .getElementById(`course-${course.id}`)
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  openLesson(lesson)
}

onMounted(async () => {
  await fetchCourses()
  await applyDeepLink({ notifyMissing: true })
})

watch(
  () => [route.query.course, route.query.lesson],
  () => applyDeepLink(),
)
</script>

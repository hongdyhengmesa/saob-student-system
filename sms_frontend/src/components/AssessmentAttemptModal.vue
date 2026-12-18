<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    @click.self="close"
  >
    <div class="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
      <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
        <div>
          <h3 class="text-lg font-bold text-gray-900">{{ title }}</h3>
          <p v-if="attempt && !result" class="text-xs text-gray-500">
            {{ t('elearning.attemptNumber', { number: attempt.attemptNumber }) }}
            <span v-if="secondsLeft !== null" class="ml-2 font-semibold" :class="secondsLeft < 60 ? 'text-rose-600' : 'text-indigo-600'">
              {{ timeLabel }}
            </span>
          </p>
        </div>
        <button class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100" @click="close">×</button>
      </div>

      <div v-if="loading" class="py-8 text-center text-sm text-gray-500">{{ t('common.loading') }}</div>
      <div v-else-if="error" class="mt-4 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700">
        {{ error }}
      </div>

      <div v-else-if="result" class="mt-4 space-y-4">
        <div
          v-if="result.pendingGrading"
          class="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800"
        >
          <p class="font-bold">{{ t('elearning.pendingGrading') }}</p>
          <p class="mt-1 text-xs">{{ t('elearning.awaitingGrade') }}</p>
        </div>
        <div
          v-else-if="result.showScore !== false && result.score !== null"
          class="rounded-xl p-4"
          :class="result.passed ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'"
        >
          <p class="text-sm font-bold">
            {{ result.passed ? t('elearning.passed') : t('elearning.notPassed') }}
          </p>
          <p class="mt-1 text-lg font-extrabold">
            {{ result.score }} / {{ result.maxScore }} ({{ result.percentage }}%)
          </p>
        </div>
        <div
          v-else
          class="rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-800"
        >
          <p class="font-bold">{{ t('elearning.submittedResult') }}</p>
        </div>

        <a
          v-if="result.submissionFileUrl"
          :href="result.submissionFileUrl"
          target="_blank"
          rel="noopener"
          class="inline-block text-xs font-semibold text-blue-600 hover:underline"
        >
          📎 {{ result.submissionFileName || t('elearning.submissionFile') }}
        </a>

        <div v-for="question in result.questions" :key="question.questionId" class="rounded-xl border border-gray-100 p-3">
          <p class="text-sm font-semibold text-gray-800">{{ question.prompt }}</p>
          <p class="mt-0.5 text-[11px] uppercase tracking-wide text-gray-400">
            {{ typeLabel(question) }}
          </p>
          <p
            v-if="result.showScore !== false"
            class="mt-1 text-xs"
            :class="question.pointsEarned > 0 ? 'text-emerald-600' : 'text-gray-500'"
          >
            <template v-if="question.type === 'long_answer' && !question.graded">
              {{ t('elearning.ungraded') }}
            </template>
            <template v-else>
              {{ t('elearning.pointsEarned', { earned: question.pointsEarned, total: question.points }) }}
            </template>
          </p>

          <template v-if="questionType(question) === 'long_answer'">
            <p class="mt-2 whitespace-pre-line rounded-lg bg-gray-50 p-2 text-xs text-gray-700">
              {{ question.answerText || t('elearning.noAnswerText') }}
            </p>
            <p v-if="question.expectedAnswer" class="mt-1 text-xs text-emerald-700">
              {{ t('elearning.expectedAnswer') }}: {{ question.expectedAnswer }}
            </p>
          </template>
          <ul v-else class="mt-2 space-y-1 text-xs text-gray-600">
            <li v-for="option in question.options" :key="option.id">
              <span v-if="option.isCorrect" class="font-semibold text-emerald-700">✓ </span>
              <span v-if="isSelected(question, option.id)" class="font-semibold text-indigo-600">● </span>
              {{ option.label }}
            </li>
          </ul>
        </div>

        <button class="btn-primary btn w-full" @click="close">{{ t('elearning.close') }}</button>
      </div>

      <div v-else-if="attempt && !result && !currentQuestion" class="mt-4 space-y-4">
        <div v-if="attempt.assessmentAttachmentUrl" class="rounded-xl border border-blue-100 bg-blue-50 p-3">
          <a :href="attempt.assessmentAttachmentUrl" target="_blank" rel="noopener" class="text-xs font-semibold text-blue-700 hover:underline">
            📎 {{ attempt.assessmentAttachmentName || t('elearning.attachment') }}
          </a>
        </div>
        <div v-if="attempt.kind === 'assignment'" class="rounded-xl border border-gray-100 p-3 space-y-2">
          <p class="text-sm font-semibold text-gray-800">{{ t('elearning.submissionFile') }}</p>
          <div class="flex flex-wrap items-center gap-2">
            <input type="file" class="form-input text-xs" @change="onSubmissionFileChange" />
            <span v-if="uploadingSubmission" class="text-xs text-indigo-600">{{ t('common.loading') }}</span>
          </div>
          <p v-if="submissionFileName" class="text-xs text-emerald-700">✓ {{ submissionFileName }}</p>
          <p v-else class="text-xs text-gray-500">{{ t('elearning.noSubmissionFile') }}</p>
        </div>
        <div v-else class="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">{{ t('elearning.noAssessmentQuestions') }}</div>
        <div class="flex justify-end gap-2 border-t border-gray-100 pt-3">
          <button class="btn-primary btn" :disabled="submitting || uploadingSubmission" @click="submit">
            {{ submitting ? t('common.processing') : t('elearning.submitAttempt') }}
          </button>
        </div>
      </div>

      <div v-else-if="attempt && currentQuestion" class="mt-4 space-y-4">
        <div v-if="attempt.assessmentAttachmentUrl" class="rounded-xl border border-blue-100 bg-blue-50 p-3">
          <a :href="attempt.assessmentAttachmentUrl" target="_blank" rel="noopener" class="text-xs font-semibold text-blue-700 hover:underline">
            📎 {{ attempt.assessmentAttachmentName || t('elearning.attachment') }}
          </a>
        </div>
        <div v-if="attempt.kind === 'assignment'" class="rounded-xl border border-gray-100 p-3 space-y-2">
          <p class="text-sm font-semibold text-gray-800">{{ t('elearning.submissionFile') }}</p>
          <div class="flex flex-wrap items-center gap-2">
            <input type="file" class="form-input text-xs" @change="onSubmissionFileChange" />
            <span v-if="uploadingSubmission" class="text-xs text-indigo-600">{{ t('common.loading') }}</span>
          </div>
          <p v-if="submissionFileName" class="text-xs text-emerald-700">✓ {{ submissionFileName }}</p>
        </div>
        <p class="text-xs text-gray-500">
          {{ t('elearning.question') }} {{ currentIndex + 1 }} / {{ questions.length }}
        </p>
        <div class="rounded-xl border border-gray-100 p-3">
          <div class="flex items-start justify-between gap-2">
            <p class="text-sm font-semibold text-gray-800">{{ currentQuestion.prompt }}</p>
            <span
              v-if="attempt.showScore !== false && currentQuestion.points !== null"
              class="shrink-0 text-xs text-gray-400"
            >
              {{ currentQuestion.points }} {{ t('elearning.pointsShort') }}
            </span>
          </div>
          <p class="mb-2 text-[11px] uppercase tracking-wide text-gray-400">
            {{ typeLabel(currentQuestion) }}
          </p>
          <div
            v-if="currentQuestion.formulaNote"
            class="mb-3 whitespace-pre-line rounded-lg border border-blue-100 bg-blue-50 p-2 text-xs text-blue-700"
          >
            <span class="font-bold">{{ t('elearning.formula') }}:</span>
            {{ currentQuestion.formulaNote }}
          </div>

          <template v-if="questionType(currentQuestion) === 'long_answer'">
            <textarea
              class="form-input"
              rows="4"
              :placeholder="t('elearning.answerText')"
              :value="textAnswers[currentQuestion.questionId] || ''"
              @input="typeAnswer(currentQuestion.questionId, $event)"
            ></textarea>
          </template>

          <template v-else-if="questionType(currentQuestion) === 'multiple_choice'">
            <label
              v-for="option in currentQuestion.options"
              :key="option.id"
              class="mt-2 flex cursor-pointer items-center gap-2 text-sm text-gray-700"
            >
              <input
                type="checkbox"
                class="rounded"
                :value="option.id"
                :checked="(multiAnswers[currentQuestion.questionId] || []).includes(option.id)"
                @change="toggleOption(currentQuestion.questionId, option.id)"
              />
              {{ option.label }}
            </label>
          </template>

          <template v-else>
            <label
              v-for="option in currentQuestion.options"
              :key="option.id"
              class="mt-2 flex cursor-pointer items-center gap-2 text-sm text-gray-700"
            >
              <input
                type="radio"
                class="rounded"
                :name="`question-${currentQuestion.questionId}`"
                :value="option.id"
                :checked="answers[currentQuestion.questionId] === option.id"
                @change="choose(currentQuestion.questionId, option.id)"
              />
              {{ option.label }}
            </label>
          </template>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <button class="btn btn-outline" :disabled="saving || submitting" @click="clearCurrent">
            {{ t('elearning.clearAnswer') }}
          </button>
          <div class="flex flex-wrap justify-end gap-2">
            <button class="btn btn-outline" :disabled="isFirstQuestion || submitting" @click="goPrev">
              {{ t('elearning.previous') }}
            </button>
            <button v-if="!isLastQuestion" class="btn-primary btn" :disabled="submitting" @click="goNext">
              {{ t('elearning.next') }}
            </button>
            <button v-else class="btn-primary btn" :disabled="submitting" @click="submit">
              {{ submitting ? t('common.processing') : t('elearning.submitAttempt') }}
            </button>
          </div>
        </div>
        <div class="flex justify-end">
          <button class="btn btn-ghost text-xs" :disabled="saving || submitting" @click="saveDraft">
            {{ saving ? t('elearning.savingDraft') : t('elearning.saveDraft') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'

import { t } from '../i18n'
import { getApiErrorMessage } from '../services/api'
import {
  saveAnswers,
  saveAttemptSubmission,
  startAttempt,
  submitAttempt,
  uploadSubmissionFile,
} from '../services/elearningService'

const props = defineProps({
  assessmentId: { type: Number, required: true },
  title: { type: String, default: '' },
})
const emit = defineEmits(['close', 'submitted'])

const attempt = ref(null)
const result = ref(null)
const answers = ref({})
const multiAnswers = ref({})
const textAnswers = ref({})
const loading = ref(true)
const saving = ref(false)
const submitting = ref(false)
const error = ref('')
const secondsLeft = ref(null)
const currentIndex = ref(0)
const submissionFileUrl = ref('')
const submissionFileName = ref('')
const uploadingSubmission = ref(false)

let clock = null
let saveTimer = null

const TYPE_LABELS = {
  single_choice: 'singleChoice',
  multiple_choice: 'multipleChoice',
  long_answer: 'longAnswer',
}

const questionType = (question) => question.type || 'single_choice'
const typeLabel = (question) =>
  t(`elearning.${TYPE_LABELS[questionType(question)] || 'singleChoice'}`)

const timeLabel = computed(() => {
  const minutes = Math.floor((secondsLeft.value ?? 0) / 60)
  const seconds = (secondsLeft.value ?? 0) % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
})

const questions = computed(() => attempt.value?.questions || [])
const currentQuestion = computed(() => questions.value[currentIndex.value] || null)
const isFirstQuestion = computed(() => currentIndex.value === 0)
const isLastQuestion = computed(
  () => questions.value.length > 0 && currentIndex.value === questions.value.length - 1,
)

const close = () => emit('close')

const onSubmissionFileChange = async (event) => {
  const file = event?.target?.files?.[0]
  if (!file || !attempt.value) return
  try {
    uploadingSubmission.value = true
    const { data } = await uploadSubmissionFile(file)
    submissionFileUrl.value = data.url
    submissionFileName.value = data.name || file.name
    await saveAttemptSubmission(attempt.value.id, {
      submission_file_url: submissionFileUrl.value,
      submission_file_name: submissionFileName.value,
    })
  } catch (err) {
    error.value = getApiErrorMessage(err, t('elearning.submissionUploadError'))
  } finally {
    uploadingSubmission.value = false
  }
}

const isSelected = (question, optionId) =>
  questionType(question) === 'multiple_choice'
    ? (question.selectedOptionIds || []).includes(optionId)
    : question.selectedOptionId === optionId

const answerPayload = () => {
  const payload = []

  for (const [questionId, optionId] of Object.entries(answers.value)) {
    payload.push({ question_id: Number(questionId), option_id: optionId })
  }
  for (const [questionId, optionIds] of Object.entries(multiAnswers.value)) {
    payload.push({ question_id: Number(questionId), option_ids: [...optionIds] })
  }
  for (const [questionId, answerText] of Object.entries(textAnswers.value)) {
    payload.push({ question_id: Number(questionId), answer_text: answerText })
  }

  return payload
}

const saveDraft = async () => {
  if (!attempt.value || result.value || submitting.value) return

  try {
    saving.value = true
    await saveAnswers(attempt.value.id, answerPayload())
  } catch (err) {
    error.value = getApiErrorMessage(err, t('elearning.saveDraftError'))
  } finally {
    saving.value = false
  }
}

const queueSave = () => {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(saveDraft, 700)
}

const choose = (questionId, optionId) => {
  answers.value = { ...answers.value, [questionId]: optionId }
  queueSave()
}

const toggleOption = (questionId, optionId) => {
  const current = multiAnswers.value[questionId] || []
  const next = current.includes(optionId)
    ? current.filter((id) => id !== optionId)
    : [...current, optionId]
  multiAnswers.value = { ...multiAnswers.value, [questionId]: next }
  queueSave()
}

const typeAnswer = (questionId, event) => {
  textAnswers.value = {
    ...textAnswers.value,
    [questionId]: event.target.value,
  }
  queueSave()
}

const clearCurrent = () => {
  const question = currentQuestion.value
  if (!question) return
  const id = question.questionId
  const type = questionType(question)
  if (type === 'single_choice') {
    const next = { ...answers.value }
    delete next[id]
    answers.value = next
  } else if (type === 'multiple_choice') {
    multiAnswers.value = { ...multiAnswers.value, [id]: [] }
  } else {
    textAnswers.value = { ...textAnswers.value, [id]: '' }
  }
  queueSave()
}

const goNext = () => {
  if (!isLastQuestion.value) currentIndex.value += 1
}

const goPrev = () => {
  if (!isFirstQuestion.value) currentIndex.value -= 1
}

const submit = async () => {
  if (!attempt.value || submitting.value) return

  try {
    submitting.value = true
    if (saveTimer) clearTimeout(saveTimer)
    try {
      await saveAnswers(attempt.value.id, answerPayload())
    } catch {
      // The server still grades answers saved before the deadline; a late
      // draft save must not block the final submission.
    }
    result.value = (await submitAttempt(attempt.value.id)).data
    emit('submitted')
  } catch (err) {
    error.value = getApiErrorMessage(err, t('elearning.submitError'))
  } finally {
    submitting.value = false
  }
}

const startClock = () => {
  if (!attempt.value?.expiresAt) return

  const deadline = new Date(attempt.value.expiresAt).getTime()
  const tick = () => {
    secondsLeft.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
    if (secondsLeft.value === 0 && !result.value && !submitting.value) {
      submit()
    }
  }

  tick()
  clock = setInterval(tick, 1000)
}

onMounted(async () => {
  try {
    const { data } = await startAttempt(props.assessmentId)
    attempt.value = data
    submissionFileUrl.value = data.submissionFileUrl || ''
    submissionFileName.value = data.submissionFileName || ''

    const single = {}
    const multi = {}
    const text = {}
    for (const question of data.questions || []) {
      const questionId = question.questionId
      if (questionType(question) === 'single_choice' && question.selectedOptionId !== null) {
        single[questionId] = question.selectedOptionId
      }
      if (questionType(question) === 'multiple_choice') {
        multi[questionId] = Array.isArray(question.selectedOptionIds)
          ? question.selectedOptionIds
          : []
      }
      if (questionType(question) === 'long_answer') {
        text[questionId] = question.answerText || ''
      }
    }
    answers.value = single
    multiAnswers.value = multi
    textAnswers.value = text
    startClock()
  } catch (err) {
    error.value = getApiErrorMessage(err, t('elearning.startAttemptError'))
  } finally {
    loading.value = false
  }
})

onUnmounted(() => {
  if (clock) clearInterval(clock)
  if (saveTimer) clearTimeout(saveTimer)
})
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    @click.self="close"
  >
    <div class="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
      <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
        <div>
          <h3 class="text-lg font-bold text-gray-900">{{ title }}</h3>
          <p v-if="result" class="text-xs text-gray-500">
            {{ result.showScore === false
              ? t('elearning.attemptNumber', { number: result.attemptNumber })
              : t('elearning.attemptScore', { number: result.attemptNumber }) }}
            · {{ statusLabel(result.status) }}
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
            {{ result.score ?? 0 }} / {{ result.maxScore ?? 0 }} ({{ result.percentage ?? 0 }}%)
          </p>
        </div>
        <div
          v-else
          class="rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-800"
        >
          <p class="font-bold">{{ t('elearning.submittedResult') }}</p>
        </div>

        <div v-for="question in result.questions" :key="question.questionId" class="rounded-xl border border-gray-100 p-3">
          <p class="text-sm font-semibold text-gray-800">{{ question.prompt }}</p>
          <p class="mt-0.5 text-[11px] uppercase tracking-wide text-gray-400">
            {{ typeLabel(question) }}
            <template v-if="result.showScore !== false && question.points !== null">
              · {{ question.points }} {{ t('elearning.pointsShort') }}
            </template>
          </p>
          <div
            v-if="question.formulaNote"
            class="mt-2 whitespace-pre-line rounded-lg border border-blue-100 bg-blue-50 p-2 text-xs text-blue-700"
          >
            <span class="font-bold">{{ t('elearning.formula') }}:</span>
            {{ question.formulaNote }}
          </div>
          <p
            v-if="result.showScore !== false"
            class="mt-2 text-xs"
            :class="
              question.pointsEarned > 0
                ? 'text-emerald-600'
                : question.pointsEarned < 0
                  ? 'text-rose-600'
                  : 'text-gray-500'
            "
          >
            <template v-if="question.type === 'long_answer' && !question.graded">
              {{ t('elearning.ungraded') }}
            </template>
            <template v-else>
              {{ t('elearning.pointsEarned', { earned: question.pointsEarned, total: question.points }) }}
            </template>
          </p>

          <template v-if="questionType(question) === 'long_answer'">
            <p class="mt-2 text-xs font-semibold text-gray-600">{{ t('elearning.answerText') }}</p>
            <p class="mt-1 whitespace-pre-line rounded-lg bg-gray-50 p-2 text-xs text-gray-700">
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
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'

import { t } from '../i18n'
import { getApiErrorMessage } from '../services/api'
import { getAttempt } from '../services/elearningService'

const props = defineProps({
  attemptId: { type: Number, required: true },
  title: { type: String, default: '' },
})
const emit = defineEmits(['close'])

const result = ref(null)
const loading = ref(true)
const error = ref('')

const TYPE_LABELS = {
  single_choice: 'singleChoice',
  multiple_choice: 'multipleChoice',
  long_answer: 'longAnswer',
}
const STATUS_LABELS = {
  in_progress: 'inProgress',
  submitted: 'submitted',
  graded: 'graded',
}

const questionType = (question) => question.type || 'single_choice'
const typeLabel = (question) =>
  t(`elearning.${TYPE_LABELS[questionType(question)] || 'singleChoice'}`)
const statusLabel = (status) =>
  t(`elearning.${STATUS_LABELS[status] || 'submitted'}`)
const isSelected = (question, optionId) =>
  questionType(question) === 'multiple_choice'
    ? (question.selectedOptionIds || []).includes(optionId)
    : question.selectedOptionId === optionId

const close = () => emit('close')

onMounted(async () => {
  try {
    const { data } = await getAttempt(props.attemptId)
    result.value = data
  } catch (err) {
    error.value = getApiErrorMessage(err, t('elearning.viewScoreError'))
  } finally {
    loading.value = false
  }
})
</script>

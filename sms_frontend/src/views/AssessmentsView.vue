<template>
  <div class="space-y-5">
    <header class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-xl font-extrabold text-gray-900 md:text-2xl">
          {{ t('elearning.assessmentTitle') }}
        </h2>
        <p class="mt-0.5 text-xs text-gray-500 md:text-sm">
          {{ t('elearning.assessmentSubtitle') }}
        </p>
      </div>
      <select v-model.number="selectedCourseId" class="filter-select sm:w-72" :aria-label="t('elearning.courseTitle')">
        <option :value="null">{{ t('elearning.selectCourse') }}</option>
        <option v-for="course in courses" :key="course.id" :value="course.id">
          {{ course.title }}
        </option>
      </select>
    </header>

    <div v-if="error" class="rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700">
      {{ error }}
    </div>

    <div v-if="loading" class="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700">
      {{ t('common.loading') }}
    </div>

    <div v-else-if="!selectedCourseId" class="card card-shadow p-8 text-center text-sm text-gray-500">
      {{ t('elearning.selectCourseHint') }}
    </div>

    <div v-else>
      <div class="mb-4 flex flex-wrap gap-2" role="tablist" :aria-label="t('elearning.assessmentTitle')">
        <button
          v-for="kind in assessmentKinds"
          :key="kind"
          type="button"
          role="tab"
          :aria-selected="activeKind === kind"
          class="btn btn-sm"
          :class="activeKind === kind ? 'btn-primary' : 'btn-outline'"
          @click="activeKind = kind"
        >
          {{ kindLabel(kind) }} <span class="ml-1 text-[11px] opacity-80">{{ countForKind(kind) }}</span>
        </button>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <section class="card card-shadow overflow-hidden">
        <div class="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
          <h3 class="text-sm font-bold text-gray-800">{{ t('elearning.questionBank') }}</h3>
          <button class="btn-primary btn btn-sm" @click="openQuestionModal()">
            {{ t('elearning.addQuestion') }}
          </button>
        </div>

        <div v-if="questions.length === 0" class="p-4 text-sm text-gray-500">
          {{ t('elearning.noQuestions') }}
        </div>

        <div v-else>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[680px]">
              <thead>
                <tr class="border-b border-gray-100 bg-gray-50/80">
                  <th class="w-12 px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">#</th>
                  <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('elearning.prompt') }}</th>
                  <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('elearning.type') }}</th>
                  <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('elearning.points') }}</th>
                  <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('elearning.correctAnswer') }}</th>
                  <th class="px-4 py-3 text-center text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('common.actions') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-50">
                <tr v-for="(question, index) in pagedQuestions" :key="question.id" class="transition hover:bg-indigo-50/30">
                  <td class="px-4 py-3 text-xs text-gray-500">
                    {{ (questionPage - 1) * questionPageSize + index + 1 }}
                  </td>
                  <td class="min-w-[220px] px-4 py-3">
                    <p class="line-clamp-2 text-sm font-semibold text-gray-800">{{ question.prompt }}</p>
                    <p v-if="question.formula_note" class="mt-0.5 truncate text-[11px] text-blue-600">
                      {{ t('elearning.formula') }}: {{ question.formula_note }}
                    </p>
                  </td>
                  <td class="whitespace-nowrap px-4 py-3 text-xs text-gray-600">{{ typeLabel(question) }}</td>
                  <td class="px-4 py-3 text-xs font-semibold text-gray-700">{{ question.points }}</td>
                  <td class="max-w-[220px] px-4 py-3 text-xs text-gray-600">
                    <span v-if="questionType(question) === 'long_answer'" class="line-clamp-2 text-indigo-600">
                      {{ question.expected_answer || '—' }}
                    </span>
                    <span v-else class="line-clamp-2 text-emerald-700">✓ {{ correctLabel(question) }}</span>
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex justify-center gap-1.5">
                      <button type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-indigo-50 hover:text-indigo-600" :title="t('common.edit')" :aria-label="t('common.edit')" @click="openQuestionModal(question)">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"/><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 7.125L16.862 4.487"/></svg>
                      </button>
                      <button type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600" :title="t('common.delete')" :aria-label="t('common.delete')" @click="deleteQuestion(question)">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="flex flex-col gap-2 border-t border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p class="text-[11px] text-gray-500">
              {{ t('elearning.showingQuestions', {
                from: questions.length === 0 ? 0 : (questionPage - 1) * questionPageSize + 1,
                to: Math.min(questionPage * questionPageSize, questions.length),
                total: questions.length,
              }) }}
            </p>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
                :class="questionPage <= 1 ? 'bg-gray-100 text-gray-400' : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'"
                :disabled="questionPage <= 1"
                @click="goQuestionPage(-1)"
              >
                {{ t('elearning.previous') }}
              </button>
              <span class="text-xs text-gray-500">{{ questionPage }} / {{ questionTotalPages }}</span>
              <button
                type="button"
                class="rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
                :class="questionPage >= questionTotalPages ? 'bg-gray-100 text-gray-400' : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'"
                :disabled="questionPage >= questionTotalPages"
                @click="goQuestionPage(1)"
              >
                {{ t('elearning.next') }}
              </button>
            </div>
          </div>
        </div>
      </section>

        <section class="card card-shadow p-4">
          <div class="mb-3 flex items-center justify-between gap-2">
            <h3 class="text-sm font-bold text-gray-800">{{ kindLabel(activeKind) }}</h3>
            <button class="btn-primary btn btn-sm" @click="openAssessmentModal(null, activeKind)">
              {{ t('elearning.addKind', { kind: kindLabel(activeKind) }) }}
            </button>
          </div>
          <div v-if="visibleAssessments.length === 0" class="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
            {{ t('elearning.noItems', { kind: kindLabel(activeKind) }) }}
          </div>
          <div v-for="item in visibleAssessments" :key="item.id" class="mb-2 rounded-xl border border-gray-100 p-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="badge badge-gray text-[10px] uppercase">
                    {{ kindLabel(item.kind) }}
                  </span>
                  <span class="badge" :class="item.is_published ? 'badge-green' : 'badge-gray'">
                    {{ item.is_published ? t('elearning.published') : t('elearning.draft') }}
                  </span>
                </div>
                <p class="mt-1 text-sm font-semibold text-gray-800">{{ item.title }}</p>
                <p v-if="item.starts_at || item.startsAt || item.ends_at || item.endsAt" class="mt-1 text-[11px] text-gray-600">
                  {{ t('elearning.startsAt') }}: {{ formatDateTime(item.starts_at || item.startsAt) }}
                  <span v-if="item.ends_at || item.endsAt">
                    · {{ t('elearning.endsAt') }}: {{ formatDateTime(item.ends_at || item.endsAt) }}
                  </span>
                </p>
                <p v-else-if="item.exam_date || item.examDate" class="mt-1 text-[11px] text-gray-600">
                  {{ t('elearning.examDate') }}: {{ formatExamDate(item.exam_date || item.examDate) }}
                </p>
                <p v-if="!showsScore(item)" class="mt-1 text-[11px] text-amber-600">
                  {{ t('elearning.scoreHidden') }}
                </p>
                <p v-if="item.attachment_url || item.attachmentUrl" class="mt-1 text-[11px] text-blue-600 truncate">
                  📎 {{ item.attachment_name || item.attachmentName || t('elearning.attachment') }}
                </p>
                <p v-if="item.open_days" class="mt-1 text-[11px] text-indigo-600">
                  {{ t('elearning.openForDays', { days: item.open_days }) }}
                </p>
                <p class="mt-1 text-[11px] text-gray-500">
                  {{ isAssignmentKind(item)
                    ? (((item.assignedStudentIds || item.assigned_student_ids || []).length)
                        ? t('elearning.assignedToStudents', { count: (item.assignedStudentIds || item.assigned_student_ids || []).length })
                        : t('elearning.assignmentAudience'))
                    : (item.assignedCourseIds?.length
                        ? t('elearning.assignedTo', { count: item.assignedCourseIds.length })
                        : t('elearning.notAssigned')) }}
                </p>
              </div>
              <div class="flex shrink-0 gap-1">
                <button
                  v-if="isAssignmentKind(item)"
                  class="btn btn-ghost btn-sm"
                  @click="togglePublish(item)"
                >
                  {{ item.is_published ? t('elearning.unpublish') : t('elearning.publish') }}
                </button>
                <button class="btn btn-ghost btn-sm" @click="openAssignModal(item)">{{ t('elearning.assign') }}</button>
                <button class="btn btn-ghost btn-sm" @click="openDetail(item)">{{ t('elearning.manage') }}</button>
                <button class="btn btn-ghost btn-sm" @click="openAssessmentModal(item)">{{ t('common.edit') }}</button>
                <button class="btn btn-ghost btn-sm text-rose-600" @click="deleteAssessment(item)">{{ t('common.delete') }}</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- Question form -->
    <div v-if="showQuestionModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="showQuestionModal = false">
      <div class="w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h3 class="text-lg font-bold text-gray-900">
            {{ editingQuestionId ? t('elearning.editQuestion') : t('elearning.addQuestion') }}
          </h3>
          <button class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100" @click="showQuestionModal = false">×</button>
        </div>
        <form class="mt-4 space-y-4" @submit.prevent="saveQuestion">
          <div>
            <label class="form-label">{{ t('elearning.prompt') }}</label>
            <textarea v-model="questionForm.prompt" class="form-input" rows="2" required></textarea>
          </div>
          <div>
            <label class="form-label">{{ t('elearning.questionType') }}</label>
            <select v-model="questionForm.type" class="form-input">
              <option value="single_choice">{{ t('elearning.singleChoice') }}</option>
              <option value="multiple_choice">{{ t('elearning.multipleChoice') }}</option>
              <option value="long_answer">{{ t('elearning.longAnswer') }}</option>
            </select>
          </div>
          <div>
            <label class="form-label">{{ t('elearning.formulaNote') }}</label>
            <textarea v-model="questionForm.formula_note" class="form-input" rows="2" maxlength="2000"></textarea>
            <p class="mt-1 text-xs text-gray-500">{{ t('elearning.formulaNoteHint') }}</p>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="form-label">{{ t('elearning.points') }}</label>
              <input v-model.number="questionForm.points" type="number" min="1" max="100" class="form-input" />
            </div>
            <div class="flex items-end">
              <p class="text-xs text-gray-500">{{ questionHint }}</p>
            </div>
          </div>
          <div v-if="questionForm.type === 'long_answer'">
            <label class="form-label">{{ t('elearning.expectedAnswer') }}</label>
            <textarea v-model="questionForm.expected_answer" class="form-input" rows="3"></textarea>
            <p class="mt-1 text-xs text-gray-500">{{ t('elearning.longAnswerHint') }}</p>
          </div>
          <div v-else>
            <div class="mb-2 flex items-center justify-between">
              <label class="form-label mb-0">{{ t('elearning.options') }}</label>
              <button type="button" class="btn btn-ghost btn-sm" :disabled="questionForm.options.length >= 8" @click="questionForm.options.push({ label: '', is_correct: false })">
                {{ t('elearning.addOption') }}
              </button>
            </div>
            <div v-for="(option, index) in questionForm.options" :key="index" class="mb-2 flex items-center gap-2">
              <input
                :type="questionForm.type === 'multiple_choice' ? 'checkbox' : 'radio'"
                :name="questionForm.type === 'multiple_choice' ? `correct-option-${index}` : 'correct-option'"
                :checked="option.is_correct"
                :aria-label="t('elearning.correctAnswer')"
                @change="toggleCorrectFlag(index)"
              />
              <input v-model="option.label" class="form-input" :placeholder="`${t('elearning.option')} ${index + 1}`" required />
              <button
                v-if="questionForm.options.length > 2"
                type="button"
                class="text-rose-500"
                @click="questionForm.options.splice(index, 1)"
              >
                ×
              </button>
            </div>
          </div>
          <div>
            <label class="form-label">{{ t('elearning.explanation') }}</label>
            <input v-model="questionForm.explanation" class="form-input" />
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" class="btn btn-outline" @click="showQuestionModal = false">{{ t('elearning.cancel') }}</button>
            <button type="submit" class="btn-primary btn" :disabled="saving">{{ t('elearning.saveQuestion') }}</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Assessment form -->
    <div v-if="showAssessmentModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="showAssessmentModal = false">
      <div class="w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h3 class="text-lg font-bold text-gray-900">
            {{ t(editingAssessmentId ? 'elearning.editKind' : 'elearning.addKind', { kind: kindLabel(assessmentForm.kind) }) }}
          </h3>
          <button class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100" @click="showAssessmentModal = false">×</button>
        </div>
        <form class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2" @submit.prevent="saveAssessment">
          <div class="sm:col-span-2">
            <label class="form-label">{{ t('elearning.courseTitle') }}</label>
            <select v-model.number="assessmentForm.course_id" class="form-input" required>
              <option v-for="course in courses" :key="course.id" :value="course.id">{{ course.title }}</option>
            </select>
          </div>
          <div>
            <label class="form-label">{{ t('elearning.type') }}</label>
            <select v-model="assessmentForm.kind" class="form-input">
              <option v-for="kind in assessmentKinds" :key="kind" :value="kind">{{ kindLabel(kind) }}</option>
            </select>
          </div>
          <div>
            <label class="form-label">{{ t('elearning.assessmentTitle') }}</label>
            <input v-model="assessmentForm.title" class="form-input" required />
          </div>
          <div class="sm:col-span-2">
            <label class="form-label">{{ t('elearning.description') }}</label>
            <textarea v-model="assessmentForm.description" class="form-input" rows="2"></textarea>
          </div>
          <div class="sm:col-span-2">
            <label class="form-label">{{ t('elearning.openDays') }}</label>
            <input
              v-model.number="assessmentForm.open_days"
              type="number"
              min="1"
              max="365"
              class="form-input"
              :placeholder="t('elearning.openDaysPlaceholder')"
            />
            <p class="mt-1 text-xs text-gray-500">{{ t('elearning.openDaysHint') }}</p>
          </div>
          <div>
            <label class="form-label">{{ t('elearning.startsAt') }}</label>
            <input v-model="assessmentForm.starts_at" type="datetime-local" class="form-input" />
          </div>
          <div>
            <label class="form-label">{{ t('elearning.endsAt') }}</label>
            <input v-model="assessmentForm.ends_at" type="datetime-local" class="form-input" />
          </div>
          <p class="sm:col-span-2 -mt-2 text-xs text-gray-500">{{ t('elearning.dateRangeHint') }}</p>
          <div v-if="assessmentForm.kind === 'assignment'" class="sm:col-span-2">
            <label class="form-label">{{ t('elearning.attachment') }}</label>
            <div class="flex flex-wrap items-center gap-2">
              <input ref="attachmentInput" type="file" class="form-input text-xs" @change="onAttachmentChange" />
              <button
                v-if="assessmentForm.attachment_url"
                type="button"
                class="btn btn-ghost btn-sm text-rose-600"
                @click="clearAttachment"
              >
                {{ t('common.delete') }}
              </button>
            </div>
            <p v-if="assessmentForm.attachment_name" class="mt-1 text-xs text-gray-600">
              {{ assessmentForm.attachment_url ? '📎 ' : '' }}{{ assessmentForm.attachment_name }}
            </p>
            <p v-if="uploadingAttachment" class="mt-1 text-xs text-indigo-600">{{ t('common.loading') }}</p>
          </div>
          <div>
            <label class="form-label">{{ t('elearning.duration') }}</label>
            <input v-model.number="assessmentForm.duration_minutes" type="number" min="1" class="form-input" />
          </div>
          <div>
            <label class="form-label">{{ t('elearning.passingScore') }}</label>
            <input v-model.number="assessmentForm.passing_score" type="number" min="0" class="form-input" />
          </div>
          <div>
            <label class="form-label">{{ t('elearning.maxAttempts') }}</label>
            <input v-model.number="assessmentForm.max_attempts" type="number" min="1" class="form-input" />
          </div>
          <div class="flex items-end pb-2">
            <label class="inline-flex items-center gap-2 text-sm text-gray-600">
              <input v-model="assessmentForm.is_published" type="checkbox" class="rounded" />
              {{ t('elearning.isPublished') }}
            </label>
          </div>
          <div class="flex items-end pb-2">
            <label class="inline-flex items-center gap-2 text-sm text-gray-600">
              <input v-model="assessmentForm.randomize_questions" type="checkbox" class="rounded" />
              {{ t('elearning.randomizeQuestions') }}
            </label>
          </div>
          <div class="sm:col-span-2 flex items-start gap-3 rounded-xl border border-gray-100 p-3">
            <input v-model="assessmentForm.show_score" type="checkbox" class="mt-0.5 rounded" />
            <div>
              <p class="text-sm font-medium text-gray-700">{{ t('elearning.showScore') }}</p>
              <p class="text-xs text-gray-500">{{ t('elearning.showScoreHint') }}</p>
            </div>
          </div>
          <div class="sm:col-span-2 flex justify-end gap-2">
            <button type="button" class="btn btn-outline" @click="showAssessmentModal = false">{{ t('elearning.cancel') }}</button>
            <button type="submit" class="btn-primary btn" :disabled="saving">{{ t('elearning.saveAssessment') }}</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Assign quizzes/exams to courses, or assignments to specific students -->
    <div v-if="showAssignModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="showAssignModal = false">
      <div class="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
        <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
          <div>
            <h3 class="text-lg font-bold text-gray-900">
              {{ isAssignmentKind(assigningAssessment) ? t('elearning.assignStudentsTitle') : t('elearning.assignTitle') }}
            </h3>
            <p class="text-xs text-gray-500">{{ assigningAssessment?.title }}</p>
          </div>
          <button class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100" @click="showAssignModal = false">×</button>
        </div>

        <p class="mt-3 text-xs leading-relaxed text-gray-500">
          {{ isAssignmentKind(assigningAssessment) ? t('elearning.assignStudentsHint') : t('elearning.assignHint') }}
        </p>

        <template v-if="isAssignmentKind(assigningAssessment)">
          <div v-if="assignStudents.length === 0" class="mt-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
            {{ t('elearning.noStudents') }}
          </div>
          <div v-else class="mt-3 max-h-72 space-y-2 overflow-y-auto">
            <label
              v-for="student in assignStudents"
              :key="student.id"
              class="flex items-start gap-3 rounded-xl border border-gray-100 p-3 text-sm text-gray-700"
            >
              <input v-model.number="assignStudentIds" type="checkbox" :value="student.id" class="mt-0.5 rounded" />
              <span class="min-w-0">
                <span class="block font-semibold">{{ student.name || student.student_name || ('#' + student.id) }}</span>
                <span v-if="student.student_code || student.email" class="block text-xs text-gray-400">
                  {{ student.student_code || student.email }}
                </span>
              </span>
            </label>
          </div>
        </template>
        <template v-else>
          <div v-if="courses.length === 0" class="mt-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
            {{ t('elearning.noCourses') }}
          </div>
          <div v-else class="mt-3 max-h-72 space-y-2 overflow-y-auto">
            <label
              v-for="course in courses"
              :key="course.id"
              class="flex items-start gap-3 rounded-xl border border-gray-100 p-3 text-sm text-gray-700"
            >
              <input v-model.number="assignCourseIds" type="checkbox" :value="course.id" class="mt-0.5 rounded" />
              <span class="min-w-0">
                <span class="block font-semibold">{{ course.title }}</span>
                <span v-if="course.class_name" class="block text-xs text-gray-400">{{ course.class_name }}</span>
              </span>
            </label>
          </div>
        </template>

        <div class="mt-4 flex justify-end gap-2">
          <button type="button" class="btn btn-outline" @click="showAssignModal = false">{{ t('elearning.cancel') }}</button>
          <button type="button" class="btn-primary btn" :disabled="assigning" @click="saveAssignments">
            {{ assigning ? t('common.saving') : t('elearning.saveAssignments') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Assessment detail -->
    <div v-if="selectedAssessment" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" @click.self="selectedAssessment = null">
      <div class="w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
          <div>
            <h3 class="text-lg font-bold text-gray-900">{{ selectedAssessment.title }}</h3>
            <p class="text-xs text-gray-500">
              {{ t('elearning.totalPoints', { total: selectedAssessment.totalPoints }) }}
            </p>
            <a
              v-if="selectedAssessment.attachmentUrl || selectedAssessment.attachment_url"
              :href="selectedAssessment.attachmentUrl || selectedAssessment.attachment_url"
              target="_blank"
              rel="noopener"
              class="mt-1 inline-block text-xs font-semibold text-blue-600 hover:underline"
            >
              📎 {{ selectedAssessment.attachmentName || selectedAssessment.attachment_name || t('elearning.attachment') }}
            </a>
          </div>
          <button class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100" @click="selectedAssessment = null">×</button>
        </div>

        <div class="mt-4">
          <h4 class="mb-2 text-sm font-bold text-gray-700">{{ t('elearning.assessmentQuestions') }}</h4>
          <div v-if="selectedAssessment.questions.length === 0" class="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
            {{ t('elearning.noAssessmentQuestions') }}
          </div>
          <div v-for="question in selectedAssessment.questions" :key="question.questionId" class="mb-2 flex items-start justify-between gap-2 rounded-xl border border-gray-100 p-3">
            <div>
              <p class="text-sm font-semibold text-gray-800">{{ question.prompt }}</p>
              <p class="mt-1 text-xs text-gray-500">
                {{ typeLabel(question) }} · {{ question.points }} {{ t('elearning.pointsShort') }}
              </p>
              <p v-if="question.formulaNote" class="mt-1 whitespace-pre-line text-xs text-blue-700">
                {{ t('elearning.formula') }}: {{ question.formulaNote }}
              </p>
            </div>
            <button class="btn btn-ghost btn-sm text-rose-600" @click="detach(question)">{{ t('elearning.detach') }}</button>
          </div>
        </div>

        <div class="mt-4 rounded-xl border border-gray-100 p-3">
          <h4 class="mb-2 text-sm font-bold text-gray-700">{{ t('elearning.attachQuestions') }}</h4>
          <select v-model.number="selectedQuestionIds" multiple class="form-input h-32" :aria-label="t('elearning.selectQuestions')">
            <option v-for="question in availableQuestions" :key="question.id" :value="question.id">
              {{ question.prompt }}
            </option>
          </select>
          <button class="btn-primary btn btn-sm mt-2" :disabled="selectedQuestionIds.length === 0" @click="attachSelected">
            {{ t('elearning.attach') }}
          </button>
        </div>

        <div class="mt-4">
          <div class="mb-2 flex items-center justify-between gap-2">
            <h4 class="text-sm font-bold text-gray-700">{{ t('elearning.attempts') }}</h4>
            <button
              v-if="attempts.length > 0"
              type="button"
              class="btn btn-outline btn-sm"
              :disabled="exportingScores"
              @click="exportScores"
            >
              {{ exportingScores ? t('common.processing') : t('elearning.exportScores') }}
            </button>
          </div>
          <div v-if="attempts.length === 0" class="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
            {{ t('elearning.noAttempts') }}
          </div>
          <table v-else class="data-table">
            <thead>
              <tr>
                <th>{{ t('elearning.student') }}</th>
                <th>#</th>
                <th>{{ t('elearning.status') }}</th>
                <th>{{ t('elearning.score') }}</th>
                <th>{{ t('elearning.review') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="attempt in attempts" :key="attempt.id">
                <td>
                  <div class="min-w-0">
                    <p class="font-medium text-gray-800">{{ attempt.student_name || `#${attempt.student_id}` }}</p>
                    <p v-if="attempt.student_code" class="text-[11px] text-gray-400">{{ attempt.student_code }}</p>
                  </div>
                </td>
                <td>{{ attempt.attempt_number }}</td>
                <td>
                  <span class="badge" :class="attemptStatusClass(attempt.status)">
                    {{ statusLabel(attempt.status) }}
                  </span>
                </td>
                <td>{{ attempt.score ?? '—' }} / {{ attempt.max_score ?? '—' }}</td>
                <td>
                  <button
                    v-if="attempt.status !== 'in_progress'"
                    class="btn btn-ghost btn-sm"
                    @click="reviewAttempt(attempt)"
                  >
                    {{ t('elearning.review') }}
                  </button>
                  <span v-else class="text-xs text-gray-400">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Manual grading -->
    <div v-if="gradingAttempt" class="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" @click.self="gradingAttempt = null">
      <div class="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
          <div>
            <h3 class="text-lg font-bold text-gray-900">{{ t('elearning.review') }}</h3>
            <p class="text-xs text-gray-500">
              {{ t('elearning.attemptNumber', { number: gradingAttempt.attemptNumber }) }}
              · {{ statusLabel(gradingAttempt.status) }}
            </p>
          </div>
          <button class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100" @click="gradingAttempt = null">×</button>
        </div>

        <div v-if="gradingAttempt.pendingGrading" class="mt-3 rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs text-amber-800">
          {{ t('elearning.pendingGrading') }}
        </div>

        <div v-if="gradingAttempt.submissionFileUrl" class="mt-3 rounded-xl border border-blue-100 bg-blue-50 p-3">
          <a :href="gradingAttempt.submissionFileUrl" target="_blank" rel="noopener" class="text-xs font-semibold text-blue-700 hover:underline">
            📎 {{ gradingAttempt.submissionFileName || t('elearning.submissionFile') }}
          </a>
        </div>

        <div class="mt-4 space-y-3">
          <div v-for="question in gradingAttempt.questions" :key="question.questionId" class="rounded-xl border border-gray-100 p-3">
            <p class="text-sm font-semibold text-gray-800">{{ question.prompt }}</p>
            <p class="mt-0.5 text-[11px] uppercase tracking-wide text-gray-400">
              {{ typeLabel(question) }} · {{ question.points }} {{ t('elearning.pointsShort') }}
            </p>
            <p v-if="question.formulaNote" class="mt-1 whitespace-pre-line text-xs text-blue-700">
              {{ t('elearning.formula') }}: {{ question.formulaNote }}
            </p>

            <template v-if="questionType(question) === 'long_answer'">
              <p class="mt-2 text-xs font-semibold text-gray-600">{{ t('elearning.answerText') }}</p>
              <p class="mt-1 whitespace-pre-line rounded-lg bg-gray-50 p-2 text-xs text-gray-700">
                {{ question.answerText || t('elearning.noAnswerText') }}
              </p>
              <p v-if="question.expectedAnswer" class="mt-1 text-xs text-emerald-700">
                {{ t('elearning.expectedAnswer') }}: {{ question.expectedAnswer }}
              </p>
              <label class="mt-2 block text-xs text-gray-600">
                {{ t('elearning.points') }}
                <input
                  v-model.number="gradeValues[question.questionId]"
                  type="number"
                  min="0"
                  :max="question.points"
                  class="form-input mt-1 w-28"
                />
              </label>
              <p class="mt-1 text-[11px] text-gray-400">
                {{ t('elearning.maxPoints', { points: question.points }) }}
              </p>
            </template>
            <template v-else>
              <ul class="mt-2 space-y-1 text-xs text-gray-600">
                <li v-for="option in question.options" :key="option.id">
                  <span v-if="option.isCorrect" class="font-semibold text-emerald-700">✓ </span>
                  <span v-if="isSelected(question, option.id)" class="font-semibold text-indigo-600">● </span>
                  {{ option.label }}
                </li>
              </ul>
              <label class="mt-2 block text-xs text-gray-600">
                {{ t('elearning.points') }}
                <input
                  v-model.number="gradeValues[question.questionId]"
                  type="number"
                  :min="-question.points"
                  :max="question.points"
                  class="form-input mt-1 w-28"
                />
              </label>
              <p class="mt-1 text-[11px] text-gray-400">
                {{ t('elearning.deductionHint', { points: question.points }) }}
              </p>
            </template>
          </div>
        </div>

        <div class="mt-4 flex justify-end gap-2 border-t border-gray-100 pt-3">
          <button class="btn btn-outline" @click="gradingAttempt = null">{{ t('elearning.cancel') }}</button>
          <button class="btn-primary btn" :disabled="savingGrades" @click="saveGrades">
            {{ savingGrades ? t('common.processing') : t('elearning.gradeAnswers') }}
          </button>
        </div>
      </div>
    </div>

    <ActionDialog v-bind="actionDialog" @confirm="confirmAction" @cancel="closeActionDialog" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'

import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import { t } from '../i18n'
import { getApiErrorMessage } from '../services/api'
import { preferences, setPreference } from '../utils/preferences'
import {
  attachQuestions,
  getCourses,
  createAssessment,
  createQuestion,
  detachQuestion,
  getAssessment,
  getAssessmentAssignments,
  getAssessments,
  getAttempt,
  getAttempts,
  getQuestions,
  gradeAttemptAnswer,
  finalizeAttempt,
  removeAssessment,
  removeQuestion,
  setAssessmentAssignments,
  updateAssessment,
  updateQuestion,
  uploadDocument,
} from '../services/elearningService'
import { getStudents } from '../services/studentService'

const {
  actionDialog,
  askAction,
  notifySuccess,
  notifyError,
  confirmAction,
  closeActionDialog,
} = useActionDialog()

const assessmentKinds = ['quiz', 'exam', 'assignment']
const courses = ref([])
const questions = ref([])
const questionPage = ref(1)
const questionPageSize = 10
const questionTotalPages = computed(() =>
  Math.max(1, Math.ceil(questions.value.length / questionPageSize)),
)
const pagedQuestions = computed(() => {
  const start = (questionPage.value - 1) * questionPageSize
  return questions.value.slice(start, start + questionPageSize)
})
const goQuestionPage = (delta) => {
  questionPage.value = Math.min(
    questionTotalPages.value,
    Math.max(1, questionPage.value + delta),
  )
}
watch(questions, () => {
  if (questionPage.value > questionTotalPages.value) questionPage.value = questionTotalPages.value
  if (questionPage.value < 1) questionPage.value = 1
})
const assessments = ref([])
const activeKind = ref('quiz')
const attempts = ref([])
const selectedCourseId = ref(null)
const selectedAssessment = ref(null)
const selectedQuestionIds = ref([])
const loading = ref(false)
const saving = ref(false)
const error = ref('')

const showQuestionModal = ref(false)
const editingQuestionId = ref(null)
const emptyQuestionForm = () => ({
  type: 'single_choice',
  prompt: '',
  points: 1,
  explanation: '',
  expected_answer: '',
  formula_note: '',
  options: [
    { label: '', is_correct: true },
    { label: '', is_correct: false },
  ],
})
const questionForm = ref(emptyQuestionForm())

const showAssessmentModal = ref(false)
const editingAssessmentId = ref(null)
const emptyAssessmentForm = () => ({
  course_id: null,
  kind: 'quiz',
  title: '',
  description: '',
  starts_at: '',
  ends_at: '',
  open_days: null,
  duration_minutes: null,
  passing_score: null,
  max_attempts: null,
  is_published: true,
  randomize_questions: false,
  show_score: true,
  attachment_url: '',
  attachment_name: '',
})
const assessmentForm = ref(emptyAssessmentForm())

const showAssignModal = ref(false)
const assigningAssessment = ref(null)
const assignCourseIds = ref([])
const assignStudentIds = ref([])
const assignStudents = ref([])
const assigning = ref(false)

const attachmentInput = ref(null)
const uploadingAttachment = ref(false)

const gradingAttempt = ref(null)
const gradeValues = ref({})
const savingGrades = ref(false)
const exportingScores = ref(false)

const asArray = (data) => (Array.isArray(data) ? data : [])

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

const isAssignmentKind = (item) => item?.kind === 'assignment'
const kindLabel = (kind) =>
  t(`elearning.${kind === 'assignment' ? 'assignment' : kind === 'exam' ? 'exam' : 'quiz'}`)
const countForKind = (kind) =>
  assessments.value.filter((item) => (item.kind || 'quiz') === kind).length
const visibleAssessments = computed(() =>
  assessments.value.filter((item) => (item.kind || 'quiz') === activeKind.value),
)

const questionType = (question) => question.type || 'single_choice'
const typeLabel = (question) =>
  t(`elearning.${TYPE_LABELS[questionType(question)] || 'singleChoice'}`)
const statusLabel = (status) =>
  t(`elearning.${STATUS_LABELS[status] || 'submitted'}`)

const attemptStatusClass = (status) => {
  if (status === 'graded') return 'badge-green'
  if (status === 'submitted') return 'badge-amber'
  return 'badge-gray'
}

const isSelected = (question, optionId) =>
  questionType(question) === 'multiple_choice'
    ? (question.selectedOptionIds || []).includes(optionId)
    : question.selectedOptionId === optionId

const availableQuestions = computed(() => {
  const attached = new Set(
    (selectedAssessment.value?.questions || []).map((item) => item.questionId),
  )
  return questions.value.filter((question) => !attached.has(question.id))
})

const questionHint = computed(() => {
  if (questionForm.value.type === 'long_answer') return t('elearning.longAnswerHint')
  if (questionForm.value.type === 'multiple_choice') return t('elearning.multipleCorrectHint')
  return t('elearning.oneCorrectHint')
})

const correctLabel = (question) => {
  if (questionType(question) === 'multiple_choice') {
    const labels = (question.options || [])
      .filter((option) => option.is_correct)
      .map((option) => option.label)
    return labels.length > 0 ? labels.join(', ') : '—'
  }
  return question.options.find((option) => option.is_correct)?.label || '—'
}

const toInputDate = (value) => {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (part) => String(part).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const toIsoDate = (value) =>
  value ? new Date(value).toISOString() : null
const formatExamDate = (value) => {
  if (!value) return '—'
  const s = String(value).slice(0, 10)
  const d = new Date(`${s}T00:00:00`)
  if (Number.isNaN(d.getTime())) return s
  return d.toLocaleDateString()
}
const formatDateTime = (value) => {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleString()
}
const showsScore = (item) => item?.showScore ?? item?.show_score ?? true
const optionalNumber = (value) =>
  value === '' || value === null || value === undefined ? null : Number(value)

const loadCourseData = async () => {
  if (!selectedCourseId.value) {
    questions.value = []
    assessments.value = []
    return
  }

  try {
    loading.value = true
    const [questionResult, assessmentResult] = await Promise.all([
      getQuestions(selectedCourseId.value),
      getAssessments(selectedCourseId.value),
    ])
    questions.value = asArray(questionResult.data)
    assessments.value = asArray(assessmentResult.data)
    error.value = ''
  } catch (err) {
    error.value = getApiErrorMessage(err, t('elearning.assessmentLoadError'))
  } finally {
    loading.value = false
  }
}

// Keep the chosen course across refreshes, and load its data whenever the
// teacher changes it. Without this the page looked empty after a reload even
// though the assessments were saved in the database.
watch(selectedCourseId, (courseId) => {
  setPreference('selected_course_id', courseId || null)
  questionPage.value = 1
  loadCourseData()
})

const setCorrect = (index) => {
  questionForm.value.options = questionForm.value.options.map((option, i) => ({
    ...option,
    is_correct: i === index,
  }))
}

const toggleCorrect = (index) => {
  questionForm.value.options = questionForm.value.options.map((option, i) =>
    i === index ? { ...option, is_correct: !option.is_correct } : option,
  )
}

const toggleCorrectFlag = (index) => {
  if (questionForm.value.type === 'multiple_choice') toggleCorrect(index)
  else setCorrect(index)
}

const openQuestionModal = (question = null) => {
  editingQuestionId.value = question?.id || null
  questionForm.value = question
    ? {
        type: questionType(question),
        prompt: question.prompt,
        points: question.points,
        explanation: question.explanation || '',
        expected_answer: question.expected_answer || '',
        formula_note: question.formula_note || '',
        options: question.options.map((option) => ({
          label: option.label,
          is_correct: option.is_correct,
        })),
      }
    : emptyQuestionForm()
  showQuestionModal.value = true
}

const saveQuestion = async () => {
  if (!selectedCourseId.value || !questionForm.value.prompt.trim()) return

  const type = questionForm.value.type || 'single_choice'
  if (type === 'long_answer') {
    if (!questionForm.value.expected_answer.trim()) {
      error.value = t('elearning.longAnswerHint')
      return
    }
  } else {
    const correctCount = questionForm.value.options.filter(
      (option) => option.is_correct,
    ).length
    if (type === 'single_choice' && correctCount !== 1) {
      error.value = t('elearning.oneCorrectHint')
      return
    }
    if (
      type === 'multiple_choice' &&
      (correctCount < 1 || correctCount === questionForm.value.options.length)
    ) {
      error.value = t('elearning.multipleCorrectHint')
      return
    }
  }

  const payload = {
    course_id: selectedCourseId.value,
    type,
    prompt: questionForm.value.prompt.trim(),
    explanation: questionForm.value.explanation.trim() || null,
    formula_note: questionForm.value.formula_note.trim() || null,
    points: Number(questionForm.value.points) || 1,
  }
  if (type === 'long_answer') {
    payload.expected_answer = questionForm.value.expected_answer.trim()
  } else {
    payload.options = questionForm.value.options.map((option, index) => ({
      label: option.label.trim(),
      is_correct: option.is_correct,
      sort_order: index,
    }))
  }

  try {
    saving.value = true
    if (editingQuestionId.value) {
      await updateQuestion(editingQuestionId.value, payload)
    } else {
      await createQuestion(payload)
    }
    showQuestionModal.value = false
    await loadCourseData()
    notifySuccess(t('elearning.saved'), t('common.successTitle'))
  } catch (err) {
    error.value = getApiErrorMessage(err, t('elearning.questionSaveError'))
    notifyError(error.value, t('common.errorTitle'))
  } finally {
    saving.value = false
  }
}

const deleteQuestion = (question) => {
  askAction({
    title: t('elearning.deleteQuestion'),
    message: question.prompt,
    variant: 'danger',
    confirmText: t('common.delete'),
    onConfirm: async () => {
      try {
        await removeQuestion(question.id)
        await loadCourseData()
        notifySuccess(t('elearning.deleted'), t('common.successTitle'))
      } catch (err) {
        notifyError(getApiErrorMessage(err, t('elearning.questionSaveError')), t('common.errorTitle'))
      }
    },
  })
}

const openAssessmentModal = (item = null, kind = null) => {
  editingAssessmentId.value = item?.id || null
  assessmentForm.value = item
    ? {
        course_id: selectedCourseId.value,
        kind: item.kind,
        title: item.title,
        description: item.description || '',
        starts_at: toInputDate(item.starts_at || item.startsAt),
        ends_at: toInputDate(item.ends_at || item.endsAt),
        open_days: item.open_days || null,
        duration_minutes: item.duration_minutes,
        passing_score: item.passing_score,
        max_attempts: item.max_attempts,
        is_published: item.is_published,
        randomize_questions: Boolean(item.randomizeQuestions ?? item.randomize_questions),
        show_score: item.showScore ?? item.show_score ?? true,
        attachment_url: item.attachment_url || item.attachmentUrl || '',
        attachment_name: item.attachment_name || item.attachmentName || '',
      }
    : {
        ...emptyAssessmentForm(),
        kind: kind || activeKind.value,
        course_id: selectedCourseId.value,
      }
  showAssessmentModal.value = true
}

const saveAssessment = async () => {
  if (!assessmentForm.value.course_id || !assessmentForm.value.title.trim()) return

  const payload = {
    course_id: Number(assessmentForm.value.course_id),
    kind: assessmentForm.value.kind,
    title: assessmentForm.value.title.trim(),
    description: assessmentForm.value.description.trim() || null,
    starts_at: toIsoDate(assessmentForm.value.starts_at),
    ends_at: toIsoDate(assessmentForm.value.ends_at),
    open_days: optionalNumber(assessmentForm.value.open_days),
    duration_minutes: optionalNumber(assessmentForm.value.duration_minutes),
    passing_score: optionalNumber(assessmentForm.value.passing_score),
    max_attempts: optionalNumber(assessmentForm.value.max_attempts),
    is_published: Boolean(assessmentForm.value.is_published),
    randomize_questions: Boolean(assessmentForm.value.randomize_questions),
    show_score: Boolean(assessmentForm.value.show_score),
    attachment_url: assessmentForm.value.attachment_url || null,
    attachment_name: assessmentForm.value.attachment_name || null,
  }

  try {
    saving.value = true
    if (editingAssessmentId.value) {
      await updateAssessment(editingAssessmentId.value, payload)
    } else {
      await createAssessment(payload)
    }
    showAssessmentModal.value = false
    // Show the tab the item was saved under so it does not seem to disappear.
    activeKind.value = payload.kind
    // The course can be changed inside the form. Follow it so the saved
    // assessment is visible immediately instead of seeming to disappear.
    if (selectedCourseId.value !== payload.course_id) {
      selectedCourseId.value = payload.course_id
    } else {
      await loadCourseData()
    }
    notifySuccess(t('elearning.saved'), t('common.successTitle'))
  } catch (err) {
    error.value = getApiErrorMessage(err, t('elearning.assessmentSaveError'))
    notifyError(error.value, t('common.errorTitle'))
  } finally {
    saving.value = false
  }
}

const onAttachmentChange = async (event) => {
  const file = event?.target?.files?.[0]
  if (!file) return
  try {
    uploadingAttachment.value = true
    const { data } = await uploadDocument(file)
    assessmentForm.value.attachment_url = data.url
    assessmentForm.value.attachment_name = data.name || file.name
  } catch (err) {
    notifyError(getApiErrorMessage(err, t('elearning.attachmentUploadError')), t('common.errorTitle'))
  } finally {
    uploadingAttachment.value = false
    if (attachmentInput.value) attachmentInput.value.value = ''
  }
}

const clearAttachment = () => {
  assessmentForm.value.attachment_url = ''
  assessmentForm.value.attachment_name = ''
  if (attachmentInput.value) attachmentInput.value.value = ''
}

const openAssignModal = async (item) => {
  assigningAssessment.value = item
  assignCourseIds.value = asArray(item.assignedCourseIds)
  assignStudentIds.value = asArray(item.assignedStudentIds || item.assigned_student_ids)
  showAssignModal.value = true

  try {
    if (isAssignmentKind(item)) {
      const course = courses.value.find((c) => c.id === (item.course_id ?? item.courseId ?? selectedCourseId.value))
      const params = {}
      if (course?.class_id) params.class_id = course.class_id
      const [studentsRes, assignRes] = await Promise.all([
        getStudents(params),
        getAssessmentAssignments(item.id),
      ])
      const allStudents = asArray(studentsRes.data)
      // If course is class-specific, filter to that class; otherwise show all.
      assignStudents.value = course?.class_id
        ? allStudents.filter((s) => Number(s.class_id) === Number(course.class_id))
        : allStudents
      assignStudentIds.value = asArray(assignRes.data.studentIds)
    } else {
      assignStudents.value = []
      const { data } = await getAssessmentAssignments(item.id)
      assignCourseIds.value = asArray(data.courseIds)
    }
  } catch (err) {
    notifyError(
      getApiErrorMessage(err, t('elearning.assignError')),
      t('common.errorTitle'),
    )
  }
}

const saveAssignments = async () => {
  if (!assigningAssessment.value) return

  try {
    assigning.value = true
    const isAssignment = isAssignmentKind(assigningAssessment.value)
    await setAssessmentAssignments(
      assigningAssessment.value.id,
      isAssignment
        ? { student_ids: assignStudentIds.value.map(Number) }
        : { course_ids: assignCourseIds.value.map(Number) },
    )
    showAssignModal.value = false
    await loadCourseData()
    notifySuccess(t('elearning.assignSaved'), t('common.successTitle'))
  } catch (err) {
    notifyError(
      getApiErrorMessage(err, t('elearning.assignError')),
      t('common.errorTitle'),
    )
  } finally {
    assigning.value = false
  }
}

const togglePublish = async (item) => {
  try {
    await updateAssessment(item.id, { is_published: !item.is_published })
    await loadCourseData()
    notifySuccess(t('elearning.saved'), t('common.successTitle'))
  } catch (err) {
    notifyError(
      getApiErrorMessage(err, t('elearning.assessmentSaveError')),
      t('common.errorTitle'),
    )
  }
}

const deleteAssessment = (item) => {
  askAction({
    title: t('elearning.deleteAssessment'),
    message: item.title,
    variant: 'danger',
    confirmText: t('common.delete'),
    onConfirm: async () => {
      try {
        await removeAssessment(item.id)
        if (selectedAssessment.value?.id === item.id) selectedAssessment.value = null
        await loadCourseData()
        notifySuccess(t('elearning.deleted'), t('common.successTitle'))
      } catch (err) {
        notifyError(getApiErrorMessage(err, t('elearning.assessmentSaveError')), t('common.errorTitle'))
      }
    },
  })
}

const loadDetail = async (item) => {
  const [detailResult, attemptsResult] = await Promise.all([
    getAssessment(item.id),
    getAttempts(item.id),
  ])
  selectedAssessment.value = detailResult.data
  attempts.value = asArray(attemptsResult.data)
  selectedQuestionIds.value = []
}

const openDetail = async (item) => {
  try {
    await loadDetail(item)
  } catch (err) {
    notifyError(getApiErrorMessage(err, t('elearning.assessmentLoadError')), t('common.errorTitle'))
  }
}

const attachSelected = async () => {
  try {
    saving.value = true
    await attachQuestions(selectedAssessment.value.id, selectedQuestionIds.value)
    await loadDetail({ id: selectedAssessment.value.id })
    notifySuccess(t('elearning.saved'), t('common.successTitle'))
  } catch (err) {
    notifyError(getApiErrorMessage(err, t('elearning.attachError')), t('common.errorTitle'))
  } finally {
    saving.value = false
  }
}

const detach = async (question) => {
  try {
    await detachQuestion(selectedAssessment.value.id, question.questionId)
    await loadDetail({ id: selectedAssessment.value.id })
    notifySuccess(t('elearning.saved'), t('common.successTitle'))
  } catch (err) {
    notifyError(getApiErrorMessage(err, t('elearning.attachError')), t('common.errorTitle'))
  }
}

const reviewAttempt = async (attempt) => {
  try {
    const { data } = await getAttempt(attempt.id)
    gradingAttempt.value = data
    gradeValues.value = Object.fromEntries(
      data.questions.map((question) => [
        question.questionId,
        question.pointsEarned ?? 0,
      ]),
    )
  } catch (err) {
    notifyError(getApiErrorMessage(err, t('elearning.assessmentLoadError')), t('common.errorTitle'))
  }
}

const saveGrades = async () => {
  if (!gradingAttempt.value) return

  try {
    savingGrades.value = true
    // Save every answer so the teacher can both grade long answers and adjust
    // (including deduct points from) auto-graded choice answers. Grade one at a
    // time so each request sees the previously saved result, then finalize to
    // release the attempt to the student.
    for (const question of gradingAttempt.value.questions) {
      await gradeAttemptAnswer(
        gradingAttempt.value.id,
        question.questionId,
        Number(gradeValues.value[question.questionId]) || 0,
      )
    }
    const { data } = await finalizeAttempt(gradingAttempt.value.id)
    gradingAttempt.value = data
    await loadDetail({ id: selectedAssessment.value.id })
    notifySuccess(t('elearning.saved'), t('common.successTitle'))
  } catch (err) {
    notifyError(getApiErrorMessage(err, t('elearning.gradeError')), t('common.errorTitle'))
  } finally {
    savingGrades.value = false
  }
}

const exportScores = async () => {
  if (!selectedAssessment.value) return

  const finished = attempts.value.filter(
    (attempt) => attempt.status !== 'in_progress',
  )
  if (finished.length === 0) {
    notifyError(t('elearning.exportScoresEmpty'), t('common.errorTitle'))
    return
  }

  try {
    exportingScores.value = true
    const XLSX = await import('xlsx')
    const rows = finished.map((attempt) => ({
      [t('elearning.student')]: attempt.student_code || attempt.student_name || `#${attempt.student_id}`,
      [t('elearning.studentName')]: attempt.student_name || '',
      [t('elearning.attemptColumn')]: attempt.attempt_number,
      [t('elearning.status')]: statusLabel(attempt.status),
      [t('elearning.score')]: attempt.score ?? '',
      [t('elearning.maxScore')]: attempt.max_score ?? '',
      [t('elearning.percentage')]:
        attempt.max_score && attempt.score !== null
          ? Math.round((attempt.score / attempt.max_score) * 100)
          : '',
      [t('elearning.submittedAt')]: attempt.submitted_at ? formatDateTime(attempt.submitted_at) : '',
    }))

    const sheet = XLSX.utils.json_to_sheet(rows)
    sheet['!cols'] = [
      { wch: 18 },
      { wch: 24 },
      { wch: 10 },
      { wch: 14 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 20 },
    ]

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, sheet, 'Scores')
    const titleSlug =
      String(selectedAssessment.value.title || 'scores')
        .replace(/[:\\/?*[\]]/g, '-')
        .slice(0, 40) || 'scores'
    const date = new Date().toISOString().split('T')[0]
    XLSX.writeFile(workbook, `scores_${titleSlug}_${date}.xlsx`)
    notifySuccess(
      t('elearning.exportScoresSuccess', { count: rows.length }),
      t('common.successTitle'),
    )
  } catch (err) {
    notifyError(
      getApiErrorMessage(err, t('elearning.exportScoresFailed')),
      t('common.errorTitle'),
    )
  } finally {
    exportingScores.value = false
  }
}

onMounted(async () => {
  try {
    const { data } = await getCourses()
    courses.value = asArray(data)

    const savedId = preferences.selected_course_id
    const restored = courses.value.find((course) => course.id === savedId)
    selectedCourseId.value = restored?.id ?? courses.value[0]?.id ?? null
  } catch (err) {
    error.value = getApiErrorMessage(err, t('elearning.assessmentLoadError'))
  }
})
</script>

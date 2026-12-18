<template>
  <div class="space-y-5">
    <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="flex items-start gap-3">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <QuestionMarkCircleIcon class="h-5 w-5" />
        </div>
        <div>
          <h2 class="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
            {{ t('helpHub.title') }}
          </h2>
          <p class="mt-0.5 text-xs text-gray-500 md:text-sm">
            {{ t('helpHub.subtitle') }}
          </p>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-2 self-start">
        <button
          v-if="canModerate"
          type="button"
          class="btn btn-outline btn-sm"
          @click="openReportsModal"
        >
          <ShieldExclamationIcon class="h-4 w-4" />
          {{ t('helpHub.moderation') }}
          <span v-if="pendingReportCount" class="badge badge-red text-[10px]">
            {{ pendingReportCount }}
          </span>
        </button>

        <div class="relative">
          <button
            type="button"
            class="relative rounded-xl border border-gray-200 bg-white p-2 text-gray-500 transition hover:border-indigo-200 hover:text-indigo-600"
            :aria-label="t('helpHub.notifications')"
            @click="toggleNotifications"
          >
            <BellIcon class="h-5 w-5" />
            <span
              v-if="unreadCount"
              class="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white"
            >
              {{ unreadCount > 9 ? '9+' : unreadCount }}
            </span>
          </button>

          <div
            v-if="notificationsOpen"
            class="fixed inset-0 z-40"
            @click="notificationsOpen = false"
          ></div>
          <div
            v-if="notificationsOpen"
            class="absolute right-0 top-12 z-50 w-[min(20rem,calc(100vw-1.5rem))] max-h-[70vh] overflow-y-auto rounded-2xl border border-gray-100 bg-white p-2 shadow-xl sm:w-80"
          >
            <div class="flex items-center justify-between px-2 py-1.5">
              <span class="text-xs font-bold text-gray-900">
                {{ t('helpHub.notifications') }}
              </span>
              <button
                v-if="unreadCount"
                type="button"
                class="text-[11px] font-semibold text-indigo-600 hover:underline"
                @click="markAllRead"
              >
                {{ t('helpHub.markAllRead') }}
              </button>
            </div>

            <p
              v-if="notifications.length === 0"
              class="px-2 py-4 text-center text-xs text-gray-500"
            >
              {{ t('helpHub.noNotifications') }}
            </p>
            <ul v-else class="max-h-80 overflow-y-auto">
              <li v-for="notification in notifications" :key="notification.id">
                <button
                  type="button"
                  class="w-full rounded-xl px-2 py-2 text-left transition hover:bg-gray-50"
                  :class="{ 'bg-indigo-50/60': !notification.is_read }"
                  @click="openNotification(notification)"
                >
                  <p class="text-xs text-gray-700">
                    <span class="font-semibold">
                      {{ notification.actor?.name || t('helpHub.someone') }}
                    </span>
                    {{ notificationText(notification) }}
                  </p>
                  <p
                    v-if="notification.question_title"
                    class="mt-0.5 line-clamp-1 text-[11px] text-gray-500"
                  >
                    {{ notification.question_title }}
                  </p>
                  <p class="mt-0.5 text-[10px] text-gray-400">
                    {{ timeAgo(notification.created_at) }}
                  </p>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <button
          v-if="canAsk"
          type="button"
          class="btn btn-primary btn-sm"
          @click="openAsk"
        >
          <PlusIcon class="h-4 w-4" />
          {{ t('helpHub.askQuestion') }}
        </button>
      </div>
    </header>

    <section class="card card-shadow p-3 md:p-4">
      <form class="flex flex-col gap-2 sm:flex-row" @submit.prevent="loadQuestions">
        <div class="relative flex-1">
          <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            v-model="filters.search"
            type="search"
            class="filter-input w-full pl-9"
            :placeholder="t('helpHub.searchPlaceholder')"
          />
        </div>
        <select v-model="filters.subject_id" class="filter-select sm:w-52">
          <option value="">{{ t('helpHub.allSubjects') }}</option>
          <option
            v-for="subject in subjects"
            :key="subject.id"
            :value="subject.id"
          >
            {{ subject.emoji ? `${subject.emoji} ` : '' }}{{ subject.name }} ({{ subject.question_count }})
          </option>
        </select>
        <select v-model="filters.sort" class="filter-select sm:w-44">
          <option value="recent">{{ t('helpHub.sortRecent') }}</option>
          <option value="top">{{ t('helpHub.sortTop') }}</option>
          <option value="oldest">{{ t('helpHub.sortOldest') }}</option>
        </select>
      </form>

      <div class="mt-3 inline-flex w-full gap-1 rounded-xl bg-gray-100 p-1 sm:w-auto">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          class="flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:flex-none"
          :class="activeTab === tab.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>
    </section>

    <div
      v-if="error"
      class="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700"
    >
      <span class="flex-1">{{ error }}</span>
      <button type="button" class="font-semibold underline" @click="loadQuestions">
        {{ t('helpHub.retry') }}
      </button>
    </div>

    <div
      v-if="loading"
      class="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700"
    >
      {{ t('helpHub.loading') }}
    </div>

    <div
      v-else-if="questions.length === 0"
      class="card card-shadow p-8 text-center text-sm text-gray-500"
    >
      {{ hasActiveFilters ? t('helpHub.emptyFiltered') : t('helpHub.empty') }}
    </div>

    <div v-else class="space-y-3">
      <article
        v-for="question in questions"
        :key="question.id"
        class="card card-shadow cursor-pointer p-4 transition hover:border-indigo-200"
        :class="{ 'opacity-60': question.is_hidden }"
        @click="openQuestion(question)"
      >
        <div class="flex items-start gap-3">
          <button
            type="button"
            class="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-xl border text-xs font-bold transition"
            :class="question.has_voted
              ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
              : 'border-gray-200 bg-white text-gray-500 hover:border-indigo-200 hover:text-indigo-600'"
            :disabled="!question.can_vote"
            :aria-label="t('helpHub.vote')"
            @click.stop="toggleQuestionVote(question)"
          >
            <ChevronUpIcon class="h-4 w-4" />
            {{ question.vote_count }}
          </button>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="badge badge-gray">
                {{ question.subject_emoji ? `${question.subject_emoji} ` : '' }}{{ question.subject_name || t('helpHub.unknownSubject') }}
              </span>
              <span class="badge" :class="statusClass(question.status)">
                {{ statusLabel(question.status) }}
              </span>
              <span v-if="question.is_hidden" class="badge badge-red">
                {{ t('helpHub.hidden') }}
              </span>
              <span v-if="question.is_mine" class="badge badge-indigo">
                {{ t('helpHub.mine') }}
              </span>
            </div>
            <h3 class="mt-2 text-base font-semibold text-gray-900">
              {{ question.title }}
            </h3>
            <p class="mt-1 line-clamp-2 text-sm text-gray-500">
              {{ question.body }}
            </p>

            <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <span class="inline-flex items-center gap-1.5">
                <span class="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">
                  {{ initials(question.author.name) }}
                </span>
                {{ question.author.name }}
              </span>
              <span v-if="question.class_name">· {{ question.class_name }}</span>
              <span>· {{ timeAgo(question.last_activity_at) }}</span>
              <span>· {{ t('helpHub.answerCount', { count: question.answer_count }) }}</span>
            </div>
          </div>

          <div class="shrink-0 text-right">
            <div class="text-lg font-bold text-indigo-600">
              {{ question.answer_count }}
            </div>
            <div class="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
              {{ t('helpHub.answersShort') }}
            </div>
          </div>
        </div>
      </article>
    </div>

    <Teleport to="body">
      <div
        v-if="detailOpen"
        class="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm md:p-6"
        role="dialog"
        aria-modal="true"
        @click.self="closeDetail"
      >
        <div class="my-4 w-full max-w-3xl rounded-2xl bg-white shadow-2xl md:my-8">
          <div v-if="detailLoading" class="p-8 text-center text-sm text-gray-500">
            {{ t('helpHub.loadingQuestion') }}
          </div>

          <div v-else-if="!selectedQuestion" class="p-8 text-center">
            <p class="text-sm text-gray-500">{{ t('helpHub.questionUnavailable') }}</p>
            <button type="button" class="btn btn-outline btn-sm mt-4" @click="closeDetail">
              {{ t('helpHub.close') }}
            </button>
          </div>

          <template v-else>
            <div class="flex items-start justify-between gap-3 border-b border-gray-100 p-4 md:p-5">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="badge badge-gray">
                    {{ selectedQuestion.subject_emoji ? `${selectedQuestion.subject_emoji} ` : '' }}{{ selectedQuestion.subject_name || t('helpHub.unknownSubject') }}
                  </span>
                  <span class="badge" :class="statusClass(selectedQuestion.status)">
                    {{ statusLabel(selectedQuestion.status) }}
                  </span>
                  <span v-if="selectedQuestion.is_hidden" class="badge badge-red">
                    {{ t('helpHub.hidden') }}
                  </span>
                </div>
                <h3 class="mt-2 text-lg font-bold text-gray-900 md:text-xl">
                  {{ selectedQuestion.title }}
                </h3>
                <p class="mt-1 text-xs text-gray-500">
                  {{ selectedQuestion.author.name }}
                  <span v-if="selectedQuestion.class_name">· {{ selectedQuestion.class_name }}</span>
                  · {{ timeAgo(selectedQuestion.created_at) }}
                </p>
              </div>
              <button
                type="button"
                class="shrink-0 rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                :aria-label="t('helpHub.close')"
                @click="closeDetail"
              >
                <XMarkIcon class="h-5 w-5" />
              </button>
            </div>

            <div class="space-y-5 p-4 md:p-5">
              <p class="whitespace-pre-line text-sm leading-6 text-gray-700">
                {{ selectedQuestion.body }}
              </p>

              <div class="flex flex-wrap items-center gap-2">
                <button
                  v-if="selectedQuestion.can_vote"
                  type="button"
                  class="btn btn-outline btn-sm"
                  :class="{ 'text-indigo-600': selectedQuestion.has_voted }"
                  :aria-label="t('helpHub.vote')"
                  @click="toggleQuestionVote(selectedQuestion)"
                >
                  <ChevronUpIcon class="h-4 w-4" />
                  {{ selectedQuestion.vote_count }}
                </button>
                <button
                  v-if="selectedQuestion.can_moderate"
                  type="button"
                  class="btn btn-outline btn-sm"
                  @click="toggleQuestionVisibility(selectedQuestion)"
                >
                  {{ selectedQuestion.is_hidden ? t('helpHub.unhide') : t('helpHub.hide') }}
                </button>
                <button
                  v-if="selectedQuestion.can_report"
                  type="button"
                  class="btn btn-ghost btn-sm text-gray-500"
                  @click="openReportModal('question', selectedQuestion)"
                >
                  <FlagIcon class="h-4 w-4" />
                  {{ t('helpHub.report') }}
                </button>
                <button
                  v-if="selectedQuestion.can_delete"
                  type="button"
                  class="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                  @click="deleteQuestion(selectedQuestion)"
                >
                  <TrashIcon class="h-4 w-4" />
                  {{ t('helpHub.deleteQuestion') }}
                </button>
              </div>

              <section class="border-t border-gray-100 pt-4">
                <h4 class="text-sm font-bold text-gray-900">
                  {{ t('helpHub.answers') }} ({{ selectedQuestion.answers.length }})
                </h4>

                <p
                  v-if="selectedQuestion.answers.length === 0"
                  class="mt-3 rounded-xl border border-dashed border-gray-200 bg-gray-50 p-4 text-xs text-gray-500"
                >
                  {{ t('helpHub.noAnswers') }}
                </p>

                <div v-else class="mt-3 space-y-3">
                  <article
                    v-for="answer in selectedQuestion.answers"
                    :key="answer.id"
                    class="rounded-xl border p-3"
                    :class="answer.is_accepted ? 'border-emerald-200 bg-emerald-50/40' : 'border-gray-100 bg-gray-50/40'"
                  >
                    <div class="flex items-start justify-between gap-3">
                      <div class="flex min-w-0 items-center gap-2">
                        <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">
                          {{ initials(answer.author.name) }}
                        </span>
                        <div class="min-w-0">
                          <p class="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-gray-800">
                            {{ answer.author.name }}
                            <span v-if="answer.author.role !== 'student'" class="badge badge-purple text-[10px]">
                              {{ roleLabel(answer.author.role) }}
                            </span>
                            <span v-if="answer.is_accepted" class="badge badge-green text-[10px]">
                              {{ t('helpHub.accepted') }}
                            </span>
                            <span v-if="answer.is_verified" class="badge badge-teal text-[10px]">
                              {{ t('helpHub.verifiedByTeacher') }}
                            </span>
                            <span v-if="answer.is_hidden" class="badge badge-red text-[10px]">
                              {{ t('helpHub.hidden') }}
                            </span>
                          </p>
                          <p class="text-[10px] text-gray-400">
                            {{ timeAgo(answer.created_at) }}
                          </p>
                        </div>
                      </div>

                      <div class="flex shrink-0 flex-wrap justify-end gap-1.5">
                        <button
                          v-if="answer.can_vote"
                          type="button"
                          class="btn btn-ghost btn-sm"
                          :class="{ 'text-indigo-600': answer.has_voted }"
                          :aria-label="t('helpHub.vote')"
                          @click="toggleAnswerVote(answer)"
                        >
                          <ChevronUpIcon class="h-4 w-4" />
                          {{ answer.vote_count }}
                        </button>
                        <button
                          v-if="answer.can_accept"
                          type="button"
                          class="btn btn-outline btn-sm"
                          @click="acceptAnswer(answer)"
                        >
                          <CheckCircleIcon class="h-4 w-4" />
                          {{ t('helpHub.acceptAnswer') }}
                        </button>
                        <button
                          v-if="answer.can_verify"
                          type="button"
                          class="btn btn-outline btn-sm"
                          @click="toggleAnswerVerification(answer)"
                        >
                          <ShieldCheckIcon class="h-4 w-4" />
                          {{ answer.is_verified ? t('helpHub.unverify') : t('helpHub.verify') }}
                        </button>
                        <button
                          v-if="answer.can_moderate"
                          type="button"
                          class="btn btn-ghost btn-sm"
                          @click="toggleAnswerVisibility(answer)"
                        >
                          {{ answer.is_hidden ? t('helpHub.unhide') : t('helpHub.hide') }}
                        </button>
                        <button
                          v-if="answer.can_report"
                          type="button"
                          class="btn btn-ghost btn-sm text-gray-500"
                          :aria-label="t('helpHub.report')"
                          @click="openReportModal('answer', answer)"
                        >
                          <FlagIcon class="h-4 w-4" />
                        </button>
                        <button
                          v-if="answer.can_delete"
                          type="button"
                          class="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                          @click="deleteAnswer(answer)"
                        >
                          <TrashIcon class="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p class="mt-2 whitespace-pre-line text-sm leading-6 text-gray-700">
                      {{ answer.body }}
                    </p>
                  </article>
                </div>
              </section>

              <form
                v-if="selectedQuestion.can_answer"
                class="border-t border-gray-100 pt-4"
                @submit.prevent="submitAnswer"
              >
                <label class="form-label" for="help-hub-answer">
                  {{ t('helpHub.yourAnswer') }}
                </label>
                <textarea
                  id="help-hub-answer"
                  v-model="answerBody"
                  rows="3"
                  maxlength="5000"
                  class="form-input"
                  :placeholder="t('helpHub.answerPlaceholder')"
                ></textarea>
                <p v-if="answerError" class="mt-1 text-xs text-rose-600">
                  {{ answerError }}
                </p>
                <div class="mt-2 flex items-center justify-between gap-2">
                  <p class="text-[11px] text-gray-400">{{ t('helpHub.answerHint') }}</p>
                  <button
                    type="submit"
                    class="btn btn-primary btn-sm shrink-0"
                    :disabled="answerBusy || !answerBody.trim()"
                  >
                    {{ answerBusy ? t('helpHub.postingAnswer') : t('helpHub.postAnswer') }}
                  </button>
                </div>
              </form>
            </div>
          </template>
        </div>
      </div>
    </Teleport>

    <Teleport to="body">
      <div
        v-if="askOpen"
        class="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm md:p-6"
        role="dialog"
        aria-modal="true"
        @click.self="closeAsk"
      >
        <form
          class="my-4 w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl md:my-10"
          @submit.prevent="submitQuestion"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-lg font-bold text-gray-900">{{ t('helpHub.askTitle') }}</h3>
              <p class="mt-0.5 text-xs text-gray-500">{{ t('helpHub.askSubtitle') }}</p>
            </div>
            <button
              type="button"
              class="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
              :aria-label="t('helpHub.close')"
              @click="closeAsk"
            >
              <XMarkIcon class="h-5 w-5" />
            </button>
          </div>

          <label class="form-label mt-4" for="help-hub-subject">
            {{ t('helpHub.subject') }}
          </label>
          <select id="help-hub-subject" v-model="askForm.subject_id" class="form-input" required>
            <option value="" disabled>{{ t('helpHub.subjectPlaceholder') }}</option>
            <option v-for="subject in subjects" :key="subject.id" :value="subject.id">
              {{ subject.emoji ? `${subject.emoji} ` : '' }}{{ subject.name }}
            </option>
          </select>

          <label class="form-label mt-3" for="help-hub-title">
            {{ t('helpHub.questionTitle') }}
          </label>
          <input
            id="help-hub-title"
            v-model="askForm.title"
            type="text"
            maxlength="200"
            class="form-input"
            :placeholder="t('helpHub.questionTitlePlaceholder')"
            required
          />

          <label class="form-label mt-3" for="help-hub-body">
            {{ t('helpHub.questionBody') }}
          </label>
          <textarea
            id="help-hub-body"
            v-model="askForm.body"
            rows="5"
            maxlength="5000"
            class="form-input"
            :placeholder="t('helpHub.questionBodyPlaceholder')"
            required
          ></textarea>

          <p v-if="askError" class="mt-2 text-xs text-rose-600">{{ askError }}</p>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-outline btn-sm" @click="closeAsk">
              {{ t('helpHub.cancel') }}
            </button>
            <button type="submit" class="btn btn-primary btn-sm" :disabled="askBusy">
              {{ askBusy ? t('helpHub.posting') : t('helpHub.submitQuestion') }}
            </button>
          </div>
        </form>
      </div>
    </Teleport>

    <Teleport to="body">
      <div
        v-if="reportOpen"
        class="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm md:p-6"
        role="dialog"
        aria-modal="true"
        @click.self="closeReportModal"
      >
        <form
          class="my-4 w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl md:my-10"
          @submit.prevent="submitReport"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-lg font-bold text-gray-900">{{ t('helpHub.reportTitle') }}</h3>
              <p class="mt-0.5 text-xs text-gray-500">{{ t('helpHub.reportSubtitle') }}</p>
            </div>
            <button
              type="button"
              class="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
              :aria-label="t('helpHub.close')"
              @click="closeReportModal"
            >
              <XMarkIcon class="h-5 w-5" />
            </button>
          </div>

          <p
            v-if="reportTarget"
            class="mt-3 line-clamp-2 rounded-xl bg-gray-50 p-3 text-xs text-gray-600"
          >
            {{ reportTarget.preview }}
          </p>

          <label class="form-label mt-4" for="help-hub-report-reason">
            {{ t('helpHub.reportReason') }}
          </label>
          <select id="help-hub-report-reason" v-model="reportForm.reason" class="form-input">
            <option v-for="reason in reportReasons" :key="reason.value" :value="reason.value">
              {{ reason.label }}
            </option>
          </select>

          <label class="form-label mt-3" for="help-hub-report-details">
            {{ t('helpHub.reportDetails') }}
          </label>
          <textarea
            id="help-hub-report-details"
            v-model="reportForm.details"
            rows="3"
            maxlength="1000"
            class="form-input"
            :placeholder="t('helpHub.reportDetailsPlaceholder')"
          ></textarea>

          <p v-if="reportError" class="mt-2 text-xs text-rose-600">{{ reportError }}</p>

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" class="btn btn-outline btn-sm" @click="closeReportModal">
              {{ t('helpHub.cancel') }}
            </button>
            <button type="submit" class="btn btn-primary btn-sm" :disabled="reportBusy">
              {{ reportBusy ? t('helpHub.reportSending') : t('helpHub.reportSubmit') }}
            </button>
          </div>
        </form>
      </div>
    </Teleport>

    <Teleport to="body">
      <div
        v-if="reportsOpen"
        class="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm md:p-6"
        role="dialog"
        aria-modal="true"
        @click.self="closeReportsModal"
      >
        <div class="my-4 w-full max-w-3xl rounded-2xl bg-white shadow-2xl md:my-8">
          <div class="flex items-start justify-between gap-3 border-b border-gray-100 p-4 md:p-5">
            <div>
              <h3 class="text-lg font-bold text-gray-900">{{ t('helpHub.reportsTitle') }}</h3>
              <p class="mt-0.5 text-xs text-gray-500">{{ t('helpHub.reportsSubtitle') }}</p>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              <button type="button" class="btn btn-outline btn-sm" @click="loadReports">
                {{ t('helpHub.refresh') }}
              </button>
              <button
                type="button"
                class="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                :aria-label="t('helpHub.close')"
                @click="closeReportsModal"
              >
                <XMarkIcon class="h-5 w-5" />
              </button>
            </div>
          </div>

          <div class="p-4 md:p-5">
            <p
              v-if="reportsError"
              class="rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700"
            >
              {{ reportsError }}
            </p>

            <p
              v-else-if="reportsLoading"
              class="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700"
            >
              {{ t('helpHub.loading') }}
            </p>

            <p
              v-else-if="reports.length === 0"
              class="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-500"
            >
              {{ t('helpHub.reportsEmpty') }}
            </p>

            <div v-else class="space-y-3">
              <article
                v-for="report in reports"
                :key="report.id"
                class="rounded-xl border border-gray-100 p-3"
              >
                <div class="flex flex-wrap items-center gap-2">
                  <span class="badge badge-amber text-[10px]">
                    {{ reportReasonLabel(report.reason) }}
                  </span>
                  <span class="badge" :class="reportStatusClass(report.status)">
                    {{ reportStatusLabel(report.status) }}
                  </span>
                  <span class="text-[11px] text-gray-500">
                    {{ t('helpHub.reporter') }}: {{ report.reporter?.name || t('helpHub.someone') }}
                  </span>
                  <span class="text-[11px] text-gray-400">· {{ timeAgo(report.created_at) }}</span>
                </div>

                <p v-if="report.details" class="mt-2 text-xs text-gray-600">
                  {{ report.details }}
                </p>

                <div
                  v-if="report.target"
                  class="mt-2 rounded-lg bg-gray-50 p-2 text-xs text-gray-600"
                >
                  <p class="font-semibold text-gray-800">
                    {{ report.target.type === 'answer' ? report.target.question_title : report.target.title }}
                  </p>
                  <p class="mt-0.5 line-clamp-2">
                    {{ report.target.body }}
                  </p>
                  <p class="mt-1 text-[10px] text-gray-400">
                    {{ report.target.author_name }}
                    <span v-if="report.target.is_hidden"> · {{ t('helpHub.hidden') }}</span>
                  </p>
                </div>
                <p v-else class="mt-2 text-xs text-gray-400">
                  {{ t('helpHub.noTarget') }}
                </p>

                <div class="mt-3 flex flex-wrap justify-end gap-2">
                  <button
                    v-if="report.target"
                    type="button"
                    class="btn btn-ghost btn-sm"
                    @click="openReportTarget(report)"
                  >
                    {{ t('helpHub.viewContent') }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    @click="dismissQueueReport(report)"
                  >
                    {{ t('helpHub.dismiss') }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    @click="resolveQueueReport(report)"
                  >
                    {{ t('helpHub.resolve') }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    @click="resolveQueueReport(report, true)"
                  >
                    {{ t('helpHub.hideAndResolve') }}
                  </button>
                </div>
              </article>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <ActionDialog
      v-bind="actionDialog"
      @confirm="confirmAction"
      @cancel="closeActionDialog"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  BellIcon,
  CheckCircleIcon,
  ChevronUpIcon,
  FlagIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  QuestionMarkCircleIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import { locale, t } from '../i18n'
import { getApiErrorMessage } from '../services/api'
import {
  acceptAnswer as acceptQuestionAnswer,
  createAnswer,
  createQuestion,
  createReport as requestCreateReport,
  getNotifications as requestNotifications,
  getQuestion,
  getQuestions,
  getReports as requestReports,
  getSubjects,
  markNotificationsRead as requestMarkNotificationsRead,
  moderateAnswer,
  moderateQuestion,
  removeAnswer,
  removeQuestion,
  resolveReport as requestResolveReport,
  verifyAnswer as requestVerifyAnswer,
  voteAnswer as requestVoteAnswer,
  voteQuestion as requestVoteQuestion,
} from '../services/qaService'
import { getUser } from '../utils/auth'
import {
  getRoleId,
  isStudent as hasStudentAccess,
  ROLE_IDS,
} from '../utils/permissions'

const {
  actionDialog,
  askAction,
  notifySuccess,
  notifyError,
  confirmAction,
  closeActionDialog,
} = useActionDialog()

const currentUser = getUser()
const canAsk = computed(() => hasStudentAccess(currentUser))
const canModerate = computed(() =>
  [ROLE_IDS.ADMIN, ROLE_IDS.TEACHER, ROLE_IDS.HEAD_TEACHER].includes(
    getRoleId(currentUser),
  ),
)

const questions = ref([])
const subjects = ref([])
const loading = ref(false)
const error = ref('')
const activeTab = ref('all')

const filters = reactive({
  search: '',
  subject_id: '',
  sort: 'recent',
})

const tabs = computed(() => [
  { id: 'all', label: t('helpHub.tabs.all') },
  { id: 'unanswered', label: t('helpHub.tabs.unanswered') },
  ...(canAsk.value ? [{ id: 'mine', label: t('helpHub.tabs.mine') }] : []),
])

const hasActiveFilters = computed(
  () =>
    Boolean(filters.search.trim()) ||
    Boolean(filters.subject_id) ||
    activeTab.value !== 'all',
)

const detailOpen = ref(false)
const detailLoading = ref(false)
const selectedQuestion = ref(null)

const askOpen = ref(false)
const askBusy = ref(false)
const askError = ref('')
const askForm = reactive({
  subject_id: '',
  title: '',
  body: '',
})

const answerBody = ref('')
const answerBusy = ref(false)
const answerError = ref('')

const notificationsOpen = ref(false)
const notifications = ref([])
const unreadCount = ref(0)

const reportsOpen = ref(false)
const reports = ref([])
const reportsLoading = ref(false)
const reportsError = ref('')
const pendingReportCount = ref(0)

const reportOpen = ref(false)
const reportBusy = ref(false)
const reportError = ref('')
const reportTarget = ref(null)
const reportForm = reactive({
  reason: 'spam',
  details: '',
})

const reportReasons = computed(() => [
  { value: 'spam', label: t('helpHub.reportReasonSpam') },
  { value: 'abuse', label: t('helpHub.reportReasonAbuse') },
  { value: 'off_topic', label: t('helpHub.reportReasonOffTopic') },
  { value: 'wrong_answer', label: t('helpHub.reportReasonWrongAnswer') },
  { value: 'other', label: t('helpHub.reportReasonOther') },
])

const buildParams = () => {
  const params = { limit: 50, sort: filters.sort || 'recent' }

  if (filters.subject_id) params.subject_id = filters.subject_id
  if (filters.search.trim()) params.search = filters.search.trim()
  if (activeTab.value === 'unanswered') params.status = 'open'
  if (activeTab.value === 'mine') params.mine = true

  return params
}

const loadQuestions = async () => {
  loading.value = true
  error.value = ''

  try {
    const { data } = await getQuestions(buildParams())
    questions.value = Array.isArray(data?.questions) ? data.questions : []
  } catch (requestError) {
    error.value = getApiErrorMessage(requestError, t('helpHub.loadError'))
  } finally {
    loading.value = false
  }
}

const loadSubjects = async () => {
  try {
    const { data } = await getSubjects()
    subjects.value = Array.isArray(data) ? data : []
  } catch {
    subjects.value = []
  }
}

const refreshList = async () => {
  await loadQuestions()
}

const openQuestion = async (question) => {
  detailOpen.value = true
  detailLoading.value = true
  selectedQuestion.value = null

  try {
    const { data } = await getQuestion(question.id)
    selectedQuestion.value = data
  } catch (requestError) {
    error.value = getApiErrorMessage(requestError, t('helpHub.loadError'))
  } finally {
    detailLoading.value = false
  }
}

const closeDetail = () => {
  detailOpen.value = false
  detailLoading.value = false
  selectedQuestion.value = null
  answerBody.value = ''
  answerError.value = ''
}

const openAsk = () => {
  askError.value = ''
  askForm.subject_id = ''
  askForm.title = ''
  askForm.body = ''
  askOpen.value = true
}

const closeAsk = () => {
  if (askBusy.value) return
  askOpen.value = false
}

const submitQuestion = async () => {
  askError.value = ''

  if (!askForm.subject_id || !askForm.title.trim() || !askForm.body.trim()) {
    askError.value = t('helpHub.requiredFields')
    return
  }

  askBusy.value = true

  try {
    const { data } = await createQuestion({
      subject_id: Number(askForm.subject_id),
      title: askForm.title.trim(),
      body: askForm.body.trim(),
    })

    askOpen.value = false
    selectedQuestion.value = data
    detailOpen.value = true
    await refreshList()
    notifySuccess(t('helpHub.questionPosted'))
  } catch (requestError) {
    askError.value = getApiErrorMessage(
      requestError,
      t('helpHub.questionPostError'),
    )
  } finally {
    askBusy.value = false
  }
}

const submitAnswer = async () => {
  answerError.value = ''

  if (!answerBody.value.trim() || !selectedQuestion.value) {
    answerError.value = t('helpHub.answerRequired')
    return
  }

  answerBusy.value = true

  try {
    await createAnswer(selectedQuestion.value.id, {
      body: answerBody.value.trim(),
    })
    const { data } = await getQuestion(selectedQuestion.value.id)
    selectedQuestion.value = data
    answerBody.value = ''
    await refreshList()
    notifySuccess(t('helpHub.answerPosted'))
  } catch (requestError) {
    answerError.value = getApiErrorMessage(
      requestError,
      t('helpHub.answerPostError'),
    )
  } finally {
    answerBusy.value = false
  }
}

const acceptAnswer = (answer) => {
  askAction({
    variant: 'success',
    title: t('helpHub.acceptAnswer'),
    message: t('helpHub.acceptConfirm'),
    confirmText: t('helpHub.acceptAnswer'),
    onConfirm: async () => {
      try {
        const { data } = await acceptQuestionAnswer(answer.id)
        selectedQuestion.value = data
        await refreshList()
        notifySuccess(t('helpHub.acceptedAction'))
      } catch (requestError) {
        notifyError(
          getApiErrorMessage(requestError, t('helpHub.acceptError')),
        )
      }
    },
  })
}

const deleteQuestion = (question) => {
  askAction({
    variant: 'danger',
    title: t('helpHub.deleteQuestionTitle'),
    message: t('helpHub.deleteQuestionMessage'),
    confirmText: t('common.delete'),
    onConfirm: async () => {
      try {
        await removeQuestion(question.id)
        closeDetail()
        await refreshList()
        notifySuccess(t('helpHub.deleteSuccess'))
      } catch (requestError) {
        notifyError(
          getApiErrorMessage(requestError, t('helpHub.deleteError')),
        )
      }
    },
  })
}

const deleteAnswer = (answer) => {
  askAction({
    variant: 'danger',
    title: t('helpHub.deleteAnswerTitle'),
    message: t('helpHub.deleteAnswerMessage'),
    confirmText: t('common.delete'),
    onConfirm: async () => {
      try {
        await removeAnswer(answer.id)
        const { data } = await getQuestion(selectedQuestion.value.id)
        selectedQuestion.value = data
        await refreshList()
        notifySuccess(t('helpHub.deleteSuccess'))
      } catch (requestError) {
        notifyError(
          getApiErrorMessage(requestError, t('helpHub.deleteError')),
        )
      }
    },
  })
}

const toggleQuestionVisibility = (question) => {
  const hiding = !question.is_hidden

  askAction({
    variant: hiding ? 'warning' : 'success',
    title: hiding ? t('helpHub.hideTitle') : t('helpHub.unhideTitle'),
    message: hiding ? t('helpHub.hideMessage') : t('helpHub.unhideMessage'),
    confirmText: hiding ? t('helpHub.hide') : t('helpHub.unhide'),
    onConfirm: async () => {
      try {
        const { data } = await moderateQuestion(question.id, {
          hidden: hiding,
        })
        selectedQuestion.value = data
        await refreshList()
        notifySuccess(
          hiding ? t('helpHub.hideSuccess') : t('helpHub.unhideSuccess'),
        )
      } catch (requestError) {
        notifyError(
          getApiErrorMessage(requestError, t('helpHub.moderateError')),
        )
      }
    },
  })
}

const toggleAnswerVisibility = (answer) => {
  const hiding = !answer.is_hidden

  askAction({
    variant: hiding ? 'warning' : 'success',
    title: hiding ? t('helpHub.hideTitle') : t('helpHub.unhideTitle'),
    message: hiding ? t('helpHub.hideMessage') : t('helpHub.unhideMessage'),
    confirmText: hiding ? t('helpHub.hide') : t('helpHub.unhide'),
    onConfirm: async () => {
      try {
        const { data } = await moderateAnswer(answer.id, { hidden: hiding })
        selectedQuestion.value.answers = selectedQuestion.value.answers.map(
          (item) => (item.id === data.id ? data : item),
        )
        await refreshList()
        notifySuccess(
          hiding ? t('helpHub.hideSuccess') : t('helpHub.unhideSuccess'),
        )
      } catch (requestError) {
        notifyError(
          getApiErrorMessage(requestError, t('helpHub.moderateError')),
        )
      }
    },
  })
}

const applyVote = (target, result) => {
  if (!target || !result) return
  target.vote_count = result.vote_count
  target.has_voted = result.voted
}

const syncQuestionVote = (id, result) => {
  const listItem = questions.value.find((item) => item.id === id)
  if (listItem) applyVote(listItem, result)

  if (selectedQuestion.value?.id === id) {
    applyVote(selectedQuestion.value, result)
  }
}

const toggleQuestionVote = async (question) => {
  try {
    const { data } = await requestVoteQuestion(question.id)
    syncQuestionVote(question.id, data)
  } catch (requestError) {
    notifyError(getApiErrorMessage(requestError, t('helpHub.voteError')))
  }
}

const toggleAnswerVote = async (answer) => {
  try {
    const { data } = await requestVoteAnswer(answer.id)
    const target = selectedQuestion.value?.answers?.find(
      (item) => item.id === answer.id,
    )
    applyVote(target || answer, data)
  } catch (requestError) {
    notifyError(getApiErrorMessage(requestError, t('helpHub.voteError')))
  }
}

const toggleAnswerVerification = async (answer) => {
  try {
    const { data } = await requestVerifyAnswer(answer.id, !answer.is_verified)

    if (selectedQuestion.value?.answers) {
      selectedQuestion.value.answers = selectedQuestion.value.answers.map(
        (item) => (item.id === data.id ? { ...item, ...data } : item),
      )
    }

    await refreshList()
    notifySuccess(
      data.is_verified
        ? t('helpHub.verifiedAction')
        : t('helpHub.unverifiedAction'),
    )
  } catch (requestError) {
    notifyError(getApiErrorMessage(requestError, t('helpHub.verifyError')))
  }
}

const loadNotifications = async () => {
  try {
    const { data } = await requestNotifications()
    notifications.value = Array.isArray(data?.notifications)
      ? data.notifications
      : []
    unreadCount.value = Number(data?.unread_count) || 0
  } catch {
    // Notifications are non-critical; keep the help hub usable.
  }
}

const toggleNotifications = () => {
  notificationsOpen.value = !notificationsOpen.value
  if (notificationsOpen.value) loadNotifications()
}

const markAllRead = async () => {
  try {
    await requestMarkNotificationsRead()
    notifications.value = notifications.value.map((item) => ({
      ...item,
      is_read: true,
    }))
    unreadCount.value = 0
  } catch {
    // Ignore; the next refresh will restore the correct state.
  }
}

const notificationText = (notification) => {
  const keys = {
    answer: 'helpHub.notifAnswer',
    accepted: 'helpHub.notifAccepted',
    verified: 'helpHub.notifVerified',
  }

  return t(keys[notification.type] || 'helpHub.notifAnswer')
}

const openNotification = (notification) => {
  notificationsOpen.value = false
  if (notification.question_id) {
    openQuestion({ id: notification.question_id })
  }
}

const loadPendingReportCount = async () => {
  if (!canModerate.value) return

  try {
    const { data } = await requestReports({ status: 'pending', limit: 1 })
    pendingReportCount.value = Number(data?.total) || 0
  } catch {
    // The badge is optional; the moderation modal surfaces load errors.
  }
}

const loadReports = async () => {
  reportsLoading.value = true
  reportsError.value = ''

  try {
    const { data } = await requestReports({ status: 'pending', limit: 50 })
    reports.value = Array.isArray(data?.reports) ? data.reports : []
    pendingReportCount.value = Number(data?.total) || 0
  } catch (requestError) {
    reportsError.value = getApiErrorMessage(
      requestError,
      t('helpHub.reportsLoadError'),
    )
  } finally {
    reportsLoading.value = false
  }
}

const openReportsModal = () => {
  reportsOpen.value = true
  loadReports()
}

const closeReportsModal = () => {
  reportsOpen.value = false
}

const resolveQueueReport = async (report, hidden) => {
  const payload = { status: 'resolved' }
  if (hidden !== undefined) payload.hidden = hidden

  try {
    await requestResolveReport(report.id, payload)
    await loadReports()
    await loadQuestions()
    notifySuccess(t('helpHub.reportResolved'))
  } catch (requestError) {
    notifyError(
      getApiErrorMessage(requestError, t('helpHub.reportActionError')),
    )
  }
}

const dismissQueueReport = async (report) => {
  try {
    await requestResolveReport(report.id, { status: 'dismissed' })
    await loadReports()
    notifySuccess(t('helpHub.reportDismissed'))
  } catch (requestError) {
    notifyError(
      getApiErrorMessage(requestError, t('helpHub.reportActionError')),
    )
  }
}

const openReportTarget = (report) => {
  if (!report.target) return

  reportsOpen.value = false
  openQuestion({
    id:
      report.target.type === 'answer'
        ? report.target.question_id
        : report.target.id,
  })
}

const openReportModal = (type, content) => {
  reportError.value = ''
  reportForm.reason = 'spam'
  reportForm.details = ''
  reportTarget.value = {
    type,
    id: content.id,
    preview: type === 'question' ? content.title : content.body,
  }
  reportOpen.value = true
}

const closeReportModal = () => {
  if (reportBusy.value) return
  reportOpen.value = false
}

const submitReport = async () => {
  if (!reportTarget.value) return

  reportError.value = ''
  reportBusy.value = true

  try {
    await requestCreateReport({
      target_type: reportTarget.value.type,
      target_id: reportTarget.value.id,
      reason: reportForm.reason,
      details: reportForm.details.trim() || undefined,
    })
    reportOpen.value = false
    notifySuccess(t('helpHub.reportSuccess'))
    await loadPendingReportCount()
  } catch (requestError) {
    reportError.value = getApiErrorMessage(
      requestError,
      t('helpHub.reportError'),
    )
  } finally {
    reportBusy.value = false
  }
}

const statusLabel = (status) => {
  const keys = {
    open: 'helpHub.statusOpen',
    answered: 'helpHub.statusAnswered',
    resolved: 'helpHub.statusResolved',
    closed: 'helpHub.statusClosed',
  }

  return t(keys[status] || 'helpHub.statusOpen')
}

const statusClass = (status) => {
  const classes = {
    open: 'badge-amber',
    answered: 'badge-blue',
    resolved: 'badge-green',
    closed: 'badge-gray',
  }

  return classes[status] || 'badge-gray'
}

const reportStatusLabel = (status) => {
  const keys = {
    pending: 'helpHub.reportStatusPending',
    resolved: 'helpHub.statusResolved',
    dismissed: 'helpHub.reportStatusDismissed',
  }

  return t(keys[status] || 'helpHub.reportStatusPending')
}

const reportStatusClass = (status) => {
  const classes = {
    pending: 'badge-amber',
    resolved: 'badge-green',
    dismissed: 'badge-gray',
  }

  return classes[status] || 'badge-gray'
}

const reportReasonLabel = (reason) => {
  const keys = {
    spam: 'helpHub.reportReasonSpam',
    abuse: 'helpHub.reportReasonAbuse',
    off_topic: 'helpHub.reportReasonOffTopic',
    wrong_answer: 'helpHub.reportReasonWrongAnswer',
    other: 'helpHub.reportReasonOther',
  }

  return t(keys[reason] || 'helpHub.reportReasonOther')
}

const roleLabel = (role) => {
  const keys = {
    teacher: 'helpHub.roleTeacher',
    head_teacher: 'helpHub.roleHeadTeacher',
    admin: 'helpHub.roleAdmin',
    staff: 'helpHub.roleStaff',
  }

  return t(keys[role] || 'helpHub.roleStaff')
}

const initials = (name) => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (!parts.length) return '?'

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

const timeAgo = (value) => {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  const seconds = Math.round((date.getTime() - Date.now()) / 1000)
  const units = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ]

  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      return new Intl.RelativeTimeFormat(locale.value, {
        numeric: 'auto',
      }).format(Math.round(seconds / size), unit)
    }
  }

  return new Intl.RelativeTimeFormat(locale.value, {
    numeric: 'auto',
  }).format(seconds, 'second')
}

watch(
  [() => filters.subject_id, () => filters.sort, activeTab],
  loadQuestions,
)

const route = useRoute()

onMounted(() => {
  loadSubjects()
  loadQuestions()
  loadNotifications()
  loadPendingReportCount()

  // Notification links point at /help-hub?question=<id>; open that question
  // directly when the user arrives from the notification center.
  const questionId = Number(route.query.question)
  if (Number.isInteger(questionId) && questionId > 0) {
    openQuestion({ id: questionId })
  }
})
</script>

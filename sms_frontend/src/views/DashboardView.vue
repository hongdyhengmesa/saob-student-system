<template>
  <div class="space-y-4 md:space-y-6">
    <!-- ===================== HEADER ===================== -->
    <div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-4">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
            <SparklesIcon class="h-3.5 w-3.5" />
            {{ t('dashboard.eyebrow') }}
          </span>
          <span class="text-[11px] text-gray-400 md:text-xs">{{ dateLabel }}</span>
        </div>

        <h1 class="mt-2 text-2xl font-black tracking-tight text-gray-900 md:text-3xl">
          {{ t('dashboard.title') }}
        </h1>
        <p class="mt-1 max-w-2xl text-xs text-gray-500 md:text-sm">
          {{ t('dashboard.subtitle') }}
        </p>
      </div>

      <div class="flex items-center gap-2">
        <span v-if="lastUpdatedLabel" class="hidden items-center gap-1.5 rounded-full border border-gray-100 bg-white px-3 py-1.5 text-[11px] font-medium text-gray-400 sm:inline-flex">
          <ClockIcon class="h-3.5 w-3.5" />
          {{ lastUpdatedLabel }}
        </span>

        <button
          type="button"
          :disabled="loading"
          class="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-200/60 transition hover:shadow-xl hover:shadow-indigo-200/70 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          @click="fetchDashboard"
        >
          <ArrowPathIcon class="h-4 w-4" :class="{ 'animate-spin': loading }" />
          {{ loading ? t('common.loading') : t('dashboard.refresh') }}
        </button>
      </div>
    </div>

    <!-- ===================== ERROR ===================== -->
    <div
      v-if="errorMessage"
      class="flex flex-col gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="flex items-start gap-3">
        <ExclamationCircleIcon class="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" />
        <p class="text-sm text-red-700">{{ errorMessage }}</p>
      </div>
      <button
        type="button"
        class="inline-flex flex-shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100"
        @click="fetchDashboard"
      >
        {{ t('dashboard.retry') }}
      </button>
    </div>

    <!-- ===================== HERO GREETING ===================== -->
    <section class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 px-5 py-5 text-white shadow-xl shadow-indigo-200/50 md:rounded-3xl md:px-7 md:py-6">
      <div class="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10"></div>
      <div class="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-violet-400/20"></div>
      <div class="pointer-events-none absolute -left-8 bottom-0 h-28 w-28 rounded-full bg-white/5"></div>

      <div class="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div class="min-w-0">
          <p class="text-[10px] font-bold uppercase tracking-[0.25em] text-white/60 md:text-[11px]">
            {{ t('dashboard.today') }}
          </p>
          <h2 class="mt-1 text-lg font-black leading-snug md:text-2xl">
            {{ t(greetingKey(), { name: userName }) }}
          </h2>
          <p class="mt-1 max-w-xl text-xs text-white/70 md:text-sm">
            {{ t('dashboard.subtitle') }}
          </p>
        </div>

        <div class="grid grid-cols-3 gap-2 md:gap-3">
          <div
            v-for="stat in heroStats"
            :key="stat.label"
            class="rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-inset ring-white/15 backdrop-blur-sm md:px-4 md:py-3"
          >
            <p class="text-base font-extrabold leading-none md:text-xl">{{ stat.value }}</p>
            <p class="mt-1 text-[9px] font-medium leading-tight text-white/70 md:text-[11px]">
              {{ stat.label }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ===================== KPI SKELETON ===================== -->
    <div v-if="loading && !hasLoadedOnce" class="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-5 xl:grid-cols-4">
      <div v-for="i in 4" :key="i" class="animate-pulse rounded-2xl border border-gray-100 bg-white p-5">
        <div class="h-11 w-11 rounded-xl bg-gray-100"></div>
        <div class="mt-4 h-7 w-24 rounded bg-gray-100"></div>
        <div class="mt-2 h-3 w-32 rounded bg-gray-100"></div>
        <div class="mt-3 h-2.5 w-24 rounded bg-gray-50"></div>
      </div>
    </div>

    <!-- ===================== KPI CARDS ===================== -->
    <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-5 xl:grid-cols-4">
      <StatCard
        :icon="UserGroupIcon"
        :value="totalStudents"
        :label="t('dashboard.stats.students.label')"
        :trend="t('dashboard.stats.students.trend')"
        accent="#2563eb"
        bgLight="#eff6ff"
      />
      <StatCard
        :icon="AcademicCapIcon"
        :value="totalTeachers"
        :label="t('dashboard.stats.teachers.label')"
        :trend="t('dashboard.stats.teachers.trend')"
        accent="#4f46e5"
        bgLight="#eef2ff"
      />
      <StatCard
        :icon="TableCellsIcon"
        :value="totalClasses"
        :label="t('dashboard.stats.classes.label')"
        :trend="t('dashboard.stats.classes.trend')"
        accent="#16a34a"
        bgLight="#f0fdf4"
      />
      <StatCard
        :icon="ChartBarIcon"
        :value="averageScore + '%'"
        :label="t('dashboard.stats.average.label')"
        :trend="t('dashboard.stats.average.trend')"
        accent="#d97706"
        bgLight="#fffbeb"
      />
    </div>

    <!-- ===================== CHARTS ===================== -->
    <div class="grid grid-cols-1 gap-4 md:gap-5 xl:grid-cols-3">
      <!-- Performance -->
      <div class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:rounded-3xl md:p-6 xl:col-span-2">
        <div class="mb-4 flex items-start justify-between gap-3 md:mb-6">
          <div>
            <h3 class="text-base font-black text-gray-900 md:text-lg">{{ t('dashboard.performance') }}</h3>
            <p class="mt-0.5 text-[11px] text-gray-400 md:text-xs">{{ t('dashboard.performanceHint') }}</p>
          </div>
          <span class="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-600">
            {{ t('dashboard.byAverage') }}
          </span>
        </div>

        <div v-if="topStudents.length === 0" class="flex h-[240px] flex-col items-center justify-center gap-3 rounded-2xl bg-gray-50 md:h-[330px]">
          <ChartBarIcon class="h-8 w-8 text-gray-300" />
          <p class="text-sm text-gray-400">{{ t('dashboard.noPerformance') }}</p>
        </div>

        <div v-else class="relative h-[240px] md:h-[330px]">
          <Line :data="lineData" :options="lineOpts" :key="lineChartKey" />
        </div>
      </div>

      <!-- Grade distribution -->
      <div class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:rounded-3xl md:p-6">
        <div class="mb-4 md:mb-6">
          <h3 class="text-base font-black text-gray-900 md:text-lg">{{ t('dashboard.distribution') }}</h3>
          <p class="mt-0.5 text-[11px] text-gray-400 md:text-xs">{{ t('dashboard.distributionHint') }}</p>
        </div>

        <div v-if="totalGradeCount === 0" class="flex h-[190px] flex-col items-center justify-center gap-3 rounded-2xl bg-gray-50 md:h-[260px]">
          <ChartBarIcon class="h-8 w-8 text-gray-300" />
          <p class="text-sm text-gray-400">{{ t('dashboard.noGrades') }}</p>
        </div>

        <div v-else class="relative h-[190px] md:h-[260px]">
          <Doughnut :data="donutData" :options="donutOpts" :key="donutChartKey" />
          <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span class="text-2xl font-extrabold text-gray-900 md:text-3xl">{{ totalGradeCount }}</span>
            <span class="text-[10px] font-medium text-gray-400 md:text-xs">{{ t('dashboard.totalGrades') }}</span>
          </div>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:mt-5 md:gap-3">
          <div
            v-for="l in donutLegend"
            :key="l.label"
            class="flex items-center justify-between rounded-lg bg-gray-50 px-2.5 py-1.5"
          >
            <div class="flex items-center gap-1.5">
              <span class="h-2 w-2 rounded-full" :style="{ background: l.color }"></span>
              <span class="text-[11px] font-semibold text-gray-600 md:text-xs">{{ l.label }}</span>
            </div>
            <span class="text-xs font-bold text-gray-900 md:text-sm">{{ l.count }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ===================== ATTENDANCE + QUICK ACTIONS ===================== -->
    <div class="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-5">
      <!-- Attendance -->
      <div class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:rounded-3xl md:p-6 lg:col-span-3">
        <div class="mb-5 flex items-start justify-between gap-3">
          <div>
            <h3 class="flex items-center gap-2 text-base font-black text-gray-900 md:text-lg">
              <CalendarDaysIcon class="h-5 w-5 text-indigo-500" />
              {{ t('dashboard.attendance.title') }}
            </h3>
            <p class="mt-0.5 text-[11px] text-gray-400 md:text-xs">{{ t('dashboard.attendance.subtitle') }}</p>
          </div>
          <span class="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-600">
            {{ t('dashboard.today') }}
          </span>
        </div>

        <div v-if="!attendance" class="flex h-[180px] flex-col items-center justify-center gap-3 rounded-2xl bg-gray-50">
          <CalendarDaysIcon class="h-8 w-8 text-gray-300" />
          <p class="max-w-xs px-4 text-center text-sm text-gray-400">{{ t('dashboard.attendance.unavailable') }}</p>
        </div>

        <div v-else class="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
          <!-- Ring -->
          <div class="relative h-28 w-28 flex-shrink-0">
            <div
              class="h-full w-full rounded-full"
              :style="{ background: `conic-gradient(#4f46e5 ${ringValue}%, #eef2ff 0)` }"
            ></div>
            <div class="absolute inset-[9px] flex flex-col items-center justify-center rounded-full bg-white shadow-inner">
              <span class="text-2xl font-extrabold leading-none text-gray-900">{{ ringLabel }}</span>
              <span class="mt-1 text-[9px] font-semibold uppercase tracking-wide text-gray-400">
                {{ t('dashboard.attendance.rate') }}
              </span>
            </div>
          </div>

          <div class="w-full min-w-0 flex-1">
            <div class="grid grid-cols-3 gap-2">
              <div class="rounded-xl bg-emerald-50 px-2.5 py-2.5 text-center">
                <p class="text-lg font-extrabold leading-none text-emerald-600">{{ attendanceStats.present }}</p>
                <p class="mt-1 text-[9px] font-semibold text-emerald-700/70 md:text-[10px]">{{ t('dashboard.attendance.present') }}</p>
              </div>
              <div class="rounded-xl bg-amber-50 px-2.5 py-2.5 text-center">
                <p class="text-lg font-extrabold leading-none text-amber-600">{{ attendanceStats.late }}</p>
                <p class="mt-1 text-[9px] font-semibold text-amber-700/70 md:text-[10px]">{{ t('dashboard.attendance.late') }}</p>
              </div>
              <div class="rounded-xl bg-rose-50 px-2.5 py-2.5 text-center">
                <p class="text-lg font-extrabold leading-none text-rose-600">{{ attendanceStats.absent }}</p>
                <p class="mt-1 text-[9px] font-semibold text-rose-700/70 md:text-[10px]">{{ t('dashboard.attendance.absent') }}</p>
              </div>
            </div>

            <div class="mt-4">
              <div class="flex items-center justify-between text-[10px] font-medium text-gray-400 md:text-xs">
                <span>{{ t('dashboard.attendance.total') }}</span>
                <span class="font-bold text-gray-600">{{ attendanceStats.total }}</span>
              </div>
              <div class="mt-1.5 flex h-2 overflow-hidden rounded-full bg-gray-100">
                <span class="h-full bg-emerald-500 transition-all" :style="{ width: attendanceStats.presentPct + '%' }"></span>
                <span class="h-full bg-amber-400 transition-all" :style="{ width: attendanceStats.latePct + '%' }"></span>
                <span class="h-full bg-rose-400 transition-all" :style="{ width: attendanceStats.absentPct + '%' }"></span>
              </div>
            </div>

            <p v-if="!hasAttendanceRecords" class="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-[11px] text-gray-400">
              {{ t('dashboard.attendance.noRecords') }}
            </p>
          </div>
        </div>
      </div>

      <!-- Quick actions -->
      <div class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:rounded-3xl md:p-6 lg:col-span-2">
        <div class="mb-4">
          <h3 class="text-base font-black text-gray-900 md:text-lg">{{ t('dashboard.quickActions.title') }}</h3>
          <p class="mt-0.5 text-[11px] text-gray-400 md:text-xs">{{ t('dashboard.quickActions.subtitle') }}</p>
        </div>

        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <RouterLink
            v-for="action in quickActions"
            :key="action.key"
            :to="action.to"
            class="group flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 transition-all hover:-translate-y-0.5 hover:border-gray-200 hover:shadow-md"
          >
            <span
              class="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105"
              :style="{ background: action.bg }"
            >
              <component :is="action.icon" class="h-5 w-5" :style="{ color: action.accent }" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-xs font-bold text-gray-800">{{ t(`dashboard.quickActions.${action.key}.title`) }}</span>
              <span class="block truncate text-[10px] text-gray-400">{{ t(`dashboard.quickActions.${action.key}.desc`) }}</span>
            </span>
            <ChevronRightIcon class="h-4 w-4 flex-shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
          </RouterLink>
        </div>
      </div>
    </div>

    <!-- ===================== ASSESSMENTS OVERVIEW ===================== -->
    <div v-if="assessmentOverview" class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:rounded-3xl md:p-6">
      <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 class="flex items-center gap-2 text-base font-black text-gray-900 md:text-lg">
            <ClipboardDocumentListIcon class="h-5 w-5 text-violet-500" />
            {{ t('dashboard.assessment.title') }}
          </h3>
          <p class="mt-0.5 text-[11px] text-gray-400 md:text-xs">{{ t('dashboard.assessment.subtitle') }}</p>
        </div>
        <RouterLink to="/assessments" class="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-700 md:text-xs">
          {{ t('dashboard.assessment.manage') }}
          <ChevronRightIcon class="h-3.5 w-3.5" />
        </RouterLink>
      </div>

      <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div class="rounded-xl bg-violet-50 p-3">
          <p class="text-[10px] font-bold uppercase tracking-wide text-violet-500">{{ t('dashboard.assessment.quizzes') }}</p>
          <p class="mt-1 text-xl font-extrabold text-gray-900">{{ assessmentOverview.totals?.quizzes ?? 0 }}</p>
        </div>
        <div class="rounded-xl bg-amber-50 p-3">
          <p class="text-[10px] font-bold uppercase tracking-wide text-amber-600">{{ t('dashboard.assessment.exams') }}</p>
          <p class="mt-1 text-xl font-extrabold text-gray-900">{{ assessmentOverview.totals?.exams ?? 0 }}</p>
        </div>
        <div class="rounded-xl bg-emerald-50 p-3">
          <p class="text-[10px] font-bold uppercase tracking-wide text-emerald-600">{{ t('dashboard.assessment.assignments') }}</p>
          <p class="mt-1 text-xl font-extrabold text-gray-900">{{ assessmentOverview.totals?.assignments ?? 0 }}</p>
        </div>
        <div class="rounded-xl bg-rose-50 p-3">
          <p class="text-[10px] font-bold uppercase tracking-wide text-rose-600">{{ t('dashboard.assessment.pending') }}</p>
          <p class="mt-1 text-xl font-extrabold text-gray-900">{{ assessmentOverview.attempts?.pendingGrading ?? 0 }}</p>
          <p class="mt-0.5 text-[10px] text-gray-500">{{ t('dashboard.assessment.avgScore', { value: assessmentOverview.attempts?.averagePercentage ?? '—' }) }}</p>
        </div>
      </div>

      <div class="mt-5">
        <div class="mb-2 flex items-center justify-between gap-2">
          <p class="text-xs font-bold text-gray-700">{{ t('dashboard.assessment.needsGrading') }}</p>
          <span class="text-[10px] text-gray-400">{{ t('dashboard.assessment.attemptsTotal', { count: assessmentOverview.attempts?.total ?? 0 }) }}</span>
        </div>

        <div v-if="!assessmentOverview.recentPending?.length" class="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
          {{ t('dashboard.assessment.noPending') }}
        </div>

        <div v-else class="overflow-x-auto">
          <table class="min-w-full text-left text-xs">
            <thead>
              <tr class="border-b border-gray-100 text-[10px] uppercase tracking-wide text-gray-400">
                <th class="py-2 pr-3 font-semibold">{{ t('dashboard.assessment.student') }}</th>
                <th class="py-2 pr-3 font-semibold">{{ t('dashboard.assessment.assessment') }}</th>
                <th class="py-2 pr-3 font-semibold">{{ t('dashboard.assessment.type') }}</th>
                <th class="py-2 pr-3 font-semibold">{{ t('dashboard.assessment.score') }}</th>
                <th class="py-2 font-semibold">{{ t('dashboard.assessment.submitted') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in assessmentOverview.recentPending" :key="item.attemptId" class="border-b border-gray-50 last:border-0">
                <td class="py-2.5 pr-3">
                  <p class="font-semibold text-gray-800">{{ item.studentName }}</p>
                  <p v-if="item.studentCode" class="text-[10px] text-gray-400">{{ item.studentCode }}</p>
                </td>
                <td class="py-2.5 pr-3 text-gray-700">{{ item.assessmentTitle }}</td>
                <td class="py-2.5 pr-3">
                  <span class="inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-gray-600">{{ kindShortLabel(item.kind) }}</span>
                </td>
                <td class="py-2.5 pr-3 text-gray-700">{{ item.score ?? '—' }} / {{ item.maxScore ?? '—' }}</td>
                <td class="py-2.5 text-gray-500">{{ formatShortDate(item.submittedAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ===================== TOP STUDENTS + ACTIVITY ===================== -->
    <div class="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-2">
      <!-- Top students -->
      <div class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:rounded-3xl md:p-6">
        <div class="mb-4 flex items-start justify-between gap-3 md:mb-5">
          <div>
            <h3 class="flex items-center gap-2 text-base font-black text-gray-900 md:text-lg">
              <TrophyIcon class="h-5 w-5 text-amber-500" />
              {{ t('dashboard.topStudents') }}
            </h3>
            <p class="mt-0.5 text-[11px] text-gray-400 md:text-xs">{{ t('dashboard.byAverage') }}</p>
          </div>
          <RouterLink to="/analytics" class="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-700 md:text-xs">
            {{ t('common.viewAll') }}
            <ChevronRightIcon class="h-3.5 w-3.5" />
          </RouterLink>
        </div>

        <div v-if="topStudents.length === 0" class="flex flex-col items-center justify-center gap-3 py-10 text-gray-400">
          <UserGroupIcon class="h-8 w-8 text-gray-300" />
          <p class="text-sm">{{ t('dashboard.noStudents') }}</p>
        </div>

        <div v-else class="space-y-2.5">
          <div
            v-for="(student, idx) in topStudents"
            :key="student.key"
            class="group flex items-center gap-3 rounded-xl border border-transparent bg-gray-50 p-3 transition-all hover:border-indigo-100 hover:bg-indigo-50/60"
          >
            <div
              class="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white shadow-sm"
              :style="{ background: student.medal }"
            >
              {{ idx + 1 }}
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <p class="truncate text-sm font-bold text-gray-800">{{ student.name }}</p>
                <p class="flex-shrink-0 text-sm font-extrabold text-emerald-600">{{ student.average }}%</p>
              </div>
              <div class="mt-1.5 flex items-center gap-2">
                <span class="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-gray-400 ring-1 ring-gray-100">
                  {{ student.class }}
                </span>
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-white ring-1 ring-gray-100">
                  <div
                    class="h-full rounded-full bg-gradient-to-r from-indigo-400 to-violet-500 transition-all"
                    :style="{ width: Math.min(Number(student.average) || 0, 100) + '%' }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent activities -->
      <div class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:rounded-3xl md:p-6">
        <div class="mb-4 flex items-start justify-between gap-3 md:mb-5">
          <div>
            <h3 class="flex items-center gap-2 text-base font-black text-gray-900 md:text-lg">
              <ClipboardDocumentListIcon class="h-5 w-5 text-indigo-500" />
              {{ t('dashboard.activities') }}
            </h3>
            <p class="mt-0.5 text-[11px] text-gray-400 md:text-xs">{{ t('dashboard.latest') }}</p>
          </div>
          <RouterLink to="/scores" class="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-700 md:text-xs">
            {{ t('common.viewAll') }}
            <ChevronRightIcon class="h-3.5 w-3.5" />
          </RouterLink>
        </div>

        <div v-if="activities.length === 0" class="flex flex-col items-center justify-center gap-3 py-10 text-gray-400">
          <ClipboardDocumentListIcon class="h-8 w-8 text-gray-300" />
          <p class="text-sm">{{ t('dashboard.noActivities') }}</p>
        </div>

        <ol v-else class="relative space-y-3">
          <li
            v-for="(activity, idx) in activities"
            :key="activity.key"
            class="relative flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-gray-50"
          >
            <span class="relative mt-1 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full" :style="{ background: activity.soft }">
              <span class="h-2 w-2 rounded-full" :style="{ background: activity.color }"></span>
            </span>

            <div class="min-w-0 flex-1">
              <p class="text-sm leading-snug text-gray-700">{{ activity.text }}</p>
              <p class="mt-0.5 text-[10px] text-gray-400 md:text-[11px]">{{ activity.time }}</p>
            </div>

            <span
              class="mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold"
              :style="{ background: activity.soft, color: activity.color }"
            >
              {{ activity.grade }}
            </span>

            <span v-if="idx < activities.length - 1" class="absolute left-[23px] top-[38px] h-[calc(100%_-_30px)] w-px bg-gray-100"></span>
          </li>
        </ol>
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  ref,
  computed,
  onMounted,
  nextTick,
  watch,
} from 'vue'
import {
  Line,
  Doughnut,
} from 'vue-chartjs'
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js'
import {
  UserGroupIcon,
  AcademicCapIcon,
  TableCellsIcon,
  ChartBarIcon,
  ArrowPathIcon,
  SparklesIcon,
  CalendarDaysIcon,
  ClipboardDocumentListIcon,
  ChevronRightIcon,
  ClockIcon,
  ExclamationCircleIcon,
  TrophyIcon,
} from '@heroicons/vue/24/outline'

import StatCard from '../components/StatCard.vue'
import api from '../services/api'
import { getAssessmentOverview } from '../services/elearningService'
import { locale, t } from '../i18n'
import { getUser, getUserDisplayName } from '../utils/auth'

// ======================
// REGISTER CHART COMPONENTS
// ======================
ChartJS.register(
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
)

// ======================
// STATE
// ======================
const loading = ref(false)
const hasLoadedOnce = ref(false)
const errorMessage = ref('')
const lastUpdated = ref(null)

const scores = ref([])
const teachers = ref([])
const students = ref([])
const classes = ref([])
const attendance = ref(null)
const assessmentOverview = ref(null)

// Chart refresh keys
const lineChartKey = ref(0)
const donutChartKey = ref(0)

const localeCode = computed(() => (locale.value === 'km' ? 'km-KH' : 'en-US'))

const userName = computed(() => {
  const user = getUser()
  return user ? getUserDisplayName(user) : t('common.administrator')
})

const kindShortLabel = (kind) => t(`elearning.${kind === 'assignment' ? 'assignment' : kind === 'exam' ? 'exam' : 'quiz'}`)
const formatShortDate = (value) => {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(localeCode.value, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d)
}

function greetingKey() {
  const hour = new Date().getHours()
  if (hour < 12) return 'dashboard.goodMorning'
  if (hour < 18) return 'dashboard.goodAfternoon'
  return 'dashboard.goodEvening'
}

const dateLabel = computed(() =>
  new Intl.DateTimeFormat(localeCode.value, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date()),
)

const lastUpdatedLabel = computed(() => {
  if (!lastUpdated.value) return ''

  const time = new Intl.DateTimeFormat(localeCode.value, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(lastUpdated.value)

  return `${t('dashboard.lastUpdated')}: ${time}`
})

// ======================
// FETCH BACKEND DATA
// ======================
const fetchDashboard = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const [
      scoreResponse,
      teacherResponse,
      studentResponse,
      classResponse,
      attendanceResponse,
      assessmentResponse,
    ] = await Promise.all([
      api.get('/scores'),
      api.get('/teachers'),
      api.get('/students'),
      api.get('/classes'),
      // Attendance is optional: a failure here must not break the dashboard.
      api.get('/attendance/stats/global').catch(() => null),
      getAssessmentOverview().catch(() => null),
    ])

    scores.value = Array.isArray(scoreResponse.data) ? scoreResponse.data : []
    teachers.value = Array.isArray(teacherResponse.data) ? teacherResponse.data : []
    students.value = Array.isArray(studentResponse.data) ? studentResponse.data : []
    classes.value = Array.isArray(classResponse.data) ? classResponse.data : []
    attendance.value =
      attendanceResponse?.data && typeof attendanceResponse.data === 'object'
        ? attendanceResponse.data
        : null
    assessmentOverview.value =
      assessmentResponse?.data && typeof assessmentResponse.data === 'object'
        ? assessmentResponse.data
        : null

    lastUpdated.value = new Date()
    hasLoadedOnce.value = true

    await nextTick()
    lineChartKey.value++
    donutChartKey.value++
  } catch (error) {
    console.error('Dashboard Error:', error)
    errorMessage.value = t('dashboard.loadError')

    if (!hasLoadedOnce.value) {
      scores.value = []
      teachers.value = []
      students.value = []
      classes.value = []
      attendance.value = null
      assessmentOverview.value = null
    }
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchDashboard()
})

// ======================
// QUICK ACTIONS
// ======================
const quickActions = computed(() => [
  { key: 'students', to: '/students', icon: UserGroupIcon, accent: '#2563eb', bg: '#eff6ff' },
  { key: 'assessments', to: '/assessments', icon: ClipboardDocumentListIcon, accent: '#7c3aed', bg: '#f5f3ff' },
  { key: 'attendance', to: '/attendance', icon: CalendarDaysIcon, accent: '#059669', bg: '#ecfdf5' },
  { key: 'scores', to: '/scores', icon: ChartBarIcon, accent: '#d97706', bg: '#fffbeb' },
])

// ======================
// UNIQUE STUDENTS
// ======================
const uniqueStudents = computed(() => {
  if (!Array.isArray(scores.value) || scores.value.length === 0) {
    return []
  }

  const map = new Map()
  scores.value.forEach((s) => {
    if (s && s.student_name && !map.has(s.student_name)) {
      map.set(s.student_name, s)
    }
  })
  return [...map.values()]
})

// ======================
// STATS
// ======================
const totalStudents = computed(() =>
  Array.isArray(students.value) ? students.value.length : 0,
)

const totalTeachers = computed(() =>
  Array.isArray(teachers.value) ? teachers.value.length : 0,
)

const totalClasses = computed(() =>
  Array.isArray(classes.value) ? classes.value.length : 0,
)

const averageScore = computed(() => {
  if (!Array.isArray(scores.value) || !scores.value.length) return 0
  const total = scores.value.reduce((sum, s) => sum + (Number(s?.average) || 0), 0)
  return (total / scores.value.length).toFixed(1)
})

// ======================
// ATTENDANCE
// ======================
const attendanceStats = computed(() => {
  const data = attendance.value
  if (!data) return null

  const total = Number(data.total) || 0
  const present = Number(data.present) || 0
  const late = Number(data.late) || 0
  const rawAbsent = Number(data.absent)
  const absent = Number.isFinite(rawAbsent)
    ? Math.max(rawAbsent, 0)
    : Math.max(total - present - late, 0)

  const rawRate = Number(data.attendanceRate)
  const rate = Number.isFinite(rawRate)
    ? Math.min(Math.max(rawRate, 0), 100)
    : total > 0
      ? ((present + late) / total) * 100
      : 0

  const percent = (value) => (total > 0 ? (value / total) * 100 : 0)

  return {
    total,
    present,
    late,
    absent,
    rate,
    presentPct: percent(present),
    latePct: percent(late),
    absentPct: percent(absent),
  }
})

const hasAttendanceRecords = computed(() => {
  const stats = attendanceStats.value
  return Boolean(stats && stats.present + stats.late > 0)
})

const ringValue = computed(() => attendanceStats.value?.rate ?? 0)

const ringLabel = computed(() =>
  attendanceStats.value ? `${Math.round(attendanceStats.value.rate)}%` : '—',
)

const heroStats = computed(() => [
  {
    label: t('dashboard.attendance.rate'),
    value: attendanceStats.value ? `${Math.round(attendanceStats.value.rate)}%` : '—',
  },
  {
    label: t('dashboard.assessment.pending'),
    value: assessmentOverview.value ? assessmentOverview.value.attempts?.pendingGrading ?? 0 : '—',
  },
  {
    label: t('dashboard.totalGrades'),
    value: totalGradeCount.value,
  },
])

// ======================
// TOP STUDENTS
// ======================
const topStudents = computed(() => {
  const unique = uniqueStudents.value
  if (!Array.isArray(unique) || unique.length === 0) {
    return []
  }

  const medals = ['#f59e0b', '#94a3b8', '#d97706', '#6366f1', '#8b5cf6']

  return [...unique]
    .filter((s) => s && s.average)
    .sort((a, b) => (b?.average || 0) - (a?.average || 0))
    .slice(0, 5)
    .map((s, index) => ({
      key: `${s.id}-${index}`,
      name: s.student_name || t('dashboard.unknown'),
      class: s.class_name || '—',
      average: Number(s.average) || 0,
      medal: medals[index] || '#6366f1',
    }))
})

// ======================
// RECENT ACTIVITIES
// ======================
const activities = computed(() => {
  if (!Array.isArray(scores.value) || scores.value.length === 0) {
    return []
  }

  const gradeColors = {
    A: { color: '#16a34a', soft: '#f0fdf4' },
    B: { color: '#2563eb', soft: '#eff6ff' },
    C: { color: '#d97706', soft: '#fffbeb' },
    D: { color: '#ea580c', soft: '#fff7ed' },
    F: { color: '#e11d48', soft: '#fff1f2' },
  }

  return [...scores.value]
    .filter((s) => s && s.student_name && s.grade)
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    .slice(0, 5)
    .map((s, index) => ({
      key: `${s.id}-${index}`,
      text: t('dashboard.gradeReceived', { name: s.student_name, grade: s.grade }),
      time: s.created_at
        ? new Intl.DateTimeFormat(localeCode.value, {
            month: 'short',
            day: 'numeric',
          }).format(new Date(s.created_at))
        : t('dashboard.recently'),
      grade: s.grade,
      color: gradeColors[s.grade]?.color || '#64748b',
      soft: gradeColors[s.grade]?.soft || '#f8fafc',
    }))
})

// ======================
// LINE CHART
// ======================
const lineData = computed(() => ({
  labels: topStudents.value.map((s) => {
    const name = s.name
    return name.length > 12 ? name.substring(0, 10) + '...' : name
  }),
  datasets: [
    {
      label: t('dashboard.averageScore'),
      data: topStudents.value.map((s) => Number(s.average) || 0),
      borderColor: '#6366f1',
      backgroundColor: 'rgba(99,102,241,0.10)',
      tension: 0.4,
      fill: true,
      pointRadius: 4,
      pointHoverRadius: 6,
      pointBackgroundColor: '#6366f1',
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      borderWidth: 3,
    },
  ],
}))

const lineOpts = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top',
      align: 'start',
      labels: {
        font: { size: 12 },
        usePointStyle: true,
        boxWidth: 8,
        padding: 16,
      },
    },
    tooltip: {
      backgroundColor: '#1f2937',
      titleFont: { size: 12 },
      bodyFont: { size: 11 },
      padding: 10,
      cornerRadius: 8,
      displayColors: false,
      callbacks: {
        label: (context) => `${context.dataset.label}: ${context.raw}%`,
      },
    },
  },
  scales: {
    y: {
      min: 0,
      max: 100,
      grid: { color: '#f1f5f9', drawBorder: false },
      ticks: {
        color: '#94a3b8',
        font: { size: 10 },
        stepSize: 20,
      },
      title: {
        display: true,
        text: t('dashboard.scoreAxis'),
        color: '#94a3b8',
        font: { size: 10 },
      },
    },
    x: {
      grid: { display: false },
      ticks: {
        color: '#94a3b8',
        font: { size: 10 },
        maxRotation: 45,
        minRotation: 35,
      },
    },
  },
  layout: {
    padding: { top: 10, bottom: 10, left: 5, right: 5 },
  },
}))

// ======================
// DONUT CHART
// ======================
const gradeCounts = computed(() => {
  const counts = { A: 0, B: 0, C: 0, D: 0, F: 0 }

  if (!Array.isArray(scores.value)) {
    return counts
  }

  scores.value.forEach((s) => {
    if (s && s.grade && counts[s.grade] !== undefined) {
      counts[s.grade]++
    }
  })
  return counts
})

const totalGradeCount = computed(() => {
  if (!Array.isArray(scores.value)) return 0
  return Object.values(gradeCounts.value).reduce((a, b) => a + b, 0)
})

const donutData = computed(() => ({
  labels: ['A', 'B', 'C', 'D', 'F'].map((grade) => t('dashboard.grade', { grade })),
  datasets: [
    {
      data: [
        gradeCounts.value.A,
        gradeCounts.value.B,
        gradeCounts.value.C,
        gradeCounts.value.D,
        gradeCounts.value.F,
      ],
      backgroundColor: ['#22c55e', '#3b82f6', '#f59e0b', '#f97316', '#ef4444'],
      borderWidth: 0,
      hoverOffset: 6,
    },
  ],
}))

const donutOpts = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '68%',
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#1f2937',
      titleFont: { size: 12 },
      bodyFont: { size: 11 },
      padding: 10,
      cornerRadius: 8,
      callbacks: {
        label: (context) => {
          const total = context.dataset.data.reduce((a, b) => a + b, 0)
          const percentage = total > 0 ? ((context.raw / total) * 100).toFixed(1) : 0
          return `${context.label}: ${context.raw} (${percentage}%)`
        },
      },
    },
  },
}

const donutLegend = computed(() => [
  { label: 'A', color: '#22c55e', count: gradeCounts.value.A },
  { label: 'B', color: '#3b82f6', count: gradeCounts.value.B },
  { label: 'C', color: '#f59e0b', count: gradeCounts.value.C },
  { label: 'D', color: '#f97316', count: gradeCounts.value.D },
  { label: 'F', color: '#ef4444', count: gradeCounts.value.F },
])

// Chart.js keeps its own copy of options, so rebuild the charts when the
// language changes (axis titles, dataset labels, tooltips).
watch(locale, async () => {
  await nextTick()
  lineChartKey.value++
  donutChartKey.value++
})
</script>

<style scoped>
canvas {
  max-width: 100%;
  height: auto !important;
}

@media (max-width: 480px) {
  .stat-value {
    font-size: 1.5rem;
  }
}
</style>

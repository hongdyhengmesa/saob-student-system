<template>
  <div class="space-y-4 md:space-y-5 pb-16 md:pb-0">
    <!-- Alert Modal -->
    <div
      v-if="alertModal.show"
      class="modal-backdrop animate-fadeIn"
      @click.self="closeAlertModal"
    >
      <div class="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl animate-slideUp">
        <div
          class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full"
          :class="alertModal.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'"
        >
          <CheckCircleIcon v-if="alertModal.type === 'success'" class="h-6 w-6" />
          <ExclamationTriangleIcon v-else class="h-6 w-6" />
        </div>
        <h3 class="text-base font-bold text-gray-900">{{ alertModal.title }}</h3>
        <p class="mt-1.5 text-sm leading-relaxed text-gray-500">{{ alertModal.message }}</p>
        <button
          class="btn-primary mt-5 w-full justify-center"
          @click="closeAlertModal"
        >
          Got it
        </button>
      </div>
    </div>

    <!-- Page Header -->
    <header class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h2 class="text-2xl font-bold tracking-tight text-gray-900 md:text-[28px]">
          Score Management
        </h2>
        <p class="mt-1 text-sm text-gray-500">
          Manage monthly student results for <span class="font-medium text-gray-700">{{ selectedMonthLabel }} {{ selectedYear }}</span>.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <input ref="csvInput" type="file" accept=".csv" class="hidden" @change="importCSV" />

        <button
          v-if="canEdit"
          class="btn-outline"
          @click="csvInput.click()"
        >
          <ArrowUpTrayIcon class="h-4 w-4" />
          <span class="hidden sm:inline">Import CSV</span>
          <span class="sm:hidden">Import</span>
        </button>

        <div class="relative">
          <button
            ref="exportButtonRef"
            class="btn-outline"
            @click="toggleExportMenu"
          >
            <ArrowDownTrayIcon class="h-4 w-4" />
            <span class="hidden sm:inline">Export</span>
            <ChevronDownIcon class="h-3.5 w-3.5 text-gray-400" />
          </button>

          <Teleport to="body">
          <div
            v-if="showExportMenu"
            ref="exportMenuRef"
            :style="exportMenuStyle"
            class="fixed z-[120] w-60 overflow-hidden rounded-2xl border border-gray-100 bg-white p-1.5 shadow-xl animate-fadeIn"
          >
            <p class="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Export results
            </p>
            <div class="max-h-64 overflow-y-auto">
              <button
                v-for="c in classList"
                :key="c"
                class="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-indigo-50"
                @click="exportByClass(c)"
              >
                <span class="font-semibold text-gray-700">{{ c }}</span>
                <span class="text-xs text-gray-400">{{ getClassCount(c) }}</span>
              </button>
            </div>
            <div class="my-1 border-t border-gray-100"></div>
            <button
              class="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
              @click="exportAllClasses"
            >
              <ArrowDownTrayIcon class="h-4 w-4" />
              Export all classes
            </button>
          </div>
          </Teleport>
        </div>

        <button v-if="canEdit" class="btn-primary shadow-btn" @click="openAddModal()">
          <PlusIcon class="h-4 w-4" />
          <span class="hidden sm:inline">Add score</span>
          <span class="sm:hidden">Add</span>
        </button>
      </div>
    </header>

    <!-- Summary -->
    <section class="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <div class="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Recorded</p>
        <div class="mt-2 flex items-end justify-between gap-2">
          <p class="text-2xl font-bold tracking-tight text-gray-900">{{ monthlyScores.length }}</p>
          <span class="mb-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <ChartBarIcon class="h-4 w-4" />
          </span>
        </div>
        <p class="mt-1 text-xs text-gray-500">{{ selectedMonthLabel }} {{ selectedYear }}</p>
      </div>

      <div class="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Average</p>
        <div class="mt-2 flex items-end justify-between gap-2">
          <p class="text-2xl font-bold tracking-tight" :class="averageTone(periodAverage)">
            {{ periodAverage === null ? '—' : periodAverage + '%' }}
          </p>
          <span class="mb-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircleIcon class="h-4 w-4" />
          </span>
        </div>
        <p class="mt-1 text-xs text-gray-500">Scored students</p>
      </div>

      <div class="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Missing</p>
        <div class="mt-2 flex items-end justify-between gap-2">
          <p class="text-2xl font-bold tracking-tight" :class="scopedUnscoredStudents.length ? 'text-amber-600' : 'text-gray-900'">
            {{ scopedUnscoredStudents.length }}
          </p>
          <span class="mb-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <ExclamationTriangleIcon class="h-4 w-4" />
          </span>
        </div>
        <p class="mt-1 text-xs text-gray-500">Need score entry</p>
      </div>

      <div class="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Classes</p>
        <div class="mt-2 flex items-end justify-between gap-2">
          <p class="text-2xl font-bold tracking-tight text-gray-900">{{ classList.length }}</p>
          <span class="mb-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
            <AcademicCapIcon class="h-4 w-4" />
          </span>
        </div>
        <p class="mt-1 text-xs text-gray-500">Academic year</p>
      </div>
    </section>

    <!-- Filters -->
    <section class="rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div class="p-4 md:p-5">
        <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
          <div class="grid gap-3 sm:grid-cols-3">
            <div>
              <label class="section-label">Academic year</label>
              <select v-model.number="selectedYear" class="filter-select w-full">
                <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
              </select>
            </div>

            <div>
              <label class="section-label">Semester</label>
              <select
                :value="selectedSemester"
                class="filter-select w-full"
                @change="selectSemester(Number($event.target.value))"
              >
                <option v-for="s in semesterOptions" :key="s.value" :value="s.value">
                  {{ s.label }}
                </option>
              </select>
            </div>

            <div>
              <label class="section-label">Month</label>
              <select v-model.number="selectedMonth" class="filter-select w-full">
                <option v-for="m in monthsForSemester" :key="m.value" :value="m.value">
                  {{ m.label }} ({{ getMonthCount(m.value) }})
                </option>
              </select>
            </div>
          </div>

          <div>
            <label class="section-label">Search student</label>
            <div class="relative">
              <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                v-model="search"
                type="text"
                class="filter-input w-full pl-9"
                placeholder="Search by name..."
              />
            </div>
          </div>
        </div>

        <div class="mt-5 border-t border-gray-100 pt-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <label class="section-label !mb-0">Class</label>
            <div class="flex items-center gap-3 text-[11px] text-gray-500">
              <span>{{ scopedRoster.length }} enrolled</span>
              <span class="text-gray-300">•</span>
              <span :class="scopedUnscoredStudents.length ? 'font-medium text-amber-700' : 'font-medium text-emerald-700'">
                {{ scopedUnscoredStudents.length }} missing
              </span>
            </div>
          </div>

          <div class="mt-2 flex flex-wrap gap-2">
            <button
              class="chip"
              :class="!selectedClass ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200 hover:bg-gray-50'"
              @click="selectedClass = ''"
            >
              All classes
            </button>
            <button
              v-for="c in classList"
              :key="c"
              class="chip"
              :class="selectedClass === c ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200 hover:bg-gray-50'"
              @click="selectedClass = c"
            >
              {{ c }}
              <span class="text-[10px] font-medium opacity-60">{{ getClassCount(c) }}</span>
            </button>
          </div>
        </div>

        <div class="mt-4 border-t border-gray-100 pt-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              class="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-indigo-600"
              @click="showColumnSettings = !showColumnSettings"
            >
              <span>Display columns</span>
              <span class="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
                {{ visibleSubjects.length }}/{{ entrySubjects.length }}
              </span>
              <ChevronDownIcon class="h-4 w-4 text-gray-400 transition-transform" :class="showColumnSettings ? 'rotate-180' : ''" />
            </button>

            <p class="text-[11px] text-gray-400">
              Hidden subjects stay saved and included in totals.
            </p>
          </div>

          <div v-if="showColumnSettings" class="mt-3 rounded-xl border border-gray-100 bg-gray-50/70 p-3">
            <div class="mb-3 flex flex-wrap items-center gap-2">
              <button type="button" class="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700" @click="showCoreSubjectColumns">Core only</button>
              <span class="text-gray-300">|</span>
              <button type="button" class="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700" @click="showAllSubjectColumns">Show all</button>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="subject in entrySubjects"
                :key="subject.key"
                type="button"
                class="inline-flex items-center rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition"
                :class="selectedSubjectKeys.includes(subject.key)
                  ? 'border-indigo-200 bg-white text-indigo-700 shadow-sm'
                  : 'border-transparent bg-transparent text-gray-500 hover:bg-white hover:text-gray-700'"
                @click="toggleSubjectColumn(subject.key)"
              >
                {{ subject.short }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Mobile Card View -->
    <div class="space-y-3 md:hidden">
      <article v-for="sc in paginatedScores" :key="sc.id" class="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-gray-800">
              {{ sc.name }}<span v-if="sc.gender" class="ml-1 font-normal text-gray-400">({{ sc.gender }})</span>
            </p>
            <p class="mt-0.5 text-xs text-gray-400">{{ sc.class }}</p>
          </div>

          <span v-if="sc.has_score !== false" class="text-sm font-semibold tabular-nums text-gray-700">
            #{{ sc.rank }}
          </span>
          <span v-else class="badge-amber badge">Pending</span>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3 sm:grid-cols-4">
          <div v-for="subject in visibleSubjects" :key="subject.key" class="rounded-xl bg-gray-50 px-1 py-2 text-center">
            <p class="text-[10px] text-gray-400">{{ subject.short }}</p>
            <p class="mt-0.5 text-sm font-semibold" :class="scoreTone(sc[subject.key], subjectMaxScore(subject.key, sc.class))">
              {{ displayValue(sc[subject.key]) }}
            </p>
          </div>
        </div>

        <div class="mt-3 flex items-center justify-between rounded-xl bg-indigo-50/60 px-3 py-2">
          <div>
            <p class="text-[10px] text-gray-500">Total</p>
            <p class="text-sm font-bold text-gray-800">{{ displayValue(sc.total) }}</p>
          </div>
          <div class="text-center">
            <p class="text-[10px] text-gray-500">Average</p>
            <p class="text-sm font-bold" :class="averageTone(sc.average)">
              {{ displayValue(sc.average) }}<span v-if="sc.average !== null && sc.average !== undefined">%</span>
            </p>
          </div>
          <span v-if="sc.grade" class="badge text-xs" :class="gradeClass(sc.grade)">{{ sc.grade }}</span>
          <span v-else class="text-xs text-gray-400">—</span>
        </div>

        <div v-if="canEdit" class="mt-3 flex gap-2">
          <button
            v-if="sc.has_score === false"
            class="btn-primary btn-sm flex-1 justify-center"
            @click="enterScoreFor(sc)"
          >
            <PlusIcon class="h-3.5 w-3.5" />
            Enter score
          </button>
          <template v-else>
            <button class="btn-outline btn-sm flex-1 justify-center" @click="editScore(sc)">
              <PencilSquareIcon class="h-3.5 w-3.5" />
              Edit
            </button>
            <button class="btn-outline btn-sm justify-center text-rose-600 hover:bg-rose-50" @click="openDeleteModal(sc.id)">
              <TrashIcon class="h-3.5 w-3.5" />
            </button>
          </template>
        </div>
      </article>

      <div v-if="filtered.length === 0" class="rounded-2xl border border-gray-200/80 bg-white p-10 text-center shadow-sm">
        <div class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gray-50 text-gray-400">
          <ChartBarIcon class="h-7 w-7" />
        </div>
        <p class="font-semibold text-gray-800">No results found</p>
        <p class="mt-1 text-sm text-gray-500">Try another month, class, or search term.</p>
      </div>
    </div>

    <!-- Desktop Table View -->
    <section class="hidden overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm md:block">
      <div class="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3.5 md:px-5">
        <div>
          <h3 class="text-sm font-bold text-gray-900">Student results</h3>
          <p class="mt-0.5 text-xs text-gray-500">
            {{ selectedMonthLabel }} {{ selectedYear }} · {{ filtered.length }} student{{ filtered.length === 1 ? '' : 's' }}
            <span class="mx-1.5 text-gray-300">·</span>
            <span>{{ fullMarksLabel }}</span>
          </p>
        </div>
        <div v-if="selectedClass" class="hidden sm:flex items-center gap-2 text-xs text-gray-500">
          <span class="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">
            {{ selectedClass }}
          </span>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="data-table min-w-[1180px]">
          <thead>
            <tr class="bg-gray-50/70">
              <th class="w-12 px-3 py-3 text-center text-[11px] font-semibold text-gray-500 whitespace-nowrap">#</th>
              <th class="min-w-[190px] px-3 py-3 text-left text-[11px] font-semibold text-gray-500 whitespace-nowrap">Student</th>
              <th class="w-24 px-3 py-3 text-left text-[11px] font-semibold text-gray-500 whitespace-nowrap">Class</th>
              <th
                v-for="subject in visibleSubjects"
                :key="subject.key"
                class="px-2 py-3 text-center text-[11px] font-semibold text-gray-500 whitespace-nowrap"
              >
                {{ subject.short }}
              </th>
              <th class="px-2 py-3 text-center text-[11px] font-semibold text-gray-500 whitespace-nowrap">Total</th>
              <th class="px-2 py-3 text-center text-[11px] font-semibold text-gray-500 whitespace-nowrap">Average</th>
              <th class="px-2 py-3 text-center text-[11px] font-semibold text-gray-500 whitespace-nowrap">Grade</th>
              <th class="px-2 py-3 text-center text-[11px] font-semibold text-gray-500 whitespace-nowrap">Rank</th>
              <th class="w-28 px-3 py-3 text-center text-[11px] font-semibold text-gray-500 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr
              v-for="(sc, index) in paginatedScores"
              :key="sc.id"
              class="transition-colors hover:bg-indigo-50/30"
            >
              <td class="px-3 py-3 text-center text-xs font-medium text-gray-400">
                {{ startIndex + index + 1 }}
              </td>
              <td class="px-3 py-3">
                <div class="flex items-center gap-2 min-w-0">
                  <p class="truncate text-sm font-medium text-gray-800">
                    {{ sc.name }}<span v-if="sc.gender" class="ml-1 font-normal text-gray-400">({{ sc.gender }})</span>
                  </p>
                  <span v-if="sc.has_score === false" class="badge-amber badge !px-2 !py-0.5 !text-[10px]">
                    Pending
                  </span>
                </div>
              </td>
              <td class="px-3 py-3">
                <span class="badge-indigo badge">{{ sc.class }}</span>
              </td>
              <td
                v-for="subject in visibleSubjects"
                :key="subject.key"
                class="px-2 py-3 text-center text-sm font-medium tabular-nums"
                :class="scoreTone(sc[subject.key], subjectMaxScore(subject.key, sc.class))"
              >
                {{ displayValue(sc[subject.key]) }}
              </td>
              <td class="px-2 py-3 text-center text-sm font-medium tabular-nums text-gray-700">
                {{ displayValue(sc.total) }}
              </td>
              <td class="px-2 py-3 text-center text-sm font-medium tabular-nums" :class="averageTone(sc.average)">
                {{ displayValue(sc.average) }}<span v-if="sc.average !== null && sc.average !== undefined">%</span>
              </td>
              <td class="px-2 py-3 text-center text-sm font-medium tabular-nums">
                <span
                  v-if="sc.grade"
                  class="font-semibold"
                  :class="{
                    'text-emerald-600': sc.grade === 'A',
                    'text-blue-600': sc.grade === 'B',
                    'text-amber-600': sc.grade === 'C',
                    'text-orange-600': sc.grade === 'D',
                    'text-rose-600': sc.grade === 'F',
                    'text-gray-700': !['A', 'B', 'C', 'D', 'F'].includes(sc.grade),
                  }"
                >{{ sc.grade }}</span>
                <span v-else class="text-gray-300">—</span>
              </td>
              <td class="px-2 py-3 text-center text-sm font-medium tabular-nums text-gray-700">
                <span v-if="sc.has_score !== false">#{{ sc.rank }}</span>
                <span v-else class="text-gray-300">—</span>
              </td>
              <td class="px-3 py-3">
                <div v-if="canEdit && sc.has_score === false" class="flex justify-center">
                  <button class="btn-primary btn-sm whitespace-nowrap" @click="enterScoreFor(sc)">
                    <PlusIcon class="h-3.5 w-3.5" />
                    Enter score
                  </button>
                </div>
                <div v-else-if="canEdit" class="flex items-center justify-center gap-1">
                  <button class="icon-btn text-indigo-600 hover:bg-indigo-50" title="Edit score" @click="editScore(sc)">
                    <PencilSquareIcon class="h-4 w-4" />
                  </button>
                  <button class="icon-btn text-rose-500 hover:bg-rose-50" title="Delete score" @click="openDeleteModal(sc.id)">
                    <TrashIcon class="h-4 w-4" />
                  </button>
                </div>
                <span v-else class="text-xs text-gray-400">—</span>
              </td>
            </tr>

            <tr v-if="filtered.length === 0">
              <td :colspan="visibleSubjects.length + 8" class="py-16 text-center">
                <div class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                  <ChartBarIcon class="h-7 w-7" />
                </div>
                <p class="font-semibold text-gray-700">No results found</p>
                <p class="mt-1 text-xs text-gray-400">Try another month, class, or search term.</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        v-if="filtered.length > 0"
        class="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <p class="text-xs text-gray-500">
          Showing <span class="font-semibold text-gray-700">{{ startIndex + 1 }}&ndash;{{ endIndex }}</span>
          of <span class="font-semibold text-gray-700">{{ filtered.length }}</span> students
        </p>

        <div class="flex items-center gap-1">
          <button class="page-btn" :disabled="currentPage === 1" :class="currentPage === 1 ? 'text-gray-300' : 'text-gray-600 hover:bg-white hover:text-indigo-600'" @click="prevPage">
            <ChevronLeftIcon class="h-4 w-4" />
          </button>
          <button
            v-for="page in displayedPages"
            :key="page"
            class="page-btn"
            :class="currentPage === page ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-500 hover:bg-white hover:text-indigo-600'"
            @click="goToPage(page)"
          >
            {{ page }}
          </button>
          <button class="page-btn" :disabled="currentPage === totalPages" :class="currentPage === totalPages ? 'text-gray-300' : 'text-gray-600 hover:bg-white hover:text-indigo-600'" @click="nextPage">
            <ChevronRightIcon class="h-4 w-4" />
          </button>
        </div>

        <div class="flex items-center gap-2 text-xs text-gray-500">
          <label for="score-page-size">Rows per page</label>
          <select id="score-page-size" v-model.number="itemsPerPage" class="filter-select !px-2 !py-1 text-xs">
            <option :value="5">5</option>
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </div>
      </div>
    </section>

    <!-- Add / Edit Modal -->
    <div v-if="showModal" class="modal-backdrop animate-fadeIn" @click.self="closeModal">
      <div class="modal-panel">
        <div class="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gray-100 bg-white/95 px-5 py-4 backdrop-blur">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-widest text-indigo-500">Student result</p>
            <h3 class="mt-0.5 text-lg font-bold text-gray-900">
              {{ editingId ? 'Edit score' : 'Add score' }}
            </h3>
          </div>
          <button class="icon-btn text-gray-400 hover:bg-gray-100 hover:text-gray-700" @click="closeModal">
            <XMarkIcon class="h-5 w-5" />
          </button>
        </div>

        <div class="space-y-6 px-5 py-5">
          <!-- Preview -->
          <div
            v-if="form.name && form.class"
            class="flex flex-col gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="min-w-0">
              <p class="truncate font-semibold text-gray-800">{{ form.name }}</p>
              <p class="mt-0.5 text-xs text-gray-500">
                {{ form.class }} &middot; {{ monthLabel(form.month) }} {{ form.year }}
              </p>
            </div>
            <div class="flex items-center gap-4 sm:text-right">
              <div>
                <p class="text-[10px] text-gray-500">Average</p>
                <p class="text-lg font-bold" :class="averageTone(calculatePreviewAverage())">
                  {{ calculatePreviewAverage() }}%
                </p>
              </div>
              <span class="badge text-sm" :class="gradeClass(calculatePreviewGrade())">
                {{ calculatePreviewGrade() }}
              </span>
            </div>
          </div>

          <!-- Student & Period -->
          <section>
            <h4 class="section-title mb-3">Student &amp; period</h4>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label class="field-label">Class <span class="text-rose-500">*</span></label>
                <select v-model="form.class" class="field-input" :class="{ '!border-rose-400': formErrors.class }" @change="validateField('class')">
                  <option value="">Select class</option>
                  <option v-for="c in classList" :key="c" :value="c">{{ c }}</option>
                </select>
                <p v-if="formErrors.class" class="mt-1 text-xs text-rose-600">{{ formErrors.class }}</p>
              </div>

              <div>
                <label class="field-label">Student <span class="text-rose-500">*</span></label>
                <select
                  v-if="!manualName"
                  v-model.number="form.student_id"
                  class="field-input"
                  :class="{ '!border-rose-400': formErrors.student_id }"
                  @change="onStudentSelected(form.student_id)"
                >
                  <option value="">Select enrolled student</option>
                  <option v-for="s in studentsForClass(form.class)" :key="s.id" :value="Number(s.id)">
                    {{ studentDisplayName(s) }}
                  </option>
                </select>
                <input
                  v-else
                  v-model="form.name"
                  type="text"
                  class="field-input"
                  :class="{ '!border-rose-400': formErrors.name }"
                  placeholder="Enter student name"
                  @blur="validateField('name')"
                />
                <button type="button" class="mt-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700" @click="toggleManualName">
                  {{ manualName ? 'Choose enrolled student' : 'Enter name manually' }}
                </button>
                <p v-if="formErrors.student_id" class="mt-1 text-xs text-rose-600">{{ formErrors.student_id }}</p>
                <p v-if="formErrors.name" class="mt-1 text-xs text-rose-600">{{ formErrors.name }}</p>
              </div>

              <div>
                <label class="field-label">Gender <span class="text-rose-500">*</span></label>
                <select v-model="form.gender" class="field-input" :class="{ '!border-rose-400': formErrors.gender }" @change="validateField('gender')">
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
                <p v-if="formErrors.gender" class="mt-1 text-xs text-rose-600">{{ formErrors.gender }}</p>
              </div>

              <div>
                <label class="field-label">Month <span class="text-rose-500">*</span></label>
                <select v-model.number="form.month" class="field-input" :class="{ '!border-rose-400': formErrors.month }" @change="validateField('month')">
                  <option v-for="m in allMonths" :key="m.value" :value="m.value">{{ m.label }}</option>
                </select>
                <p class="mt-1 text-[11px] text-gray-400">Semester {{ semesterForMonth(form.month) }}</p>
                <p v-if="formErrors.month" class="mt-1 text-xs text-rose-600">{{ formErrors.month }}</p>
              </div>

              <div>
                <label class="field-label">Year <span class="text-rose-500">*</span></label>
                <input v-model.number="form.year" type="number" min="2000" max="2100" class="field-input" :class="{ '!border-rose-400': formErrors.year }" @input="validateField('year')" />
                <p v-if="formErrors.year" class="mt-1 text-xs text-rose-600">{{ formErrors.year }}</p>
              </div>
            </div>
          </section>

          <!-- Subject Scores -->
          <section>
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 class="section-title">Subject scores</h4>
                <p class="mt-0.5 text-[11px] text-gray-400">
                  Entering {{ visibleSubjects.length }} subject{{ visibleSubjects.length === 1 ? '' : 's' }}. Use “Subject columns” on the page to focus the form.
                </p>
              </div>
              <span class="text-xs text-gray-400">Maximum {{ totalMaxScore(form.class) }} points</span>
            </div>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div v-for="subject in visibleSubjects" :key="subject.key">
                <label class="field-label">
                  {{ subject.label }}
                  <span class="font-normal text-gray-400">(0&ndash;{{ subjectMaxScore(subject.key, form.class) }})</span>
                </label>
                <input
                  v-model.number="form[subject.key]"
                  type="number"
                  min="0"
                  :max="subjectMaxScore(subject.key, form.class)"
                  class="field-input"
                  :class="{ '!border-rose-400': formErrors[subject.key] }"
                  @input="validateField(subject.key)"
                />
                <p v-if="formErrors[subject.key]" class="mt-1 text-xs text-rose-600">
                  {{ formErrors[subject.key] }}
                </p>
              </div>
            </div>
          </section>
        </div>

        <div class="sticky bottom-0 flex items-center justify-end gap-2 border-t border-gray-100 bg-white/95 px-5 py-4 backdrop-blur">
          <button class="btn-outline" @click="closeModal">Cancel</button>
          <button class="btn-primary shadow-btn" @click="addScore">
            {{ editingId ? 'Update score' : 'Save score' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Delete Modal -->
    <div v-if="showDeleteModal" class="modal-backdrop animate-fadeIn" @click.self="closeDeleteModal">
      <div class="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl animate-slideUp">
        <div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <TrashIcon class="h-6 w-6" />
        </div>
        <h3 class="text-base font-bold text-gray-900">Delete score?</h3>
        <p class="mt-1.5 text-sm leading-relaxed text-gray-500">
          This result will be permanently removed. This action cannot be undone.
        </p>
        <div class="mt-5 flex gap-2">
          <button class="btn-outline flex-1 justify-center" @click="closeDeleteModal">Cancel</button>
          <button class="btn bg-rose-600 text-white hover:bg-rose-700 flex-1 justify-center" @click="confirmDelete">
            Delete
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Floating Add Button -->
    <button
      v-if="canEdit && !showModal && !loading"
      class="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-btn transition hover:bg-indigo-700 md:hidden"
      @click="openAddModal()"
    >
      <PlusIcon class="h-5 w-5" />
    </button>

    <ActionDialog v-bind="actionDialog" @confirm="confirmAction" @cancel="closeActionDialog" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  PlusIcon,
  ArrowUpTrayIcon,
  ArrowDownTrayIcon,
  PencilSquareIcon,
  TrashIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  ChartBarIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  AcademicCapIcon,
} from '@heroicons/vue/24/outline'
import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import {
  getScores,
  getScoreRoster,
  createScore,
  updateScore,
  removeScore,
} from '../services/scoreService'
import { getApiErrorMessage } from '../services/api'
import { getClasses } from '../services/classService'
import { getStudents } from '../services/studentService'
import { getTeacher, getTeachers } from '../services/teacherService'
import { getUser } from '../utils/auth'
import { canManageAcademic } from '../utils/permissions'
import {
  SCORE_SUBJECTS,
  subjectMaxScore,
  totalMaxScore,
  scoreKeyForSubject,
} from '../utils/scoreRules'

const SUBJECTS = SCORE_SUBJECTS

const canEdit = canManageAcademic()
const currentUser = getUser()
const teacherSubjectKeys = ref(null)
const selectedSubjectKeys = ref(SUBJECTS.map((s) => s.key))
const showColumnSettings = ref(false)

const entrySubjects = computed(() => {
  if (!teacherSubjectKeys.value) return SUBJECTS
  const allowed = new Set(teacherSubjectKeys.value)
  const filtered = SUBJECTS.filter((subject) => allowed.has(subject.key))
  return filtered.length ? filtered : SUBJECTS
})

const visibleSubjects = computed(() => {
  const base = entrySubjects.value
  const picked = base.filter((subject) => selectedSubjectKeys.value.includes(subject.key))
  return picked.length ? picked : base
})

const toggleSubjectColumn = (key) => {
  const idx = selectedSubjectKeys.value.indexOf(key)
  if (idx >= 0) {
    if (selectedSubjectKeys.value.length === 1) return
    selectedSubjectKeys.value = selectedSubjectKeys.value.filter((k) => k !== key)
  } else {
    selectedSubjectKeys.value = [...selectedSubjectKeys.value, key]
  }
}

const showAllSubjectColumns = () => {
  selectedSubjectKeys.value = entrySubjects.value.map((s) => s.key)
}

const showCoreSubjectColumns = () => {
  const core = entrySubjects.value.filter((s) => ['math', 'khmer', 'english'].includes(s.key)).map((s) => s.key)
  selectedSubjectKeys.value = core.length ? core : entrySubjects.value.map((s) => s.key)
}

const {
  actionDialog,
  askAction,
  confirmAction,
  closeActionDialog,
} = useActionDialog()

// Alert Modal State
const alertModal = ref({
  show: false,
  type: 'success',
  title: '',
  message: ''
})

const showAlertModal = (type, title, message) => {
  alertModal.value = { show: true, type, title, message }
}

const closeAlertModal = () => {
  alertModal.value.show = false
}

// Data
const scores = ref([])
const search = ref('')
const selectedClass = ref('')
const showModal = ref(false)
const editingId = ref(null)
const showDeleteModal = ref(false)
const deletingId = ref(null)
const csvInput = ref(null)
const loading = ref(false)
const showExportMenu = ref(false)
const exportButtonRef = ref(null)
const exportMenuRef = ref(null)
const exportMenuStyle = ref({})
const manualName = ref(false)

// Keep the export popover on-screen on phones/tablets: it is teleported to
// <body> and clamped to the viewport instead of hanging off a wrapped button.
const toggleExportMenu = () => {
  if (!showExportMenu.value) {
    const rect = exportButtonRef.value?.getBoundingClientRect()
    if (rect) {
      const menuWidth = 240
      const left = Math.max(
        8,
        Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8),
      )
      exportMenuStyle.value = {
        top: `${rect.bottom + 8}px`,
        left: `${left}px`,
      }
    }
  }
  showExportMenu.value = !showExportMenu.value
}

// ======================
// PERIOD (MONTH / SEMESTER / YEAR)
// ======================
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

// Semester 1 = January - June, Semester 2 = July - December
const semesterForMonth = (month) => (Number(month) <= 6 ? 1 : 2)
const monthLabel = (month) =>
  MONTHS.find((m) => m.value === Number(month))?.label || ''

const now = new Date()
const currentYear = now.getFullYear()
const currentMonth = now.getMonth() + 1

const selectedYear = ref(currentYear)
const selectedSemester = ref(semesterForMonth(currentMonth))
const selectedMonth = ref(currentMonth)

const fullMarksLabel = computed(() =>
  selectedClass.value
    ? `${totalMaxScore(selectedClass.value)} pts for ${selectedClass.value}`
    : '450 pts (Grades 7–8) · 455 pts (Grade 9) · 400 pts (other grades)',
)

const allMonths = MONTHS

const semesterOptions = [
  { value: 1, label: 'Semester 1' },
  { value: 2, label: 'Semester 2' },
]

const monthsForSemester = computed(() =>
  MONTHS.filter((m) =>
    selectedSemester.value === 1 ? m.value <= 6 : m.value >= 7,
  ),
)

const selectedMonthLabel = computed(() => monthLabel(selectedMonth.value))

const yearOptions = computed(() => {
  const years = []
  for (let year = currentYear + 1; year >= currentYear - 5; year--) {
    years.push(year)
  }
  return years
})

const selectSemester = (semester) => {
  selectedSemester.value = semester
  const months = semester === 1 ? [1, 2, 3, 4, 5, 6] : [7, 8, 9, 10, 11, 12]
  if (!months.includes(selectedMonth.value)) {
    selectedMonth.value = months[0]
  }
}

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(10)

// Classes and enrolled students (loaded from the API)
const classes = ref([])
const students = ref([])
const roster = ref([])

const classList = computed(() => classes.value.map((c) => c.name))

const fetchClasses = async () => {
  try {
    const response = await getClasses()
    classes.value = Array.isArray(response.data) ? response.data : []
  } catch (error) {
    console.error('Failed to load classes:', error)
    classes.value = []
  }
}

const fetchStudents = async () => {
  try {
    const response = await getStudents()
    students.value = Array.isArray(response.data) ? response.data : []
  } catch (error) {
    console.error('Failed to load students:', error)
    students.value = []
  }
}

const studentDisplayName = (student) =>
  `${student.first_name || ''} ${student.last_name || ''}`.trim()

const studentsForClass = (className) => {
  const classId = classes.value.find((c) => c.name === className)?.id
  if (classId === undefined) return []
  return students.value.filter(
    (student) => Number(student.class_id) === Number(classId),
  )
}

const fetchRoster = async () => {
  try {
    const response = await getScoreRoster({
      month: selectedMonth.value,
      year: selectedYear.value,
    })
    roster.value = Array.isArray(response.data) ? response.data : []
  } catch (error) {
    console.error('Failed to load enrolled students:', error)
    roster.value = []
  }
}

const unscoredStudents = computed(() =>
  roster.value.filter((item) => !item.has_score),
)

const scopedRoster = computed(() =>
  selectedClass.value
    ? roster.value.filter((item) => item.class_name === selectedClass.value)
    : roster.value,
)

const scopedUnscoredStudents = computed(() =>
  selectedClass.value
    ? unscoredStudents.value.filter((item) => item.class_name === selectedClass.value)
    : unscoredStudents.value,
)

// Reset page when filters change
watch(search, () => {
  currentPage.value = 1
})

watch([selectedClass, selectedMonth, selectedSemester], () => {
  currentPage.value = 1
  fetchRoster()
})

// Form errors
const formErrors = ref({
  student_id: '',
  name: '',
  class: '',
  gender: '',
  month: '',
  year: '',
  math: '',
  khmer: '',
  physics: '',
  chemistry: '',
  biology: '',
  geography: '',
  history: '',
  english: ''
})

// Form
const form = ref({
  student_id: null,
  name: '',
  class: '',
  gender: '',
  month: currentMonth,
  year: currentYear,
  math: 0,
  khmer: 0,
  physics: 0,
  chemistry: 0,
  biology: 0,
  geography: 0,
  history: 0,
  english: 0,
})

// Fetch Scores
const fetchScores = async () => {
  try {
    loading.value = true
    const response = await getScores({ year: selectedYear.value })
    const fetchedScores = response.data.map((s) => ({
      id: s.id,
      student_id: s.student_id ?? null,
      name: s.student_name,
      class: s.class_name,
      gender: s.gender,
      month: Number(s.month) || 1,
      semester:
        Number(s.semester) || semesterForMonth(Number(s.month) || 1),
      year: Number(s.year) || selectedYear.value,
      math: Number(s.math),
      khmer: Number(s.khmer),
      physics: Number(s.physics),
      chemistry: Number(s.chemistry),
      biology: Number(s.biology),
      geography: Number(s.geography),
      history: Number(s.history),
      english: Number(s.english),
      total: Number(s.total),
      average: Number(s.average),
      grade: s.grade,
      rank: s.rank,
    }))
    scores.value = fetchedScores

    // If the selected month has no results, open the latest month that does
    // so existing data is visible on first load.
    if (fetchedScores.length > 0) {
      const hasSelectedMonth = fetchedScores.some(
        (s) => s.month === selectedMonth.value && s.year === selectedYear.value,
      )
      if (!hasSelectedMonth) {
        const latestMonth = fetchedScores.reduce(
          (latest, s) => Math.max(latest, s.month),
          0,
        )
        selectedMonth.value = latestMonth
        selectedSemester.value = semesterForMonth(latestMonth)
      }
    }
  } catch (error) {
    console.error('Fetch Error:', error)
    showAlertModal('error', 'Error', 'Failed to load scores')
  } finally {
    loading.value = false
  }
}

// Reload when the academic year changes
watch(selectedYear, async () => {
  currentPage.value = 1
  await fetchScores()
  await fetchRoster()
})

// Results belonging to the selected month
const monthlyScores = computed(() =>
  scores.value.filter(
    (s) =>
      Number(s.month) === selectedMonth.value &&
      Number(s.year) === selectedYear.value,
  ),
)

const periodAverage = computed(() => {
  const values = monthlyScores.value
    .map((s) => Number(s.average))
    .filter((value) => Number.isFinite(value))
  if (!values.length) return null
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
})

// Enrolled students without a result yet still appear in the score list with
// empty marks, so their names are ready to fill in.
const pendingScoreRows = computed(() =>
  unscoredStudents.value.map((item) => ({
    id: `pending-${item.student_id}`,
    student_id: item.student_id,
    name: item.student_name,
    class: item.class_name,
    gender: item.gender,
    month: item.month,
    semester: item.semester,
    year: item.year,
    math: null,
    khmer: null,
    physics: null,
    chemistry: null,
    biology: null,
    geography: null,
    history: null,
    english: null,
    total: null,
    average: null,
    grade: null,
    rank: null,
    has_score: false,
  })),
)

// Computed - Filtered & Sorted
const filtered = computed(() => {
  let result = [...monthlyScores.value, ...pendingScoreRows.value].filter((s) => {
    const matchSearch = !search.value || String(s.name || '').toLowerCase().includes(search.value.toLowerCase())
    const matchClass = !selectedClass.value || s.class === selectedClass.value
    return matchSearch && matchClass
  })

  // Ranks are stored per class and month by the API; unscored students come last.
  result.sort((a, b) => {
    if (a.class !== b.class) return String(a.class || '').localeCompare(String(b.class || ''))
    return (Number(a.rank) || 999) - (Number(b.rank) || 999)
  })
  return result
})

// Pagination Computed
const totalPages = computed(() => Math.ceil(filtered.value.length / itemsPerPage.value))
const startIndex = computed(() => (currentPage.value - 1) * itemsPerPage.value)
const endIndex = computed(() => Math.min(startIndex.value + itemsPerPage.value, filtered.value.length))
const paginatedScores = computed(() => filtered.value.slice(startIndex.value, endIndex.value))

// Displayed page numbers
const displayedPages = computed(() => {
  const total = totalPages.value
  const current = currentPage.value
  const delta = 2
  const range = []
  const rangeWithDots = []
  let l

  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
      range.push(i)
    }
  }

  range.forEach((i) => {
    if (l) {
      if (i - l === 2) {
        rangeWithDots.push(l + 1)
      } else if (i - l !== 1) {
        rangeWithDots.push('...')
      }
    }
    rangeWithDots.push(i)
    l = i
  })

  return rangeWithDots
})

// Pagination Methods
const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--
  }
}

const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
  }
}

const goToPage = (page) => {
  if (page !== '...') {
    currentPage.value = page
  }
}

// Get class count for the selected month (including students not scored yet)
const getClassCount = (className) => {
  return [...monthlyScores.value, ...pendingScoreRows.value].filter(
    s => s.class === className,
  ).length
}

// Get result count for any month in the selected year
const getMonthCount = (month) => {
  return scores.value.filter(s => Number(s.month) === month).length
}

// Validation
const validateField = (field) => {
  switch(field) {
    case 'student_id':
      if (!form.value.student_id) formErrors.value.student_id = 'Select an enrolled student'
      else formErrors.value.student_id = ''
      break
    case 'name':
      if (!form.value.name.trim()) formErrors.value.name = 'Student name is required'
      else if (form.value.name.length < 2) formErrors.value.name = 'Name must be at least 2 characters'
      else formErrors.value.name = ''
      break
    case 'class':
      if (!form.value.class) formErrors.value.class = 'Class is required'
      else formErrors.value.class = ''
      break
    case 'gender':
      if (!form.value.gender) formErrors.value.gender = 'Gender is required'
      else formErrors.value.gender = ''
      break
    case 'month':
      if (!form.value.month || form.value.month < 1 || form.value.month > 12) {
        formErrors.value.month = 'Select a month between January and December'
      } else {
        formErrors.value.month = ''
      }
      break
    case 'year':
      if (!form.value.year || form.value.year < 2000 || form.value.year > 2100) {
        formErrors.value.year = 'Enter a year between 2000 and 2100'
      } else {
        formErrors.value.year = ''
      }
      break
    default: {
      const subject = SUBJECTS.find((item) => item.key === field)
      if (!subject) break

      const max = subjectMaxScore(field, form.value.class)
      if (form.value[field] < 0 || form.value[field] > max) {
        formErrors.value[field] = `${subject.label} score must be between 0 and ${max}`
      } else {
        formErrors.value[field] = ''
      }
      break
    }
  }
}

const validateScores = () => {
  let isValid = true
  const fields = [
    manualName.value ? 'name' : 'student_id',
    'class', 'gender', 'month', 'year',
    ...SUBJECTS.map((subject) => subject.key),
  ]
  for (const field of fields) {
    validateField(field)
    if (formErrors.value[field]) isValid = false
  }
  return isValid
}

// Add/Update Score
const addScore = async () => {
  try {
    if (!validateScores()) {
      showAlertModal('error', 'Validation Error', 'Please fix the validation errors before submitting')
      return
    }

    const payload = {
      ...(manualName.value ? {} : { student_id: Number(form.value.student_id) }),
      student_name: form.value.name,
      class_name: form.value.class,
      gender: form.value.gender,
      month: Number(form.value.month),
      year: Number(form.value.year),
      math: Number(form.value.math),
      khmer: Number(form.value.khmer),
      physics: Number(form.value.physics),
      chemistry: Number(form.value.chemistry),
      biology: Number(form.value.biology),
      geography: Number(form.value.geography),
      history: Number(form.value.history),
      english: Number(form.value.english),
    }

    const isEditing = Boolean(editingId.value)
    const savedId = editingId.value
    const displayName = form.value.name

    const performSave = async () => {
      try {
        if (isEditing) {
          await updateScore(savedId, payload)
        } else {
          await createScore(payload)
        }

        // Jump to the saved month so the result is visible immediately
        selectedYear.value = Number(form.value.year)
        selectedSemester.value = semesterForMonth(form.value.month)
        selectedMonth.value = Number(form.value.month)

        await fetchScores()
        await fetchRoster()
        closeModal()
        showAlertModal(
          'success',
          'Success',
          isEditing
            ? 'Score updated successfully!'
            : 'Score added successfully!',
        )
      } catch (error) {
        console.error('Save Error:', error)
        showAlertModal('error', 'Error', getApiErrorMessage(error, 'Failed to save score'))
      }
    }

    if (isEditing) {
      askAction({
        title: 'Confirm update',
        message: `Update the score for ${displayName}?`,
        confirmText: 'Save',
        onConfirm: performSave,
      })
    } else {
      await performSave()
    }
  } catch (error) {
    console.error('Save Error:', error)
    showAlertModal('error', 'Error', getApiErrorMessage(error, 'Failed to save score'))
  }
}

// Calculations
const calculatePreviewTotal = () =>
  SUBJECTS.reduce((sum, subject) => sum + (Number(form.value[subject.key]) || 0), 0)

const calculatePreviewAverage = () =>
  Math.round((calculatePreviewTotal() / totalMaxScore(form.value.class)) * 100)

const calculatePreviewGrade = () => {
  const avg = calculatePreviewAverage()
  if (avg >= 90) return 'A'
  if (avg >= 80) return 'B'
  if (avg >= 70) return 'C'
  if (avg >= 60) return 'D'
  return 'F'
}

// Export Functions
const downloadCSV = (data, filename) => {
  const headers = ['Student Name', 'Class', 'Gender', 'Month', 'Year', 'Semester', 'Math', 'Khmer', 'Physics', 'Chemistry', 'Biology', 'Geography', 'History', 'English', 'Total', 'Average (%)', 'Grade', 'Rank']
  const rows = data.map(student => [
    student.name, student.class, student.gender, monthLabel(student.month), student.year, student.semester,
    student.math, student.khmer,
    student.physics, student.chemistry, student.biology, student.geography,
    student.history, student.english, student.total, student.average, student.grade, student.rank
  ])
  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const periodSlug = () => `${monthLabel(selectedMonth.value)}-${selectedYear.value}`

const exportByClass = (className) => {
  const students = monthlyScores.value.filter(s => s.class === className)
  if (students.length === 0) {
    showAlertModal('error', 'No Data', `No results for class ${className} in ${selectedMonthLabel.value} ${selectedYear.value}`)
    return
  }
  const filename = `scores_${className}_${periodSlug()}.csv`
  downloadCSV(students, filename)
  showExportMenu.value = false
  showAlertModal('success', 'Export Complete', `Exported ${students.length} results from class ${className} for ${selectedMonthLabel.value} ${selectedYear.value}`)
}

const exportAllClasses = () => {
  let totalExported = 0
  for (const className of classList.value) {
    const students = monthlyScores.value.filter(s => s.class === className)
    if (students.length > 0) {
      const filename = `scores_${className}_${periodSlug()}.csv`
      downloadCSV(students, filename)
      totalExported += students.length
    }
  }
  if (totalExported === 0) {
    showAlertModal('error', 'No Data', `No results for ${selectedMonthLabel.value} ${selectedYear.value}`)
    return
  }
  showExportMenu.value = false
  showAlertModal('success', 'Export Complete', `Exported ${totalExported} results for ${selectedMonthLabel.value} ${selectedYear.value}`)
}

// CSV Import
const importCSV = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  if (!file.name.endsWith('.csv')) {
    showAlertModal('error', 'Invalid File', 'Please upload a CSV file')
    return
  }

  try {
    const text = await file.text()
    const lines = text.split('\n')
    let imported = 0
    let errors = 0

    const header = (lines[0] || '')
      .split(',')
      .map((value) => value.trim().toLowerCase())

    const columnIndex = (name, fallback) => {
      const index = header.indexOf(name)
      return index === -1 ? fallback : index
    }

    // New exports include Month / Year columns. Older files without them use
    // the month and year currently open in the page.
    const monthIndex = columnIndex('month', -1)
    const yearIndex = columnIndex('year', -1)

    const parseMonth = (value) => {
      if (value === undefined || value === null || value === '') {
        return selectedMonth.value
      }
      const numeric = Number(value)
      if (numeric >= 1 && numeric <= 12) return numeric
      const match = MONTHS.find(
        (month) => month.label.toLowerCase() === String(value).trim().toLowerCase(),
      )
      return match ? match.value : selectedMonth.value
    }

    const parseYear = (value) => {
      const numeric = Number(value)
      return numeric >= 2000 && numeric <= 2100 ? numeric : selectedYear.value
    }

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue

      const values = line.split(',')
      if (values.length >= 11) {
        const payload = {
          student_name: values[columnIndex('student name', 0)]?.trim(),
          class_name: values[columnIndex('class', 1)]?.trim(),
          gender: values[columnIndex('gender', 2)]?.trim(),
          month: monthIndex === -1 ? selectedMonth.value : parseMonth(values[monthIndex]),
          year: yearIndex === -1 ? selectedYear.value : parseYear(values[yearIndex]),
          math: Number(values[columnIndex('math', 3)]) || 0,
          khmer: Number(values[columnIndex('khmer', 4)]) || 0,
          physics: Number(values[columnIndex('physics', 5)]) || 0,
          chemistry: Number(values[columnIndex('chemistry', 6)]) || 0,
          biology: Number(values[columnIndex('biology', 7)]) || 0,
          geography: Number(values[columnIndex('geography', 8)]) || 0,
          history: Number(values[columnIndex('history', 9)]) || 0,
          english: Number(values[columnIndex('english', 10)]) || 0,
        }

        // Full marks depend on the class grade. Skip rows that would be
        // rejected by the API instead of aborting the whole import.
        const invalidSubject = SUBJECTS.find((subject) => {
          const value = Number(payload[subject.key])
          return (
            !Number.isFinite(value) ||
            value < 0 ||
            value > subjectMaxScore(subject.key, payload.class_name)
          )
        })
        if (invalidSubject) {
          errors++
          continue
        }

        // Link imported rows to enrolled students when the names match so
        // future score entry keeps using the relationship.
        const matchedStudent = students.value.find(
          (student) =>
            studentDisplayName(student).toLowerCase() ===
            String(payload.student_name || '').trim().toLowerCase(),
        )

        if (matchedStudent) {
          payload.student_id = Number(matchedStudent.id)
        }

        if (payload.student_name && payload.class_name) {
          await createScore(payload)
          imported++
        } else {
          errors++
        }
      }
    }

    await fetchScores()
    await fetchRoster()
    showAlertModal('success', 'Import Complete', `Imported ${imported} monthly results successfully!${errors > 0 ? ` (${errors} skipped)` : ''}`)
  } catch (error) {
    console.error('CSV Import Error:', error)
    showAlertModal('error', 'Import Failed', 'Failed to import CSV file')
  } finally {
    event.target.value = ''
  }
}

// Modal Functions
const emptyScores = () =>
  Object.fromEntries(SUBJECTS.map((subject) => [subject.key, 0]))

const openAddModal = (prefill = null) => {
  editingId.value = null

  const prefilledStudent = students.value.find(
    (student) => Number(student.id) === Number(prefill?.student_id),
  )

  manualName.value = !prefilledStudent

  form.value = {
    student_id: prefilledStudent ? Number(prefilledStudent.id) : null,
    name: prefilledStudent
      ? studentDisplayName(prefilledStudent)
      : prefill?.student_name || '',
    class: prefill?.class_name || selectedClass.value || '',
    gender: prefilledStudent?.gender || prefill?.gender || '',
    month: Number(prefill?.month || selectedMonth.value),
    year: Number(prefill?.year || selectedYear.value),
    ...emptyScores(),
  }
  Object.keys(formErrors.value).forEach(key => formErrors.value[key] = '')
  showModal.value = true
}

const editScore = (score) => {
  editingId.value = score.id
  manualName.value = !score.student_id
  form.value = {
    student_id: score.student_id ?? null,
    name: score.name,
    class: score.class,
    gender: score.gender,
    month: Number(score.month),
    year: Number(score.year),
    math: score.math,
    khmer: score.khmer,
    physics: score.physics,
    chemistry: score.chemistry,
    biology: score.biology,
    geography: score.geography,
    history: score.history,
    english: score.english,
  }
  Object.keys(formErrors.value).forEach(key => formErrors.value[key] = '')
  showModal.value = true
}

const enterScoreFor = (row) =>
  openAddModal({
    student_id: row.student_id,
    student_name: row.name,
    class_name: row.class,
    gender: row.gender,
    month: row.month,
    year: row.year,
  })

const onStudentSelected = (studentId) => {
  const student = students.value.find(
    (item) => Number(item.id) === Number(studentId),
  )
  if (!student) return

  form.value.name = studentDisplayName(student)
  form.value.gender = student.gender || ''

  // Keep the class in sync with the student: the API resolves the enrolled
  // class itself, and validates full marks against that grade. A stale class
  // here would pass client validation but fail on save.
  const studentClass = classes.value.find(
    (item) => Number(item.id) === Number(student.class_id),
  )?.name
  if (studentClass) {
    form.value.class = studentClass
  }

  formErrors.value.student_id = ''
}

const toggleManualName = () => {
  manualName.value = !manualName.value
  form.value.student_id = null
  form.value.name = ''
  formErrors.value.student_id = ''
  formErrors.value.name = ''
}

// Changing class clears a student that belongs to the previous class.
watch(() => form.value.class, (className) => {
  if (manualName.value || !form.value.student_id) return

  const selected = students.value.find(
    (student) => Number(student.id) === Number(form.value.student_id),
  )
  const studentClass = classes.value.find(
    (item) => Number(item.id) === Number(selected?.class_id),
  )?.name

  if (studentClass !== className) {
    form.value.student_id = null
    form.value.name = ''
  }
})

const closeModal = () => {
  editingId.value = null
  showModal.value = false
}

const openDeleteModal = (id) => {
  deletingId.value = id
  showDeleteModal.value = true
}

const confirmDelete = async () => {
  try {
    await removeScore(deletingId.value)
    await fetchScores()
    await fetchRoster()
    showAlertModal('success', 'Deleted', 'Score deleted successfully!')
    closeDeleteModal()
  } catch (error) {
    console.error('Delete Error:', error)
    showAlertModal('error', 'Error', 'Failed to delete score')
  }
}

const closeDeleteModal = () => {
  showDeleteModal.value = false
  deletingId.value = null
}

// UI Helpers
const displayValue = (value) =>
  value === null || value === undefined || value === '' ? '—' : value

const initials = (name) =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?'

const scoreTone = (score, max) => {
  if (score === null || score === undefined || score === '') return 'text-gray-300'
  const percentage = (Number(score) / max) * 100
  if (percentage >= 80) return 'text-emerald-600'
  if (percentage >= 60) return 'text-indigo-600'
  if (percentage >= 40) return 'text-amber-600'
  return 'text-rose-600'
}

const averageTone = (average) => {
  if (average === null || average === undefined || average === '') return 'text-gray-400'
  if (average >= 80) return 'text-emerald-600'
  if (average >= 60) return 'text-indigo-600'
  if (average >= 40) return 'text-amber-600'
  return 'text-rose-600'
}

const rankBadgeClass = (rank) => ({
  1: 'bg-amber-50 text-amber-700',
  2: 'bg-slate-100 text-slate-600',
  3: 'bg-orange-50 text-orange-700',
}[Number(rank)] || 'bg-gray-100 text-gray-600')

const gradeClass = (grade) => ({
  A: 'bg-emerald-50 text-emerald-700',
  B: 'bg-blue-50 text-blue-700',
  C: 'bg-amber-50 text-amber-700',
  D: 'bg-orange-50 text-orange-700',
  F: 'bg-rose-50 text-rose-700',
}[grade] || 'bg-gray-100 text-gray-600')

// Dismiss small popovers and modals with Escape / outside click
const handleGlobalClick = (event) => {
  if (!showExportMenu.value) return
  const target = event.target
  const insideMenu = exportMenuRef.value?.contains(target)
  const insideButton = exportButtonRef.value?.contains(target)
  if (!insideMenu && !insideButton) {
    showExportMenu.value = false
  }
}

const handleKeydown = (event) => {
  if (event.key !== 'Escape') return
  showExportMenu.value = false
  if (showModal.value) closeModal()
  if (showDeleteModal.value) closeDeleteModal()
  if (alertModal.value.show) closeAlertModal()
}

const loadTeacherSubjects = async () => {
  if (!currentUser || Number(currentUser.role_id) !== 2) return

  try {
    let teacher = null

    if (currentUser.teacher_id) {
      const response = await getTeacher(currentUser.teacher_id)
      teacher = response.data
    } else {
      const response = await getTeachers()
      const teachers = Array.isArray(response.data) ? response.data : []
      const email = String(currentUser.email || '').toLowerCase()
      teacher = teachers.find((item) => String(item.email || '').toLowerCase() === email) || null
    }

    const subjects = Array.isArray(teacher?.subjects) ? teacher.subjects : []
    const keys = subjects
      .map((subject) => scoreKeyForSubject(subject))
      .filter(Boolean)

    teacherSubjectKeys.value = [...new Set(keys)]
  } catch (error) {
    console.error('Failed to load teacher subjects for score form:', error)
  }
}

// Lifecycle
onMounted(async () => {
  document.addEventListener('click', handleGlobalClick)
  document.addEventListener('keydown', handleKeydown)
  await loadTeacherSubjects()
  await fetchClasses()
  await fetchStudents()
  await fetchScores()
  await fetchRoster()
})

onUnmounted(() => {
  document.removeEventListener('click', handleGlobalClick)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideUp {
  from {
    transform: translateY(12px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.animate-fadeIn { animation: fadeIn 0.18s ease-out; }
.animate-slideUp { animation: slideUp 0.24s ease-out; }

.section-label {
  @apply mb-2 block text-[11px] font-bold uppercase tracking-wider text-gray-400;
}

.section-title {
  @apply text-sm font-bold text-gray-800;
}

.field-label {
  @apply mb-1.5 block text-xs font-semibold text-gray-600;
}

.field-input {
  @apply w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition
         focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100;
}

.icon-btn {
  @apply flex h-8 w-8 items-center justify-center rounded-lg transition;
}

.page-btn {
  @apply flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition disabled:cursor-not-allowed;
}

.chip {
  @apply inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition;
}

.modal-backdrop {
  @apply fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-3 backdrop-blur-sm md:p-5;
}

.modal-panel {
  @apply max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl;
}

@media (prefers-reduced-motion: reduce) {
  .animate-fadeIn,
  .animate-slideUp {
    animation: none;
  }
}
</style>

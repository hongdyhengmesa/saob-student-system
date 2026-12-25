<template>
  <div class="space-y-4 md:space-y-5" @mouseover="showTooltip" @mouseleave="hideTooltip">
    <!-- Loading Overlay -->
    <div v-if="loading" class="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-sm">
      <div class="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-xl">
        <div class="h-6 w-6 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600"></div>
        <span class="text-sm font-medium text-gray-700">Loading...</span>
      </div>
    </div>

    <!-- Header -->
    <header class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex items-start gap-3">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <i class="fas fa-clipboard-list text-lg"></i>
        </div>
        <div>
          <h2 class="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
            Attendance
          </h2>
          <p class="mt-0.5 text-xs text-gray-500 md:text-sm">
            Select a class, subject and date to mark attendance.
          </p>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <button v-if="canEdit" class="btn-primary shadow-btn" @click="openAddStudentModal">
          <i class="fas fa-plus text-xs"></i>
          Add student
        </button>
        <button v-if="canEdit" class="btn-outline" @click="openClassQr">
          <i class="fas fa-qrcode"></i>
          <span class="hidden sm:inline">{{ t('qr.classQrButton') }}</span>
          <span class="sm:hidden">Class QR</span>
        </button>
        <button v-if="canEdit" class="btn-outline" @click="openScanner">
          <i class="fas fa-camera"></i>
          <span class="hidden sm:inline">{{ t('qr.scanQrButton') }}</span>
          <span class="sm:hidden">Scan QR</span>
        </button>
        <button class="btn-outline" @click="exportAttendanceToExcel">
          <i class="fas fa-file-excel"></i>
          Export
        </button>
      </div>
    </header>

    <!-- Scheduled class (from the weekly timetable) -->
    <section
      v-if="scheduleBanner"
      class="card card-shadow overflow-hidden border-indigo-100 bg-indigo-50/40"
    >
      <div class="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between md:p-5">
        <div class="flex min-w-0 items-start gap-3">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            :class="scheduleBanner.isCurrent ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-600'"
          >
            <i class="fas fa-clock text-sm"></i>
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="badge text-[11px]"
                :class="scheduleBanner.isCurrent ? 'badge-green' : 'badge-indigo'"
              >
                {{ scheduleBanner.isCurrent ? 'Scheduled now' : 'Upcoming class' }}
              </span>
              <span class="text-[11px] text-gray-500">
                {{ scheduleBanner.dayLabel }} &middot; {{ scheduleBanner.periodLabel }}
              </span>
            </div>
            <p class="mt-1 truncate text-sm font-bold text-gray-900">
              {{ scheduleBanner.className }} &mdash; {{ scheduleBanner.subjectName }}
            </p>
            <p class="mt-0.5 text-xs text-gray-500">
              {{ scheduleBanner.teacherName || 'No teacher assigned' }}
              <span v-if="scheduleNow?.time"> &middot; School time {{ scheduleNow.time }}</span>
            </p>
          </div>
        </div>

        <button class="btn-primary shrink-0 justify-center" @click="applyScheduleEntry(scheduleBanner.entry)">
          <i class="fas fa-arrow-right text-xs"></i>
          Mark this class
        </button>
      </div>
    </section>

    <!-- Filters -->
    <section class="rounded-2xl border border-gray-200/80 bg-white shadow-sm">
      <div class="grid gap-4 p-4 md:p-5 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label for="attendance-class" class="section-label">Class</label>
          <select
            class="filter-select w-full"
            id="attendance-class"
            :value="currentClassId ?? ''"
            @change="selectClass(Number($event.target.value))"
          >
            <option v-if="!classOptions.length" value="" disabled>No classes available</option>
            <option v-for="classItem in classOptions" :key="classItem.id" :value="classItem.id">
              {{ classItem.name }} ({{ classStudentCounts[classItem.id] || 0 }})
            </option>
          </select>
        </div>

        <div>
          <div class="mb-2 flex items-center justify-between gap-2">
            <label for="attendance-subject" class="section-label !mb-0">Subject</label>
            <span v-if="subjectOptions.length" class="text-[11px] text-gray-400">{{ subjectOptions.length }} subject{{ subjectOptions.length === 1 ? '' : 's' }}</span>
          </div>
          <select
            class="filter-select w-full"
            id="attendance-subject"
            :value="currentSubjectId ?? ''"
            :disabled="!subjectOptions.length"
            @change="selectSubject(Number($event.target.value))"
          >
            <option v-if="!subjectOptions.length" value="" disabled>No subjects for this class</option>
            <option v-for="subject in subjectOptions" :key="subject.id" :value="subject.id">
              {{ subject.name }}
            </option>
          </select>
          <p v-if="!subjectOptions.length" class="mt-1.5 text-[11px] text-amber-700">
            No subjects assigned to this class.
          </p>
        </div>

        <div>
          <label for="attendance-date" class="section-label">Date</label>
          <div class="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
            <i class="fas fa-calendar-alt text-sm text-gray-400"></i>
            <input
              id="attendance-date"
              v-model="attendanceDate"
              type="date"
              class="w-full border-0 bg-transparent p-0 text-sm text-gray-800 outline-none focus:ring-0"
            />
          </div>
        </div>

        <div>
          <label for="attendance-search" class="section-label">Search</label>
          <div class="relative">
            <i class="fas fa-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
            <input
              id="attendance-search"
              v-model="searchQuery"
              type="text"
              class="filter-input w-full pl-9"
              placeholder="Name or student ID..."
            />
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/50 px-4 py-3 md:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-gray-500">
          <span class="inline-flex items-center gap-1.5" :title="policy.timezone">
            <i class="fas fa-globe text-gray-400"></i>
            <span class="font-medium text-gray-700">{{ serverClockLabel }}</span>
          </span>
          <span class="hidden h-3.5 w-px bg-gray-200 sm:inline-block"></span>
          <span>Late after <strong class="font-semibold text-gray-700">{{ lateAfterLabel }}</strong></span>
          <span v-if="attendanceWindowLabel" class="hidden h-3.5 w-px bg-gray-200 sm:inline-block"></span>
          <span v-if="attendanceWindowLabel" class="inline-flex items-center gap-1.5">
            <i class="fas fa-door-open text-gray-400"></i>{{ attendanceWindowLabel }}
          </span>
        </div>

        <div v-if="canEdit" class="flex flex-wrap gap-2">
          <button
            class="btn-outline btn-sm"
            :disabled="students.length === 0"
            @click="markAllPresentInClass"
          >
            <i class="fas fa-check-double"></i>
            Mark all present
          </button>
          <button class="btn-outline btn-sm" :disabled="students.length === 0" @click="resetCurrentClassAttendance">
            <i class="fas fa-undo"></i>
            Reset
          </button>
        </div>
      </div>
    </section>

    <!-- Summary -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white px-4 py-3.5 shadow-sm">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <i class="fas fa-check-circle"></i>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-medium uppercase tracking-wide text-gray-400">Present</p>
          <p class="text-xl font-bold leading-tight text-gray-900">{{ gradePresentCount }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white px-4 py-3.5 shadow-sm">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          <i class="fas fa-clock"></i>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-medium uppercase tracking-wide text-gray-400">Late</p>
          <p class="text-xl font-bold leading-tight text-gray-900">{{ gradeLateCount }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white px-4 py-3.5 shadow-sm">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
          <i class="fas fa-user-slash"></i>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-medium uppercase tracking-wide text-gray-400">Absent</p>
          <p class="text-xl font-bold leading-tight text-gray-900">{{ gradeAbsentCount }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white px-4 py-3.5 shadow-sm">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <i class="fas fa-chart-line"></i>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-medium uppercase tracking-wide text-gray-400">Attendance rate</p>
          <p class="text-xl font-bold leading-tight text-gray-900">{{ gradeAttendanceRate }}%</p>
        </div>
      </div>
    </section>

    <!-- Alert Toast -->
    <Transition name="slide-down">
      <div
        v-if="alertMessage"
        class="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm shadow-sm"
        :class="alertType === 'success'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-amber-200 bg-amber-50 text-amber-800'"
      >
        <div class="flex min-w-0 items-center gap-3">
          <i :class="alertType === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-triangle'"></i>
          <span class="font-medium">{{ alertMessage }}</span>
        </div>
        <button class="shrink-0 opacity-60 transition hover:opacity-100" data-tooltip="Dismiss" aria-label="Dismiss" @click="alertMessage = null">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </Transition>

    <!-- Student List -->
    <section class="card card-shadow overflow-hidden">
      <div class="flex flex-col gap-3 border-b border-gray-100 bg-gray-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:px-5">
        <div>
          <h3 class="section-title !mb-0">Student list</h3>
          <p class="mt-0.5 text-xs text-gray-500">{{ filteredStudents.length }} of {{ students.length }} students</p>
        </div>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
          <span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-emerald-500"></span> Present {{ gradePresentCount }}</span>
          <span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-amber-500"></span> Late {{ gradeLateCount }}</span>
          <span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-gray-300"></span> Absent {{ gradeAbsentCount }}</span>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="students.length === 0" class="px-4 py-14 text-center">
        <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
          <i class="fas fa-user-graduate text-2xl"></i>
        </div>
        <p class="font-semibold text-gray-800">No students yet</p>
        <p class="mt-1 text-sm text-gray-500">This class doesn't have any students enrolled.</p>
        <button v-if="canEdit" class="btn-primary mt-5" @click="openAddStudentModal">
          <i class="fas fa-plus"></i> Add student
        </button>
      </div>

      <template v-else>
        <!-- Mobile Cards -->
        <div class="space-y-3 p-3 md:hidden">
          <article
            v-for="student in paginatedFilteredStudents"
            :key="student.id"
            class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="flex min-w-0 items-center gap-3">
                <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-sm font-bold text-indigo-600">
                  {{ student.full_name.charAt(0).toUpperCase() }}
                </div>
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-gray-800">{{ truncateText(student.full_name, 24) }}</p>
                  <p class="mt-0.5 font-mono text-[11px] text-gray-400">{{ truncateText(student.student_code, 14) }}</p>
                </div>
              </div>
              <span
                class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                :class="student.status === 'present'
                  ? 'bg-emerald-50 text-emerald-700'
                  : student.status === 'late'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-gray-100 text-gray-600'"
              >
                <span class="h-1.5 w-1.5 rounded-full"
                  :class="student.status === 'present' ? 'bg-emerald-500' : student.status === 'late' ? 'bg-amber-500' : 'bg-gray-400'"></span>
                {{ student.status === 'present' ? 'Present' : student.status === 'late' ? 'Late' : 'Absent' }}
              </span>
            </div>

            <div class="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs">
              <div class="flex items-center gap-1.5 text-gray-500">
                <span
                  class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                  :class="student.status === 'present'
                    ? 'bg-emerald-50 text-emerald-700'
                    : student.status === 'late'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-gray-100 text-gray-400'"
                  :data-tooltip="student.status === 'present' ? 'Present' : student.status === 'late' ? 'Late' : 'Absent'"
                >
                  <i class="text-[9px]" :class="student.status === 'present' ? 'fas fa-check' : student.status === 'late' ? 'fas fa-clock' : 'fas fa-minus'"></i>
                </span>
                <span class="text-[10px]">Check-in</span>
                <span class="text-[10px] font-medium tabular-nums text-gray-800">{{ formatCheckInTime(student.checkInTime) || '—' }}</span>
              </div>
              <button v-if="canEdit" class="inline-flex items-center gap-1 text-gray-400 hover:text-indigo-600" :data-tooltip="t('attendanceEditor.editTime')" @click="openTimeModal(student)">
                <i class="fas fa-pen text-[10px]"></i>
                <span>Edit</span>
              </button>
            </div>

            <div v-if="canEdit" class="mt-3 flex items-center gap-2">
              <button
                class="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition"
                :class="student.status === 'present' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'"
                title="Mark present"
                @click="markPresent(student.id)"
              >
                <i class="fas fa-check"></i> Present
              </button>
              <button
                class="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition"
                :class="student.status === 'late' ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'"
                title="Mark late"
                @click="markLate(student.id)"
              >
                <i class="fas fa-clock"></i> Late
              </button>
              <button
                class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition"
                :class="student.status === 'absent' ? 'bg-rose-600 text-white' : 'bg-gray-100 text-gray-500 hover:bg-rose-50 hover:text-rose-700'"
                data-tooltip="Absent"
                aria-label="Mark absent"
                @click="markAbsent(student.id)"
              >
                <i class="fas fa-xmark"></i>
              </button>
              <button
                class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                data-tooltip="Student QR"
                aria-label="Student QR"
                @click="openStudentQr(student)"
              >
                <i class="fas fa-qrcode"></i>
              </button>
            </div>
          </article>

          <div v-if="filteredStudents.length === 0" class="rounded-2xl border border-gray-100 bg-white px-4 py-10 text-center">
            <p class="font-medium text-gray-700">No students match your search</p>
            <p class="mt-1 text-xs text-gray-400">Try a different name or student ID.</p>
          </div>
        </div>

        <!-- Desktop Table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="data-table min-w-[860px]">
            <thead>
              <tr>
                <th class="w-12 text-center">#</th>
                <th class="min-w-[120px]">Student ID</th>
                <th class="min-w-[200px]">Student</th>
                <th class="w-24">Class</th>
                <th class="w-28">Status</th>
                <th class="w-28">Check-in</th>
                <th class="w-36 text-center">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-for="(student, idx) in paginatedFilteredStudents" :key="student.id" class="hover:bg-indigo-50/30">
                <td class="text-center text-xs font-medium text-gray-400">{{ (currentPage - 1) * pageSize + idx + 1 }}</td>
                <td>
                  <code class="badge-gray badge font-mono text-[11px]">{{ truncateText(student.student_code, 14) }}</code>
                </td>
                <td>
                  <div class="flex items-center gap-3">
                    <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-600">
                      {{ student.full_name.charAt(0).toUpperCase() }}
                    </div>
                    <span class="font-medium text-gray-800">{{ truncateText(student.full_name, 28) }}</span>
                  </div>
                </td>
                <td><span class="text-sm text-gray-600">{{ currentClassName }}</span></td>
                <td>
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                    :class="student.status === 'present'
                      ? 'bg-emerald-50 text-emerald-700'
                      : student.status === 'late'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-gray-100 text-gray-600'"
                  >
                    <span class="h-1.5 w-1.5 rounded-full"
                      :class="student.status === 'present' ? 'bg-emerald-500' : student.status === 'late' ? 'bg-amber-500' : 'bg-gray-400'"></span>
                    {{ student.status === 'present' ? 'Present' : student.status === 'late' ? 'Late' : 'Absent' }}
                  </span>
                </td>
                <td class="whitespace-nowrap">
                  <div class="flex items-center gap-1.5 whitespace-nowrap">
                    <span
                      class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                      :class="student.status === 'present'
                        ? 'bg-emerald-50 text-emerald-700'
                        : student.status === 'late'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-gray-100 text-gray-400'"
                      :data-tooltip="student.status === 'present' ? 'Present' : student.status === 'late' ? 'Late' : 'Absent'"
                      :aria-label="student.status === 'present' ? 'Present' : student.status === 'late' ? 'Late' : 'Absent'"
                    >
                      <i
                        class="text-[9px]"
                        :class="student.status === 'present' ? 'fas fa-check' : student.status === 'late' ? 'fas fa-clock' : 'fas fa-minus'"
                      ></i>
                    </span>
                    <span class="whitespace-nowrap text-xs tabular-nums text-gray-700">{{ formatCheckInTime(student.checkInTime) || '—' }}</span>
                    <button v-if="canEdit" class="icon-btn h-6 w-6 shrink-0 text-gray-400 hover:bg-indigo-50 hover:text-indigo-600" :data-tooltip="t('attendanceEditor.editTime')" aria-label="Edit check-in time" @click="openTimeModal(student)">
                      <i class="fas fa-pen text-[10px]"></i>
                    </button>
                  </div>
                </td>
                <td>
                  <div class="flex items-center justify-center gap-1">
                    <button
                      class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                      :data-tooltip="t('qr.studentQrButton')"
                      :aria-label="t('qr.studentQrButton')"
                      @click="openStudentQr(student)"
                    >
                      <i class="fas fa-qrcode text-xs"></i>
                    </button>
                    <button
                      v-if="canEdit"
                      class="inline-flex h-8 w-8 items-center justify-center rounded-lg transition"
                      :class="student.status === 'present' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-400 hover:bg-emerald-50 hover:text-emerald-700'"
                      data-tooltip="Present"
                      aria-label="Mark present"
                      @click="markPresent(student.id)"
                    >
                      <i class="fas fa-check text-xs"></i>
                    </button>
                    <button
                      v-if="canEdit"
                      class="inline-flex h-8 w-8 items-center justify-center rounded-lg transition"
                      :class="student.status === 'late' ? 'bg-amber-50 text-amber-700' : 'text-gray-400 hover:bg-amber-50 hover:text-amber-700'"
                      data-tooltip="Late"
                      aria-label="Mark late"
                      @click="markLate(student.id)"
                    >
                      <i class="fas fa-clock text-xs"></i>
                    </button>
                    <button
                      v-if="canEdit"
                      class="inline-flex h-8 w-8 items-center justify-center rounded-lg transition"
                      :class="student.status === 'absent' ? 'bg-rose-50 text-rose-700' : 'text-gray-400 hover:bg-rose-50 hover:text-rose-700'"
                      data-tooltip="Absent"
                      aria-label="Mark absent"
                      @click="markAbsent(student.id)"
                    >
                      <i class="fas fa-xmark text-xs"></i>
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="filteredStudents.length === 0">
                <td colspan="7" class="py-14 text-center">
                  <p class="font-semibold text-gray-700">No students match your search</p>
                  <p class="mt-1 text-xs text-gray-400">Try a different name or student ID.</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:px-5">
          <p class="text-xs text-gray-500">
            Showing <span class="font-semibold text-gray-700">{{ paginatedFilteredStudents.length }}</span>
            of <span class="font-semibold text-gray-700">{{ filteredStudents.length }}</span> students
          </p>
          <div class="flex items-center gap-1">
            <button class="page-btn" :disabled="currentPage === 1" data-tooltip="Previous page" aria-label="Previous page" @click="currentPage--">
              <i class="fas fa-chevron-left text-xs"></i>
            </button>
            <span class="badge-indigo badge">{{ currentPage }} / {{ totalPages }}</span>
            <button class="page-btn" :disabled="currentPage >= totalPages" data-tooltip="Next page" aria-label="Next page" @click="currentPage++">
              <i class="fas fa-chevron-right text-xs"></i>
            </button>
          </div>
          <div class="flex items-center gap-2 text-xs text-gray-500">
            <label for="attendance-page-size">Rows per page</label>
            <select id="attendance-page-size" v-model.number="pageSize" class="filter-select !px-2 !py-1 text-xs">
              <option :value="5">5</option>
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
            </select>
          </div>
        </div>
      </template>
    </section>

    <!-- Class QR Modal -->
    <QrModal
      :open="showClassQr"
      :title="t('qr.classQrTitle')"
      :subtitle="classQrSubtitle"
      :value="classQrValue"
      :seconds="qrSeconds"
      :pending="qrPending"
      :issue-error="qrError"
      :local-only="localOnly"
      @refresh="refreshQr"
      :file-name="`class-qr-${currentClassId || 'class'}`"
      @close="closeClassQr"
    />

    <!-- Student QR Modal -->
    <QrModal
      student
      :open="showStudentQr"
      :title="selectedStudent?.full_name || t('qr.studentQrTitle')"
      :subtitle="selectedStudent?.student_code || ''"
      :value="studentQrValue"
      :file-name="`student-qr-${selectedStudent?.student_code || 'student'}`"
      @close="showStudentQr = false"
    />

    <!-- Camera Scanner -->
    <QrScanner
      :open="showScanner"
      @close="showScanner = false"
      @decoded="handleScannedCode"
    />

    <!-- Edit check-in time -->
    <div v-if="showTimeModal" class="modal-backdrop" @click.self="closeTimeModal">
      <div class="modal-panel max-w-lg">
        <div class="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-widest text-indigo-500">{{ t('attendanceEditor.title') }}</p>
            <h3 class="mt-0.5 text-lg font-bold text-gray-900">{{ timeEditStudent?.full_name }}</h3>
            <p class="mt-0.5 text-xs text-gray-500">{{ t('attendanceEditor.subtitle', { date: attendanceDate }) }}</p>
          </div>
          <button class="icon-btn text-gray-400 hover:bg-gray-100" :data-tooltip="t('common.close')" :aria-label="t('common.close')" @click="closeTimeModal">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div class="space-y-4 px-5 py-5">
          <div>
            <label class="field-label">{{ t('attendanceEditor.status') }}</label>
            <select v-model="timeEditStatus" class="filter-select w-full">
              <option value="present">{{ t('checkIn.present') }}</option>
              <option value="late">{{ t('checkIn.late') }}</option>
              <option value="absent">{{ t('dashboard.attendance.absent') }}</option>
            </select>
          </div>
          <div>
            <label class="field-label">{{ t('attendanceEditor.time') }}</label>
            <input v-model="timeEditValue" type="time" class="filter-input w-full" :disabled="timeEditStatus === 'absent'" />
            <p class="mt-1 text-[11px] text-gray-400">{{ t('attendanceEditor.timeHint') }}</p>
          </div>
        </div>

        <div class="flex justify-end gap-2 border-t border-gray-100 bg-gray-50/70 px-5 py-4">
          <button class="btn-outline btn" @click="closeTimeModal">{{ t('common.cancel') }}</button>
          <button class="btn-primary btn" :disabled="timeEditSaving" @click="saveTimeEdit">
            <i v-if="timeEditSaving" class="fas fa-spinner fa-spin"></i>
            {{ t('attendanceEditor.save') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Add Student Modal -->
    <div v-if="showAddModal" class="modal-backdrop" @click.self="closeAddModal">
      <div class="modal-panel">
        <div class="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gray-100 bg-white/95 px-5 py-4 backdrop-blur">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-widest text-indigo-500">New enrollment</p>
            <h3 class="mt-0.5 text-lg font-bold text-gray-900">Add student</h3>
            <p class="mt-0.5 text-xs text-gray-500">Fill in the details to enroll a new student</p>
          </div>
          <button class="icon-btn text-gray-400 hover:bg-gray-100 hover:text-gray-700" data-tooltip="Close" aria-label="Close" @click="closeAddModal">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="px-5 py-5">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label">Student name <span class="text-rose-700">*</span></label>
              <input v-model="studentForm.name" type="text" class="form-input" placeholder="Full name" />
              <p v-if="formErrors.name" class="mt-1 text-xs text-rose-700">{{ formErrors.name }}</p>
            </div>

            <div>
              <label class="field-label">Email <span class="text-rose-700">*</span></label>
              <input v-model="studentForm.email" type="email" class="form-input" placeholder="student@school.com" />
              <p v-if="formErrors.email" class="mt-1 text-xs text-rose-700">{{ formErrors.email }}</p>
            </div>

            <div>
              <label class="field-label">Gender</label>
              <select v-model="studentForm.gender" class="form-input">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div>
              <label class="field-label">Student ID</label>
              <input :value="generatedStudentId" type="text" class="form-input bg-gray-50" readonly />
            </div>

            <div>
              <label class="field-label">Enrollment year</label>
              <input v-model.number="studentForm.enrollYear" type="number" class="form-input" />
            </div>

            <div>
              <label class="field-label">Class <span class="text-rose-700">*</span></label>
              <select v-model="studentForm.class_id" class="form-input">
                <option value="">Select class</option>
                <option v-for="c in classOptions" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
              <p v-if="formErrors.class_id" class="mt-1 text-xs text-rose-700">{{ formErrors.class_id }}</p>
            </div>

            <div>
              <label class="field-label">GPA (0–4)</label>
              <div class="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-3 py-2.5 text-xs text-gray-500">
                A new student has no GPA until grades are recorded.
              </div>
            </div>

            <div>
              <label class="field-label">Status</label>
              <select v-model="studentForm.status" class="form-input">
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </div>
          </div>

          <div v-if="studentForm.name && studentForm.class_id" class="mt-5 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-indigo-500">Preview</p>
            <div class="mt-2 flex items-center gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-indigo-500 shadow-sm">
                <i class="fas fa-user-graduate"></i>
              </div>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-bold text-gray-900">{{ studentForm.name || 'Student name' }}</p>
                <p class="text-xs text-gray-500">{{ getSelectedClassName() }} • {{ studentForm.status || 'Active' }}</p>
              </div>
              <div class="text-right">
                <p class="text-[11px] text-gray-500">GPA</p>
                <p class="text-base font-bold" :class="getGpaColor(studentForm.gpa)">
                  {{ studentForm.gpa === null ? 'N/A' : studentForm.gpa }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div class="sticky bottom-0 flex items-center justify-end gap-2 border-t border-gray-100 bg-white/95 px-5 py-4 backdrop-blur">
          <button class="btn-outline" :disabled="loading" @click="closeAddModal">Cancel</button>
          <button v-if="canEdit" class="btn-primary shadow-btn" :disabled="loading" @click="saveNewStudent">
            {{ loading ? 'Saving...' : 'Save student' }}
          </button>
        </div>
      </div>
    </div>

    <ActionDialog
      v-bind="actionDialog"
      @confirm="confirmAction"
      @cancel="closeActionDialog"
    />

    <!-- Instant hover label for icon-only buttons -->
    <div
      v-if="tooltip.text"
      class="pointer-events-none fixed z-[60] rounded-md bg-gray-900 px-2 py-1 text-[11px] font-medium text-white shadow-lg"
      :style="{ top: `${tooltip.top}px`, left: `${tooltip.left}px`, transform: 'translate(-50%, -100%)' }"
    >
      {{ tooltip.text }}
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import attendanceAPI from '../services/attendanceService'
import { getScheduleNow } from '../services/scheduleService'
import * as studentService from '../services/studentService'
import * as classService from '../services/classService'
import * as subjectService from '../services/subjectService'
import { useClassQr } from '../composables/useClassQr'
import QrModal from '../components/QrModal.vue'
import QrScanner from '../components/QrScanner.vue'
import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import { t } from '../i18n'
import { canManageAcademic, getRoleId, ROLE_IDS } from '../utils/permissions'
import { getUser } from '../utils/auth'
import { getTeacher } from '../services/teacherService'

// Helper to truncate text
const truncateText = (text, length) => {
  if (!text) return '—'
  return text.length > length ? text.substring(0, length) + '...' : text
}

// Subjects use section codes like "7A"; classes use "Grade 7A" plus a numeric
// grade level. Match by exact section when possible, then fall back to grade.
const gradeToken = (value) =>
  String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')

const gradeNumber = (value) => String(value ?? '').match(/\d+/)?.[0] || ''

const gradeSection = (value) => {
  const text = String(value ?? '').toUpperCase()
  const match = text.match(/(\d+)\s*[- ]?\s*([A-Z])\b/)
  return match ? `${match[1]}${match[2]}` : ''
}

const subjectMatchesClass = (subject, classroom) => {
  if (!classroom) return false
  const subjectToken = gradeToken(subject.grade_level)
  const classToken = gradeToken(classroom.name)
  const classNameSection = gradeSection(classroom.name)
  const classLevelSection = gradeSection(classroom.grade_level)
  const classSection = classNameSection || classLevelSection
  const subjectSection = gradeSection(subject.grade_level)

  // Prefer an exact section match (e.g. class "Grade 7A" -> subject "7A").
  if (classSection) {
    if (subjectSection) return subjectSection === classSection
    return subjectToken === classSection || classToken.endsWith(classSection)
  }

  // No section on the class: match by grade number.
  const classGrade = gradeNumber(classroom.grade_level) || gradeNumber(classroom.name)
  const subjectGrade = gradeNumber(subject.grade_level)
  return !!classGrade && subjectGrade === classGrade
}

export default {
  name: 'AttendanceView',
  components: { QrModal, QrScanner, ActionDialog },
  setup() {
    const route = useRoute()
    const currentUser = getUser()
    const isTeacherUser = getRoleId(currentUser) === ROLE_IDS.TEACHER
    const canEdit = canManageAcademic() || isTeacherUser
    const teacherSubjectIds = ref([])

    const {
      actionDialog,
      askAction,
      confirmAction,
      closeActionDialog,
    } = useActionDialog()

    // Instant hover label for icon-only buttons (native title is too slow)
    const tooltip = ref({ text: '', top: 0, left: 0 })
    const showTooltip = (event) => {
      const el = event.target?.closest?.('[data-tooltip]')
      if (!el) {
        tooltip.value = { text: '', top: 0, left: 0 }
        return
      }
      const rect = el.getBoundingClientRect()
      const text = el.getAttribute('data-tooltip') || ''
      tooltip.value = {
        text,
        top: rect.top - 8,
        left: Math.min(Math.max(rect.left + rect.width / 2, 48), window.innerWidth - 48),
      }
    }
    const hideTooltip = () => {
      tooltip.value = { text: '', top: 0, left: 0 }
    }

    // State
    const students = ref([])
    const classOptions = ref([])
    const classStudentCounts = ref({})
    const currentClassId = ref(null)
    const currentClassName = ref('')
    const allSubjects = ref([])
    const subjectOptions = ref([])
    const currentSubjectId = ref(null)
    const currentSubjectName = ref('')
    const attendanceDate = ref('')
    const alertMessage = ref('')
    const alertType = ref('success')
    const searchQuery = ref('')
    const loading = ref(false)
    const currentPage = ref(1)
    const pageSize = ref(10)

    // Attendance rules come from the server so late detection matches the
    // school timezone and the late_after setting.
    const policy = ref({
      timezone: 'Asia/Phnom_Penh',
      lateAfter: '09:00',
      attendanceOpen: '06:00',
      attendanceClose: '18:00',
      isOpen: true,
      serverDate: attendanceAPI.getTodayDate(),
      serverTime: '',
    })
    const clockNow = ref(new Date())
    let clockTimer = null

    // Weekly timetable context for the current/upcoming class banner.
    const scheduleNow = ref(null)
    const pendingScheduleSubjectId = ref(null)

    const loadPolicy = async () => {
      try {
        const { data } = await attendanceAPI.getPolicy()
        policy.value = { ...policy.value, ...(data || {}) }
        attendanceDate.value = data?.serverDate || attendanceAPI.getTodayDate()
      } catch (error) {
        console.error('Failed to load attendance policy:', error)
        attendanceDate.value = attendanceAPI.getTodayDate()
      }
    }

    // Modal state
    const showAddModal = ref(false)
    const showClassQr = ref(false)
    const showScanner = ref(false)
    const showStudentQr = ref(false)
    const selectedStudent = ref(null)

    // Editable check-in time for a student (staff correction / manual entry).
    const showTimeModal = ref(false)
    const timeEditStudent = ref(null)
    const timeEditStatus = ref('present')
    const timeEditValue = ref('')
    const timeEditSaving = ref(false)

    const studentForm = ref({
      name: '',
      email: '',
      gender: 'Male',
      enrollYear: new Date().getFullYear(),
      class_id: '',
      gpa: null,
      status: 'Active',
    })
    const formErrors = ref({
      name: '',
      email: '',
      class_id: '',
    })

    // Computed Student ID
    const generatedStudentId = computed(() => {
      const random = String(Math.floor(1000 + Math.random() * 9000))
      return `STU${studentForm.value.enrollYear}${random}`
    })

    const showAlert = (msg, type = 'success') => {
      alertMessage.value = msg
      alertType.value = type
      setTimeout(() => {
        if (alertMessage.value === msg) alertMessage.value = null
      }, 3000)
    }

    // Get selected class name
    const getSelectedClassName = () => {
      const selected = classOptions.value.find(c => c.id === Number(studentForm.value.class_id))
      return selected ? selected.name : ''
    }

    // Get GPA color (neutral palette)
    const getGpaColor = (gpa) => {
      if (gpa === null || gpa === undefined) return 'text-slate-400'
      if (gpa >= 3.5) return 'text-slate-900'
      if (gpa >= 3.0) return 'text-slate-700'
      if (gpa >= 2.5) return 'text-slate-500'
      return 'text-slate-400'
    }

    // Validate form
    const validateForm = () => {
      let isValid = true
      formErrors.value = { name: '', email: '', class_id: '' }

      if (!studentForm.value.name.trim()) {
        formErrors.value.name = 'Student name is required'
        isValid = false
      }

      if (!studentForm.value.email.trim()) {
        formErrors.value.email = 'Email is required'
        isValid = false
      } else if (!/^\S+@\S+\.\S+$/.test(studentForm.value.email)) {
        formErrors.value.email = 'Please enter a valid email address'
        isValid = false
      }

      if (!studentForm.value.class_id) {
        formErrors.value.class_id = 'Please select a class'
        isValid = false
      }

      return isValid
    }

    // Open add modal
    const openAddStudentModal = () => {
      studentForm.value = {
        name: '',
        email: '',
        gender: 'Male',
        enrollYear: new Date().getFullYear(),
        class_id: currentClassId.value || '',
        gpa: null,
        status: 'Active',
      }
      formErrors.value = { name: '', email: '', class_id: '' }
      showAddModal.value = true
    }

    // Close add modal
    const closeAddModal = () => {
      showAddModal.value = false
    }

    // Save new student
    const saveNewStudent = async () => {
      if (!validateForm()) return

      loading.value = true
      try {
        const nameParts = studentForm.value.name.trim().split(' ')
        const firstName = nameParts[0]
        const lastName = nameParts.slice(1).join(' ') || ''

        const studentData = {
          first_name: firstName,
          last_name: lastName,
          student_code: generatedStudentId.value,
          gender: studentForm.value.gender || 'Male',
          email: studentForm.value.email.trim(),
          phone: '000000000',
          address: 'School',
          class_id: Number(studentForm.value.class_id),
          // No GPA is sent for new students; the API stores NULL.
          status: studentForm.value.status,
        }

        await studentService.createStudent(studentData)
        await loadAttendance()

        // Update class student count
        const allStudentsResponse = await studentService.getStudents()
        const allStudents = allStudentsResponse.data || []
        const newCount = allStudents.filter(s => Number(s.class_id) === Number(studentForm.value.class_id)).length
        classStudentCounts.value[studentForm.value.class_id] = newCount

        closeAddModal()
        showAlert(`Student added to ${getSelectedClassName()}`, 'success')
      } catch (error) {
        console.error('Failed to add student:', error)
        showAlert('Failed to add student', 'warning')
      } finally {
        loading.value = false
      }
    }

    // Load classes
    const loadClasses = async () => {
      try {
        loading.value = true
        const response = await classService.getClasses()
        const classes = response.data || []

        classOptions.value = [...classes].sort((a, b) => a.name.localeCompare(b.name))

        const allStudentsResponse = await studentService.getStudents()
        const allStudents = allStudentsResponse.data || []

        const counts = {}
        for (const classItem of classOptions.value) {
          counts[classItem.id] = allStudents.filter(s => Number(s.class_id) === Number(classItem.id)).length
        }
        classStudentCounts.value = counts

        let defaultClass = classOptions.value.find(c => counts[c.id] > 0)
        if (!defaultClass && classOptions.value.length > 0) {
          defaultClass = classOptions.value[0]
        }

        if (currentClassId.value) {
          // A schedule jump may have preselected the class already.
          const selected = classOptions.value.find(
            c => Number(c.id) === Number(currentClassId.value),
          )
          if (selected) currentClassName.value = selected.name
        } else if (defaultClass) {
          currentClassId.value = defaultClass.id
          currentClassName.value = defaultClass.name
        }

      } catch (error) {
        console.error('Failed to load classes:', error)
        showAlert('Failed to load classes', 'warning')
      } finally {
        loading.value = false
      }
    }

    // Load all subjects; the visible options are derived from the current class.
    const loadSubjects = async () => {
      try {
        const { data } = await subjectService.getSubjects()
        allSubjects.value = data || []
      } catch (error) {
        console.error('Failed to load subjects:', error)
        allSubjects.value = []
      }
      updateSubjectOptions()
    }

    const loadTeacherSubjects = async () => {
      if (!isTeacherUser || !currentUser?.teacher_id) return
      try {
        const res = await getTeacher(currentUser.teacher_id)
        const ids = Array.isArray(res.data?.subject_ids)
          ? res.data.subject_ids.map((id) => Number(id))
          : []
        teacherSubjectIds.value = ids
      } catch (error) {
        console.error('Failed to load teacher subjects:', error)
        teacherSubjectIds.value = []
      }
    }

    // Only subjects whose grade matches the selected class are available.
    // Teachers are further limited to subjects assigned to them.
    const updateSubjectOptions = () => {
      const classroom = classOptions.value.find(c => c.id === currentClassId.value)
      let options = allSubjects.value.filter(s => subjectMatchesClass(s, classroom))
      if (isTeacherUser) {
        const allowed = new Set(teacherSubjectIds.value.map((id) => Number(id)))
        options = options.filter((s) => allowed.has(Number(s.id)))
      }

      // Deduplicate by subject name so the select shows one entry per subject.
      const seen = new Set()
      options = options.filter((s) => {
        const key = String(s.name ?? '').trim().toLowerCase()
        if (!key || seen.has(key)) return false
        seen.add(key)
        return true
      })

      options.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
      subjectOptions.value = options

      const stillValid = subjectOptions.value.some(s => s.id === currentSubjectId.value)
      if (!stillValid) {
        const first = subjectOptions.value[0]
        currentSubjectId.value = first ? first.id : null
        currentSubjectName.value = first ? first.name : ''
      } else {
        const selected = subjectOptions.value.find(s => s.id === currentSubjectId.value)
        currentSubjectName.value = selected ? selected.name : ''
      }
    }

    const selectSubject = (subjectId) => {
      if (currentSubjectId.value === subjectId) return
      currentSubjectId.value = subjectId
      const selected = subjectOptions.value.find(s => s.id === subjectId)
      currentSubjectName.value = selected ? selected.name : ''
      searchQuery.value = ''
      currentPage.value = 1
      loadAttendance()
    }

    // Attendance is subject-specific, so don't allow marking without one.
    const requireSubject = () => {
      if (currentSubjectId.value) return true
      showAlert('Please select a subject first', 'warning')
      return false
    }

    // Load attendance for current class/subject (one request, no per-student N+1).
    const loadAttendance = async () => {
      if (!currentClassId.value) return

      loading.value = true
      try {
        const { data } = await attendanceAPI.getClassStats(
          currentClassId.value,
          attendanceDate.value,
          currentSubjectId.value || null,
        )
        const classStats = data || {}

        students.value = (classStats.students || []).map((student) => ({
          ...student,
          full_name:
            student.full_name ||
            `${student.first_name || ''} ${student.last_name || ''}`.trim(),
        }))
      } catch (error) {
        console.error('Failed to load attendance:', error)
        students.value = []
        showAlert('Failed to load attendance data', 'warning')
      } finally {
        loading.value = false
      }
    }

    const selectClass = (classId) => {
      if (currentClassId.value === classId) return

      currentClassId.value = classId
      const selectedClass = classOptions.value.find(c => c.id === classId)
      if (selectedClass) {
        currentClassName.value = selectedClass.name
      }
      searchQuery.value = ''
      currentPage.value = 1
      // The currentClassId watcher loads attendance.
    }

    // Today's selected date means the server should decide present vs late.
    const isTodaySelected = () => attendanceDate.value === currentSchoolDate.value

    const markPresent = async (studentId) => {
      if (!requireSubject()) return
      loading.value = true
      try {
        const { data } = await attendanceAPI.markAttendance(
          studentId,
          isTodaySelected() ? 'auto' : 'present',
          null,
          attendanceDate.value,
          currentSubjectId.value,
        )
        const status = data?.status || 'present'
        await loadAttendance()

        const student = students.value.find(s => s.id === studentId)
        showAlert(`${student?.full_name} marked as ${status.toUpperCase()}`, 'success')
      } catch (error) {
        console.error('Failed to mark attendance:', error)
        showAlert('Failed to mark attendance', 'warning')
      } finally {
        loading.value = false
      }
    }

    const markLate = async (studentId) => {
      if (!requireSubject()) return
      loading.value = true
      try {
        // The server stamps the time in the school timezone. Sending a browser
        // clock value was both spoofable and rendered with the wrong AM/PM.
        await attendanceAPI.markAttendance(
          studentId, 'late', null, attendanceDate.value, currentSubjectId.value,
        )
        await loadAttendance()

        const student = students.value.find(s => s.id === studentId)
        showAlert(`${student?.full_name} marked as LATE`, 'success')
      } catch (error) {
        console.error('Failed to mark attendance:', error)
        showAlert('Failed to mark attendance', 'warning')
      } finally {
        loading.value = false
      }
    }

    const markAbsent = async (studentId) => {
      if (!requireSubject()) return
      loading.value = true
      try {
        await attendanceAPI.markAttendance(
          studentId, 'absent', null, attendanceDate.value, currentSubjectId.value,
        )
        await loadAttendance()

        const student = students.value.find(s => s.id === studentId)
        showAlert(`${student?.full_name} marked as ABSENT`, 'success')
      } catch (error) {
        console.error('Failed to mark attendance:', error)
        showAlert('Failed to mark attendance', 'warning')
      } finally {
        loading.value = false
      }
    }

    // Convert a stored 24h or legacy 12h time into an <input type="time"> value.
    const toTimeInputValue = (value) => {
      if (!value) return ''
      const text = String(value).trim()

      const meridiem = text.match(/^(1[0-2]|[1-9]):([0-5]\d)(?::([0-5]\d))?\s*([ap]m)$/i)
      if (meridiem) {
        let hours = parseInt(meridiem[1], 10)
        const suffix = meridiem[4].toLowerCase()
        if (suffix === 'pm' && hours < 12) hours += 12
        if (suffix === 'am' && hours === 12) hours = 0
        return `${String(hours).padStart(2, '0')}:${meridiem[2]}`
      }

      const plain = text.match(/^(\d{1,2}):(\d{2})/)
      return plain ? `${plain[1].padStart(2, '0')}:${plain[2]}` : ''
    }

    const openTimeModal = (student) => {
      if (!requireSubject()) return
      timeEditStudent.value = student
      timeEditStatus.value = ['present', 'late', 'absent'].includes(student.status)
        ? student.status
        : 'present'
      timeEditValue.value = toTimeInputValue(student.checkInTime)
      showTimeModal.value = true
    }

    const closeTimeModal = () => {
      showTimeModal.value = false
      timeEditStudent.value = null
    }

    const saveTimeEdit = async () => {
      const student = timeEditStudent.value
      if (!student) return

      timeEditSaving.value = true
      try {
        await attendanceAPI.markAttendance(
          student.id,
          timeEditStatus.value,
          timeEditStatus.value === 'absent' ? null : timeEditValue.value || null,
          attendanceDate.value,
          currentSubjectId.value,
        )
        await loadAttendance()
        showAlert(t('attendanceEditor.saved', { name: student.full_name }), 'success')
        closeTimeModal()
      } catch (error) {
        console.error('Failed to update check-in:', error)
        showAlert(t('attendanceEditor.failed'), 'warning')
      } finally {
        timeEditSaving.value = false
      }
    }

    const resetCurrentClassAttendance = () => {
      if (!requireSubject()) return
      if (students.value.length === 0) {
        showAlert('No students to reset', 'warning')
        return
      }

      askAction({
        title: 'Reset attendance',
        message: `Reset ${currentSubjectName.value} attendance for ${currentClassName.value} on ${attendanceDate.value}?`,
        variant: 'danger',
        confirmText: 'Reset',
        onConfirm: async () => {
          loading.value = true
          try {
            await attendanceAPI.resetClassAttendance(
              currentClassId.value,
              attendanceDate.value,
              currentSubjectId.value,
            )
            await loadAttendance()
            showAlert(
              `${currentSubjectName.value} attendance reset for ${currentClassName.value}`,
              'success',
            )
          } catch (error) {
            console.error('Failed to reset attendance:', error)
            showAlert('Failed to reset attendance', 'warning')
          } finally {
            loading.value = false
          }
        },
      })
    }

    const markAllPresentInClass = () => {
      if (!requireSubject()) return
      if (students.value.length === 0) {
        showAlert('No students to mark', 'warning')
        return
      }

      askAction({
        title: 'Mark all present',
        message: `Mark all students in ${currentClassName.value} as present for ${currentSubjectName.value}?`,
        confirmText: 'Mark all',
        onConfirm: async () => {
          loading.value = true
          try {
            const serverStatus = isTodaySelected() ? 'auto' : 'present'
            await attendanceAPI.bulkMarkAttendance(
              currentClassId.value,
              serverStatus,
              null,
              attendanceDate.value,
              currentSubjectId.value,
            )
            await loadAttendance()
            showAlert(
              isTodaySelected()
                ? 'All students checked in — late students marked automatically'
                : 'All students marked as PRESENT',
              'success',
            )
          } catch (error) {
            console.error('Failed to mark all students:', error)
            showAlert('Failed to mark all students', 'warning')
          } finally {
            loading.value = false
          }
        },
      })
    }

    const exportAttendanceToExcel = async () => {
      if (students.value.length === 0) {
        showAlert('No students to export', 'warning')
        return
      }

      try {
        const XLSX = await import('xlsx')
        const className = currentClassName.value
        const exportDate = attendanceDate.value

        const worksheetData = [
          [`ATTENDANCE REPORT - ${className}`],
          [`Subject: ${currentSubjectName.value || '—'}`],
          [`Date: ${exportDate}`],
          [`Late threshold: After ${lateAfterLabel.value} (${policy.value.timezone})`],
          [`Check-in window: ${attendanceWindowLabel.value}`],
          [`Generated: ${new Date().toLocaleString()}`],
          [],
          ['#', 'Student Code', 'Student Name', 'Class', 'Status', 'Check-in Time']
        ]

        filteredStudents.value.forEach((s, idx) => {
          const statusText = s.status === 'present' ? 'Present' : (s.status === 'late' ? 'Late' : 'Absent')
          worksheetData.push([
            idx + 1,
            s.student_code || '-',
            s.full_name,
            currentClassName.value,
            statusText,
            formatCheckInTime(s.checkInTime) || '—'
          ])
        })

        worksheetData.push([])
        worksheetData.push([
          `Total Students: ${filteredStudents.value.length}`,
          `Present: ${gradePresentCount.value}`,
          `Late: ${gradeLateCount.value}`,
          `Absent: ${gradeAbsentCount.value}`,
          `Attendance Rate: ${gradeAttendanceRate.value}%`
        ])

        const wb = XLSX.utils.book_new()
        const ws = XLSX.utils.aoa_to_sheet(worksheetData)
        ws['!cols'] = [{ wch: 5 }, { wch: 15 }, { wch: 25 }, { wch: 8 }, { wch: 12 }, { wch: 15 }]
        XLSX.utils.book_append_sheet(wb, ws, `${className}_Attendance`)
        XLSX.writeFile(wb, `Attendance_${className}_${exportDate}.xlsx`)
        showAlert(`Exported attendance to Excel`, 'success')
      } catch (error) {
        console.error('Failed to export:', error)
        showAlert('Failed to export', 'warning')
      }
    }

    // Computed properties
    const filteredStudents = computed(() => {
      if (!searchQuery.value.trim()) return students.value
      const query = searchQuery.value.toLowerCase()
      return students.value.filter(s =>
        s.full_name?.toLowerCase().includes(query) ||
        s.student_code?.toLowerCase().includes(query)
      )
    })

    const paginatedFilteredStudents = computed(() => {
      const start = (currentPage.value - 1) * pageSize.value
      return filteredStudents.value.slice(start, start + pageSize.value)
    })

    const totalPages = computed(() =>
      Math.max(1, Math.ceil(filteredStudents.value.length / pageSize.value)),
    )

    // Summary/export numbers must cover the whole filtered class, not just
    // the current page.
    const gradePresentCount = computed(() =>
      filteredStudents.value.filter(s => s.status === 'present').length
    )
    const gradeLateCount = computed(() =>
      filteredStudents.value.filter(s => s.status === 'late').length
    )
    const gradeAbsentCount = computed(() =>
      filteredStudents.value.filter(s => s.status === 'absent').length
    )
    const gradeAttendanceRate = computed(() => {
      const total = filteredStudents.value.length
      if (total === 0) return 0
      const attended = gradePresentCount.value + gradeLateCount.value
      return ((attended / total) * 100).toFixed(1)
    })

    const lateAfterLabel = computed(() =>
      attendanceAPI.formatTime12h(policy.value.lateAfter),
    )

    // Server stores check-in times as HH:MM:SS (24h); show a readable 12h time.
    const formatCheckInTime = (value) =>
      value ? attendanceAPI.formatTime12h(value) : ''

    const attendanceWindowLabel = computed(() => {
      const open = attendanceAPI.formatTime12h(policy.value.attendanceOpen)
      const close = attendanceAPI.formatTime12h(policy.value.attendanceClose)
      return open && close ? `${open} – ${close}` : ''
    })

    // Keep a live school-time clock; the server still decides the final
    // status, this is only a UI hint.
    const serverClockLabel = computed(() => {
      try {
        return new Intl.DateTimeFormat('en-US', {
          timeZone: policy.value.timezone || 'Asia/Phnom_Penh',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }).format(clockNow.value)
      } catch (error) {
        return clockNow.value.toLocaleTimeString()
      }
    })

    const currentSchoolDate = computed(() => {
      try {
        return new Intl.DateTimeFormat('en-CA', {
          timeZone: policy.value.timezone || 'Asia/Phnom_Penh',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(clockNow.value)
      } catch (error) {
        return attendanceAPI.getTodayDate()
      }
    })

    // ======================
    // SCHEDULE INTEGRATION
    // ======================

    const loadScheduleNow = async () => {
      try {
        const { data } = await getScheduleNow()
        scheduleNow.value = data || null
      } catch (error) {
        console.warn('Scheduled class is unavailable:', error)
        scheduleNow.value = null
      }
    }

    const scheduleBanner = computed(() => {
      if (!scheduleNow.value) return null

      const isCurrent = Boolean(scheduleNow.value.current?.entries?.length)
      const slot = isCurrent
        ? scheduleNow.value.current
        : scheduleNow.value.next?.entries?.length
          ? scheduleNow.value.next
          : null
      if (!slot) return null

      const entry = slot.entries[0]
      return {
        entry,
        isCurrent,
        dayLabel: slot.dayLabel || '',
        periodLabel: slot.periodLabel || '',
        className: entry.className || '—',
        subjectName: entry.subjectName || '—',
        teacherName: entry.teacherName,
      }
    })

    // Select the timetable class/subject so staff can mark it immediately.
    const applyScheduleEntry = (entry) => {
      if (!entry) return

      currentClassId.value = entry.classId
      const selectedClass = classOptions.value.find(
        c => Number(c.id) === Number(entry.classId),
      )
      if (selectedClass) currentClassName.value = selectedClass.name

      currentSubjectId.value = entry.subjectId
      pendingScheduleSubjectId.value = null
      updateSubjectOptions()

      if (scheduleNow.value?.date) {
        attendanceDate.value = scheduleNow.value.date
      }

      searchQuery.value = ''
      currentPage.value = 1
      loadAttendance()
    }

    // The Schedule page links here with ?classId=&subjectId=.
    const applyScheduleQuery = () => {
      const classId = Number(route.query.classId)
      const subjectId = Number(route.query.subjectId)

      if (Number.isInteger(classId) && classId > 0) {
        currentClassId.value = classId
      }
      if (Number.isInteger(subjectId) && subjectId > 0) {
        pendingScheduleSubjectId.value = subjectId
      }
      if (typeof route.query.date === 'string') {
        attendanceDate.value = route.query.date
      }
    }

    const applyPendingScheduleSubject = () => {
      if (!pendingScheduleSubjectId.value) return

      currentSubjectId.value = pendingScheduleSubjectId.value
      pendingScheduleSubjectId.value = null
      updateSubjectOptions()
      if (currentClassId.value) loadAttendance()
    }

    const {
      value: classQrValue, seconds: qrSeconds, pending: qrPending,
      error: qrError, localOnly, refresh: refreshQr,
    } = useClassQr(showClassQr, currentClassId, currentSubjectId)

    const classQrSubtitle = computed(() =>
      [currentClassName.value, currentSubjectName.value]
        .filter(Boolean)
        .join(' · '),
    )

    const studentQrValue = computed(
      () => selectedStudent.value?.student_code || '',
    )

    const openClassQr = () => {
      if (!currentClassId.value) {
        showAlert(t('qr.selectClassFirst'), 'warning')
        return
      }
      if (!requireSubject()) return
      if (!isTodaySelected()) {
        showAlert(t('qr.todayOnly'), 'warning')
        return
      }
      showClassQr.value = true
    }

    const closeClassQr = () => {
      showClassQr.value = false
      loadAttendance()
    }

    const openScanner = () => {
      showScanner.value = true
    }

    const openStudentQr = (student) => {
      selectedStudent.value = student
      showStudentQr.value = true
    }

    const isClassQr = (raw) => {
      const text = String(raw || '').trim()
      if (!/^https?:\/\//i.test(text)) return false
      try {
        const url = new URL(text)
        return (
          url.searchParams.has('class') || /^\/c\/\d+/.test(url.pathname)
        )
      } catch (error) {
        return false
      }
    }

    const extractStudentCode = (raw) => {
      const text = String(raw || '').trim()
      if (!text) return ''

      if (/^https?:\/\//i.test(text)) {
        try {
          const url = new URL(text)
          const direct =
            url.searchParams.get('studentCode') ||
            url.searchParams.get('student') ||
            url.searchParams.get('code')
          if (direct) return direct.trim()
        } catch (error) {
          console.error('Failed to parse scanned URL:', error)
        }
        return ''
      }

      return text
    }

    const handleScannedCode = async (raw) => {
      if (!requireSubject()) return
      const code = extractStudentCode(raw)
      if (!code) {
        showAlert(
          isClassQr(raw) ? t('qr.classQrScanned') : t('qr.invalidCode'),
          'warning',
        )
        return
      }

      loading.value = true

      try {
        const payload = {
          studentCode: code,
          classId: currentClassId.value || undefined,
          date: attendanceDate.value || undefined,
          subjectId: currentSubjectId.value || undefined,
        }

        const response = await attendanceAPI.staffCheckIn(payload)
        const data = response.data || {}
        const name = data.student?.fullName || code

        await loadAttendance()

        if (data.alreadyCheckedIn) {
          showAlert(t('qr.alreadyCheckedIn', { name }), 'warning')
        } else {
          const statusLabel =
            data.status === 'late' ? t('checkIn.late') : t('checkIn.present')
          showAlert(
            t('qr.checkedIn', { name, status: statusLabel }),
            'success',
          )
        }
      } catch (error) {
        console.error('QR check-in failed:', error)
        const message = error?.response?.data?.message
        if (Array.isArray(message)) {
          showAlert(message.join(', '), 'warning')
        } else {
          showAlert(message || t('qr.checkInFailed'), 'warning')
        }
      } finally {
        loading.value = false
      }
    }

    // Reset page when search changes
    watch(searchQuery, () => {
      currentPage.value = 1
    })

    // Reset page when the visible result set shrinks.
    watch(totalPages, (pages) => {
      if (currentPage.value > pages) currentPage.value = pages
    })

    // Watchers
    watch(currentClassId, () => {
      updateSubjectOptions()
      if (currentClassId.value) {
        loadAttendance()
      }
    })

    watch(attendanceDate, () => {
      if (currentClassId.value) {
        loadAttendance()
      }
    })

    // Lifecycle
    onMounted(async () => {
      if (!attendanceDate.value) {
        attendanceDate.value = attendanceAPI.getTodayDate()
      }

      clockTimer = setInterval(() => {
        clockNow.value = new Date()
      }, 1000)

      await loadPolicy()
      applyScheduleQuery()
      await loadTeacherSubjects()
      await loadSubjects()
      await loadClasses()
      applyPendingScheduleSubject()
      await loadScheduleNow()
      // The currentClassId watcher filters subjects and loads attendance.
    })

    onUnmounted(() => {
      clearInterval(clockTimer)
    })

    return {
      canEdit,
      actionDialog,
      confirmAction,
      closeActionDialog,
      classOptions,
      classStudentCounts,
      currentClassId,
      currentClassName,
      subjectOptions,
      currentSubjectId,
      currentSubjectName,
      selectSubject,
      attendanceDate,
      alertMessage,
      alertType,
      searchQuery,
      students,
      filteredStudents,
      paginatedFilteredStudents,
      gradePresentCount,
      gradeLateCount,
      gradeAbsentCount,
      gradeAttendanceRate,
      currentPage,
      totalPages,
      pageSize,
      lateAfterLabel,
      attendanceWindowLabel,
      serverClockLabel,
      formatCheckInTime,
      policy,
      scheduleNow,
      scheduleBanner,
      applyScheduleEntry,
      truncateText,
      selectClass,
      markPresent,
      markLate,
      markAbsent,
      openTimeModal,
      closeTimeModal,
      saveTimeEdit,
      showTimeModal,
      timeEditStudent,
      timeEditStatus,
      timeEditValue,
      timeEditSaving,
      resetCurrentClassAttendance,
      markAllPresentInClass,
      exportAttendanceToExcel,
      loading,
      // Modal properties
      showAddModal,
      studentForm,
      formErrors,
      generatedStudentId,
      openAddStudentModal,
      closeAddModal,
      saveNewStudent,
      getSelectedClassName,
      getGpaColor,
      // QR state & actions
      t,
      showClassQr,
      showScanner,
      showStudentQr,
      selectedStudent,
      classQrValue, qrSeconds, qrPending, qrError, localOnly, refreshQr,
      classQrSubtitle,
      studentQrValue,
      openClassQr,
      closeClassQr,
      openScanner,
      openStudentQr,
      handleScannedCode,
      tooltip,
      showTooltip,
      hideTooltip
    }
  }
}
</script>

<style scoped>
/* Section labels */
.section-label {
  @apply mb-2 block text-sm font-semibold text-slate-700;
}

.section-title {
  @apply text-sm font-bold text-gray-800;
}

.field-label {
  @apply mb-1.5 block text-xs font-semibold text-gray-600;
}

/* Chips */
.chip {
  @apply inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition;
}

/* Buttons */
.icon-btn {
  @apply flex h-8 w-8 items-center justify-center rounded-lg transition;
}

.page-btn {
  @apply flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition disabled:cursor-not-allowed;
}

/* Modal */
.modal-backdrop {
  @apply fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-3 backdrop-blur-sm md:p-5;
}

.modal-panel {
  @apply max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl;
}

/* Alert transition */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease;
}
.slide-down-enter-from {
  opacity: 0;
  transform: translateY(-12px);
}
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-12px);
}

/* Checkbox styling */
input[type="checkbox"] {
  cursor: pointer;
}
</style>

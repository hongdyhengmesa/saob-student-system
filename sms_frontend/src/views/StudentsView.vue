<template>
  <div class="space-y-5 md:space-y-6">
    <!-- Hero header -->
    <section class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 p-5 md:p-7 text-white shadow-lg shadow-indigo-200/50">
      <div class="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-white/10"></div>
      <div class="pointer-events-none absolute -bottom-20 right-32 h-40 w-40 rounded-full bg-fuchsia-400/20"></div>

      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-indigo-100">
            {{ t('students.directory') }}
          </p>
          <h2 class="flex items-center gap-2.5 text-2xl md:text-3xl font-extrabold tracking-tight">
            <UsersIcon class="h-7 w-7 text-indigo-200" />
            {{ t('students.title') }}
          </h2>
          <p class="mt-1.5 max-w-xl text-xs md:text-sm text-indigo-100">
            {{ t('students.directoryHint') }}
            <span class="font-semibold text-white">• {{ t('students.subtitle', { count: students.length }) }}</span>
          </p>
        </div>

        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
            :title="t('students.export')"
            @click="exportStudentsByGrade"
          >
            <ArrowDownTrayIcon class="h-4 w-4" />
            <span class="hidden sm:inline">{{ t('students.export') }}</span>
          </button>

          <div v-if="canExportCredentials" class="relative">
            <button
              ref="credentialsButtonRef"
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-200/60 bg-amber-300/20 px-4 py-2.5 text-sm font-bold text-amber-50 transition hover:bg-amber-300/30"
              :title="t('students.credentialsExport')"
              :aria-expanded="showCredentialsMenu"
              aria-haspopup="menu"
              @click="toggleCredentialsMenu"
            >
              <KeyIcon class="h-4 w-4" />
              <span class="hidden sm:inline">{{ t('students.credentialsExport') }}</span>
              <ChevronDownIcon class="h-3.5 w-3.5 transition" :class="{ 'rotate-180': showCredentialsMenu }" />
            </button>
          </div>

          <Teleport to="body">
            <div
              v-if="showCredentialsMenu"
              ref="credentialsMenuRef"
              :style="credentialsMenuStyle"
              class="fixed z-[120] w-56 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-xl"
              role="menu"
            >
              <button
                type="button"
                class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                role="menuitem"
                @click="startStudentCredentialsExport('xlsx')"
              >
                <TableCellsIcon class="h-4 w-4 text-emerald-600" />
                {{ t('students.credentialsFormatExcel') }}
              </button>
              <button
                type="button"
                class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                role="menuitem"
                @click="startStudentCredentialsExport('pdf')"
              >
                <DocumentTextIcon class="h-4 w-4 text-rose-600" />
                {{ t('students.credentialsFormatPdf') }}
              </button>
            </div>
          </Teleport>

          <button
            v-if="canEdit"
            class="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-indigo-600 shadow-sm transition hover:-translate-y-px hover:bg-indigo-50"
            @click="openAddModal"
          >
            <PlusIcon class="h-4 w-4" />
            {{ t('students.enroll') }}
          </button>
        </div>
      </div>
    </section>

    <!-- Stats -->
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div
        v-for="stat in statCards"
        :key="stat.label"
        class="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3.5 shadow-sm md:p-4"
      >
        <div :class="['flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', stat.tone]">
          <component :is="stat.icon" class="h-5 w-5" />
        </div>
        <div class="min-w-0">
          <p class="truncate text-[11px] font-medium text-gray-500">{{ stat.label }}</p>
          <p class="truncate text-lg font-extrabold text-gray-800 md:text-xl">{{ stat.value }}</p>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="rounded-2xl border border-gray-100 bg-white p-3.5 shadow-sm md:p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div class="relative w-full lg:flex-1">
          <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">
            {{ t('students.search') }}
          </label>
          <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-[calc(50%_+_6px)] h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            v-model="search"
            type="search"
            class="form-input !py-2.5 pl-9 pr-9"
            :placeholder="t('students.searchPlaceholder')"
          />
          <button
            v-if="search"
            type="button"
            class="absolute right-2.5 top-[calc(50%_+_6px)] -translate-y-1/2 rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            :aria-label="t('students.clear')"
            @click="search = ''"
          >
            <XMarkIcon class="h-4 w-4" />
          </button>
        </div>

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap">
          <div class="min-w-[110px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">{{ t('students.grade') }}</label>
            <select v-model="filterGrade" class="form-input !py-2.5 !px-3">
              <option value="">{{ t('students.all') }}</option>
              <option v-for="grade in gradeOptions" :key="grade" :value="grade">{{ gradeLabel(grade) }}</option>
            </select>
          </div>

          <div class="min-w-[110px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">{{ t('students.class') }}</label>
            <select v-model="filterClass" class="form-input !py-2.5 !px-3">
              <option value="">{{ t('students.all') }}</option>
              <option v-for="c in classFilterOptions" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>

          <div class="min-w-[110px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">{{ t('students.status') }}</label>
            <select v-model="filterStatus" class="form-input !py-2.5 !px-3">
              <option value="">{{ t('students.all') }}</option>
              <option value="Active">{{ t('students.active') }}</option>
              <option value="Inactive">{{ t('students.inactive') }}</option>
            </select>
          </div>

          <div class="min-w-[110px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">{{ t('students.sortBy') }}</label>
            <select v-model="sortBy" class="form-input !py-2.5 !px-3">
              <option value="name">{{ t('students.name') }}</option>
              <option value="sid">{{ t('students.studentId') }}</option>
              <option value="class">{{ t('students.class') }}</option>
              <option value="grade">{{ t('students.grade') }}</option>
              <option value="gpa">{{ t('students.gpa') }}</option>
            </select>
          </div>

          <div class="min-w-[110px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">{{ t('students.sortOrder') }}</label>
            <select v-model="sortDir" class="form-input !py-2.5 !px-3">
              <option value="asc">{{ t('students.ascending') }}</option>
              <option value="desc">{{ t('students.descending') }}</option>
            </select>
          </div>

          <button
            v-if="hasFilters"
            type="button"
            class="inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
            @click="resetFilters"
          >
            <XMarkIcon class="h-3.5 w-3.5" />
            {{ t('students.clear') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Student list -->
    <div v-if="paginatedStudents.length > 0" class="card card-shadow overflow-hidden">
      <!-- Phone cards: no sideways scrolling to read a student at a glance. -->
      <div class="space-y-3 p-3 sm:hidden">
        <article
          v-for="student in paginatedStudents"
          :key="`card-${student.id}`"
          class="rounded-2xl border border-gray-100 bg-white p-3 shadow-sm"
        >
          <div class="flex items-start gap-3">
            <div class="h-10 w-10 shrink-0 overflow-hidden rounded-xl ring-1 ring-gray-100">
              <img v-if="student.photo_url" :src="student.photo_url" :alt="student.name" class="h-full w-full object-cover" />
              <div v-else class="flex h-full w-full items-center justify-center text-xs font-extrabold text-white" :style="avatarStyle(student)">{{ student.initials }}</div>
            </div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-bold text-gray-800">{{ student.name }}</p>
              <p class="truncate text-[11px] text-gray-400">{{ student.email }}</p>
              <code class="mt-1 inline-block rounded-lg bg-gray-100 px-2 py-0.5 font-mono text-[10px] text-gray-600">{{ student.sid }}</code>
            </div>
          </div>

          <div class="mt-3 flex flex-wrap items-center gap-1.5">
            <span class="badge-purple badge text-[10px]">{{ student.gradeLabel }}</span>
            <span class="badge-blue badge text-[10px]">{{ student.class }}</span>
            <span class="badge text-[10px]" :class="student.status === 'Active' ? 'badge-green' : 'badge-red'">
              {{ student.status === 'Active' ? t('students.active') : t('students.inactive') }}
            </span>
          </div>

          <div class="mt-3 flex items-center justify-between gap-3 border-t border-gray-50 pt-3">
            <div class="min-w-0">
              <p class="text-[10px] uppercase tracking-wide text-gray-400">{{ t('students.gpa') }}</p>
              <div class="flex items-center gap-2">
                <span class="text-sm font-extrabold" :class="student.gpa === null ? 'text-gray-400' : 'text-gray-700'">
                  {{ student.gpa === null ? t('students.notAvailable') : student.gpa.toFixed(1) }}
                </span>
                <span class="badge text-[10px]" :class="gradeClass(student.grade)">{{ student.grade }}</span>
              </div>
              <p class="mt-1 truncate text-[10px] text-gray-400">{{ t('students.enrolled') }}: {{ student.enrolled }}</p>
            </div>
            <div v-if="canEdit" class="flex shrink-0 gap-1.5">
              <button type="button" class="rounded-lg p-2 text-gray-400 transition hover:bg-indigo-50 hover:text-indigo-600" :title="t('students.edit')" :aria-label="t('students.edit')" @click="editStudent(student)">
                <PencilSquareIcon class="h-4 w-4" />
              </button>
              <button type="button" class="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600" :title="t('students.delete')" :aria-label="t('students.delete')" @click="openDeleteModal(student)">
                <TrashIcon class="h-4 w-4" />
              </button>
            </div>
          </div>
        </article>
      </div>

      <div class="hidden overflow-x-auto sm:block">
        <table class="w-full min-w-[820px]">
          <thead>
            <tr class="border-b border-gray-100 bg-gray-50/80">
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('students.student') }}</th>
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('students.studentId') }}</th>
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('students.grade') }} / {{ t('students.class') }}</th>
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('students.gpa') }}</th>
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('students.status') }}</th>
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('students.enrolled') }}</th>
              <th class="px-4 py-3 text-center text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('students.actions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50">
            <tr v-for="student in paginatedStudents" :key="student.id" class="transition hover:bg-indigo-50/30">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <div class="h-9 w-9 shrink-0 overflow-hidden rounded-xl ring-1 ring-gray-100">
                    <img v-if="student.photo_url" :src="student.photo_url" :alt="student.name" class="h-full w-full object-cover" />
                    <div v-else class="flex h-full w-full items-center justify-center text-[11px] font-extrabold text-white" :style="avatarStyle(student)">{{ student.initials }}</div>
                  </div>
                  <div class="min-w-0">
                    <p class="truncate text-sm font-bold text-gray-800">{{ student.name }}</p>
                    <p class="truncate text-[11px] text-gray-400">{{ student.email }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">
                <code class="rounded-lg bg-gray-100 px-2 py-1 font-mono text-[11px] text-gray-600">{{ student.sid }}</code>
              </td>
              <td class="px-4 py-3">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="badge-purple badge text-[10px]">{{ student.gradeLabel }}</span>
                  <span class="badge-blue badge text-[10px]">{{ student.class }}</span>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <span class="w-8 text-xs font-extrabold" :class="student.gpa === null ? 'text-gray-400' : 'text-gray-700'">
                    {{ student.gpa === null ? t('students.notAvailable') : student.gpa.toFixed(1) }}
                  </span>
                  <div class="h-1.5 w-16 overflow-hidden rounded-full bg-gray-100">
                    <div class="h-full rounded-full" :style="{ width: (student.gpa === null ? 0 : student.gpa / 4 * 100) + '%', background: gpaColor(student.gpa) }"></div>
                  </div>
                  <span class="badge text-[10px]" :class="gradeClass(student.grade)">{{ student.grade }}</span>
                </div>
              </td>
              <td class="px-4 py-3">
                <span class="badge" :class="student.status === 'Active' ? 'badge-green' : 'badge-red'">
                  <span class="mr-1 h-1.5 w-1.5 rounded-full" :class="student.status === 'Active' ? 'bg-emerald-500' : 'bg-red-500'"></span>
                  {{ student.status === 'Active' ? t('students.active') : t('students.inactive') }}
                </span>
              </td>
              <td class="px-4 py-3 text-[11px] text-gray-500">{{ student.enrolled }}</td>
              <td class="px-4 py-3">
                <div v-if="canEdit" class="flex justify-center gap-1.5">
                  <button type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-indigo-50 hover:text-indigo-600" :title="t('students.edit')" :aria-label="t('students.edit')" @click="editStudent(student)">
                    <PencilSquareIcon class="h-4 w-4" />
                  </button>
                  <button type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600" :title="t('students.delete')" :aria-label="t('students.delete')" @click="openDeleteModal(student)">
                    <TrashIcon class="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Empty state -->
    <div v-else class="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
      <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
        <UsersIcon class="h-8 w-8 text-indigo-400" />
      </div>
      <p class="font-bold text-gray-700">{{ t('students.noStudents') }}</p>
      <p class="mt-1 text-xs text-gray-400">{{ t('students.tryFiltersOrAdd') }}</p>
      <button v-if="canEdit" class="btn-primary btn mt-5" @click="openAddModal">
        <PlusIcon class="h-4 w-4" />
        {{ t('students.enroll') }}
      </button>
    </div>

    <!-- Pagination -->
    <div v-if="filtered.length > 0" class="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <p class="text-[11px] text-gray-500">
        {{ t('students.showing', { start: startIndex + 1, end: endIndex, total: filtered.length }) }}
      </p>

      <div class="flex items-center justify-between gap-2 sm:justify-end">
        <button
          type="button"
          class="rounded-lg p-1.5 transition disabled:cursor-not-allowed disabled:opacity-40"
          :class="currentPage === 1 ? 'bg-gray-100 text-gray-400' : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'"
          :disabled="currentPage === 1"
          :aria-label="t('students.page')"
          @click="prevPage"
        >
          <ChevronLeftIcon class="h-4 w-4" />
        </button>

        <div class="hidden items-center gap-1 sm:flex">
          <button
            v-for="page in displayedPages"
            :key="page"
            type="button"
            class="h-8 min-w-8 rounded-lg px-2 text-xs font-bold transition"
            :class="currentPage === page ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'"
            @click="goToPage(page)"
          >
            {{ page }}
          </button>
        </div>

        <div class="flex items-center gap-1 text-xs sm:hidden">
          <span class="text-gray-500">{{ t('students.page') }}</span>
          <select v-model="currentPage" class="rounded-lg border border-gray-200 px-2 py-1">
            <option v-for="page in totalPages" :key="page" :value="page">{{ page }}</option>
          </select>
          <span class="text-gray-400">{{ t('students.of', { total: totalPages }) }}</span>
        </div>

        <button
          type="button"
          class="rounded-lg p-1.5 transition disabled:cursor-not-allowed disabled:opacity-40"
          :class="currentPage === totalPages ? 'bg-gray-100 text-gray-400' : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'"
          :disabled="currentPage === totalPages"
          :aria-label="t('students.page')"
          @click="nextPage"
        >
          <ChevronRightIcon class="h-4 w-4" />
        </button>

        <label class="ml-1 flex items-center gap-1.5 text-[11px] text-gray-500">
          {{ t('students.show') }}
          <select v-model="itemsPerPage" class="rounded-lg border border-gray-200 px-1.5 py-1">
            <option :value="5">5</option>
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </label>
      </div>
    </div>

    <!-- Enrollment / edit modal -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-sm md:p-6"
      @click.self="closeModal"
    >
      <div class="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <!-- Modal header -->
        <div class="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gray-100 bg-white px-5 py-4 md:px-6">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <UserCircleIcon class="h-5 w-5" />
            </div>
            <div>
              <h3 class="text-lg font-extrabold text-gray-900 md:text-xl">
                {{ editingId ? t('students.editTitle') : t('students.enrollTitle') }}
              </h3>
              <p class="text-[11px] text-gray-500 md:text-xs">
                {{ editingId ? t('students.editSubtitle') : t('students.enrollSubtitle') }}
              </p>
            </div>
          </div>
          <button
            type="button"
            class="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            :aria-label="t('common.close')"
            @click="closeModal"
          >
            <XMarkIcon class="h-5 w-5" />
          </button>
        </div>

        <!-- Modal body -->
        <div class="grid gap-6 px-5 py-5 md:grid-cols-[280px_1fr] md:px-6 md:py-6">
          <!-- Photo uploader -->
          <div>
            <label class="mb-2 flex items-center justify-between">
              <span class="form-label !mb-0">{{ t('students.photo') }}</span>
              <span class="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-500">
                {{ t('students.photoOptional') }}
              </span>
            </label>

            <div
              class="photo-dropzone"
              :class="{ 'photo-dropzone--active': isDragging }"
              @dragover.prevent="isDragging = true"
              @dragleave.prevent="isDragging = false"
              @drop.prevent="onPhotoDrop"
            >
              <div class="h-32 w-32 overflow-hidden rounded-2xl bg-white shadow-md ring-4 ring-white">
                <img
                  v-if="form.photo_url"
                  :src="form.photo_url"
                  :alt="t('students.photoPreview')"
                  class="h-full w-full object-cover"
                />
                <div v-else class="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-50 to-violet-100 text-indigo-400">
                  <PhotoIcon class="h-12 w-12" />
                </div>
              </div>

              <p class="mt-3 text-xs font-bold text-gray-600">{{ t('students.photoDropzone') }}</p>
              <p class="my-1 text-[10px] font-semibold uppercase tracking-wide text-gray-300">{{ t('students.photoOr') }}</p>

              <button type="button" class="btn-outline btn-sm" :disabled="isPreparingPhoto" @click="openFilePicker">
                <CameraIcon class="h-3.5 w-3.5" />
                {{ isPreparingPhoto ? t('students.photoUploading') : (form.photo_url ? t('students.photoChange') : t('students.photoChoose')) }}
              </button>

              <input
                ref="photoInput"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="hidden"
                @change="onPhotoChange"
              />
            </div>

            <p v-if="photoError" class="mt-2 text-[11px] font-semibold text-red-500">{{ photoError }}</p>
            <p v-else class="mt-2 text-[11px] leading-relaxed text-gray-400">{{ t('students.photoHint') }}</p>
            <p v-if="photoFileName" class="mt-1 truncate text-[10px] font-medium text-indigo-500">{{ photoFileName }}</p>

            <button
              v-if="form.photo_url"
              type="button"
              class="mt-2 text-xs font-bold text-red-500 transition hover:text-red-600"
              @click="removePhoto"
            >
              {{ t('students.photoRemove') }}
            </button>
          </div>

          <!-- Details -->
          <div class="space-y-6">
            <div>
              <p class="text-xs font-extrabold uppercase tracking-wider text-indigo-600">{{ t('students.personalInfo') }}</p>
              <p class="mt-0.5 text-[11px] text-gray-400">{{ t('students.personalInfoHint') }}</p>

              <div class="mt-3 grid gap-4 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <label class="form-label required">{{ t('students.studentName') }}</label>
                  <input v-model="form.name" type="text" class="form-input !py-2.5" :placeholder="t('students.namePlaceholder')" />
                </div>

                <div class="sm:col-span-2">
                  <label class="form-label required">{{ t('students.email') }}</label>
                  <input v-model="form.email" type="email" class="form-input !py-2.5" :placeholder="t('students.emailPlaceholder')" />
                </div>

                <div>
                  <label class="form-label">{{ t('students.gender') }}</label>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      v-for="option in ['Male', 'Female']"
                      :key="option"
                      type="button"
                      class="segment-btn"
                      :class="{ 'segment-btn--active': form.gender === option }"
                      @click="form.gender = option"
                    >
                      {{ option === 'Male' ? t('students.male') : t('students.female') }}
                    </button>
                  </div>
                </div>

                <div>
                  <label class="form-label">{{ t('students.studentId') }}</label>
                  <input :value="generatedStudentId" type="text" class="form-input !py-2.5 !bg-gray-50 font-mono text-xs" readonly />
                </div>

                <div>
                  <label class="form-label">{{ t('students.enrollYear') }}</label>
                  <input v-model="form.enrollYear" type="number" class="form-input !py-2.5" />
                </div>

                <div>
                  <label class="form-label">{{ t('students.status') }}</label>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      v-for="option in ['Active', 'Inactive']"
                      :key="option"
                      type="button"
                      class="segment-btn"
                      :class="{ 'segment-btn--active': form.status === option }"
                      @click="form.status = option"
                    >
                      {{ option === 'Active' ? t('students.active') : t('students.inactive') }}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div class="border-t border-gray-100 pt-5">
              <p class="text-xs font-extrabold uppercase tracking-wider text-indigo-600">{{ t('students.academicInfo') }}</p>
              <p class="mt-0.5 text-[11px] text-gray-400">{{ t('students.academicInfoHint') }}</p>

              <div class="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="form-label required">{{ t('students.grade') }}</label>
                  <select v-model="form.grade" class="form-input !py-2.5">
                    <option value="">{{ t('students.selectGrade') }}</option>
                    <option v-for="grade in gradeOptions" :key="grade" :value="grade">{{ gradeLabel(grade) }}</option>
                  </select>
                </div>

                <div>
                  <label class="form-label required">{{ t('students.class') }}</label>
                  <select v-model="form.class" class="form-input !py-2.5">
                    <option value="">{{ t('students.selectClass') }}</option>
                    <option v-for="c in formClassOptions" :key="c.id" :value="c.id">{{ c.name }}</option>
                  </select>
                  <p v-if="!form.grade" class="mt-1 text-[10px] text-amber-600">{{ t('students.chooseGradeFirst') }}</p>
                </div>

                <div class="sm:col-span-2">
                  <label class="form-label">{{ t('students.gpaRange') }}</label>
                  <input
                    v-if="editingId"
                    v-model.number="form.gpa"
                    type="number"
                    step="0.1"
                    min="0"
                    max="4"
                    class="form-input !py-2.5"
                  />
                  <div v-else class="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-3 py-2.5 text-xs text-gray-500">
                    {{ t('students.gpaPending') }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Modal footer -->
        <div class="flex items-center justify-end gap-3 border-t border-gray-100 bg-gray-50/70 px-5 py-4 md:px-6">
          <button type="button" class="btn-outline btn" @click="closeModal">{{ t('students.cancel') }}</button>
          <button type="button" class="btn-primary btn" :disabled="saving || isPreparingPhoto" @click="saveStudent">
            <span v-if="saving">{{ t('common.processing') }}</span>
            <template v-else>{{ editingId ? t('students.updateStudent') : t('students.saveStudent') }}</template>
          </button>
        </div>
      </div>
    </div>

    <!-- Delete modal -->
    <div
      v-if="showDeleteModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      @click.self="closeDeleteModal"
    >
      <div class="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl">
        <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50">
          <TrashIcon class="h-8 w-8 text-red-500" />
        </div>
        <h3 class="text-lg font-extrabold text-gray-900">{{ t('students.deleteTitle') }}</h3>
        <p class="mt-2 text-sm text-gray-500">{{ t('students.deleteConfirm', { name: deletingStudent?.name }) }}</p>
        <p class="mt-1 text-xs font-semibold text-red-400">{{ t('students.deleteWarning') }}</p>
        <div class="mt-6 flex justify-center gap-3">
          <button class="btn-outline btn" @click="closeDeleteModal">{{ t('students.cancel') }}</button>
          <button class="btn-danger btn" @click="deleteStudent">{{ t('students.delete') }}</button>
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
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  AcademicCapIcon,
  ArrowDownTrayIcon,
  CameraIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DocumentTextIcon,
  KeyIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PhotoIcon,
  PlusIcon,
  TableCellsIcon,
  TrashIcon,
  UserCircleIcon,
  UsersIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import {
  getStudents,
  createStudent,
  updateStudent,
  removeStudent,
} from '../services/studentService'
import { exportStudentCredentials as requestStudentCredentials } from '../services/userService'
import { getClasses } from '../services/classService'
import { getApiErrorMessage } from '../services/api'
import { canManageAcademic, canManageUsers } from '../utils/permissions'
import { compressStudentPhoto, PHOTO_ERRORS } from '../utils/photoUpload'
import { t } from '../i18n'

const canEdit = canManageAcademic()
const canExportCredentials = canManageUsers()
const showCredentialsMenu = ref(false)
const credentialsMenuRef = ref(null)
const credentialsButtonRef = ref(null)
const credentialsMenuStyle = ref({})

const {
  actionDialog,
  askAction,
  notifySuccess,
  notifyError,
  confirmAction,
  closeActionDialog,
} = useActionDialog()

const students = ref([])
const classList = ref([])

// Search & filters
const search = ref('')
const filterGrade = ref('')
const filterClass = ref('')
const filterStatus = ref('')
const sortBy = ref('name')
const sortDir = ref('asc')

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(10)

// Modals
const showModal = ref(false)
const showDeleteModal = ref(false)
const deletingStudent = ref(null)
const editingId = ref(null)
const editingStudent = ref(null)
const saving = ref(false)

// Photo upload
const photoInput = ref(null)
const photoFileName = ref('')
const photoError = ref('')
const isDragging = ref(false)
const isPreparingPhoto = ref(false)

const emptyForm = () => ({
  name: '',
  email: '',
  gender: 'Male',
  enrollYear: new Date().getFullYear(),
  grade: '',
  class: '',
  gpa: null,
  status: 'Active',
  photo_url: null,
})

const form = ref(emptyForm())

const generatedStudentId = computed(() => {
  if (editingStudent.value?.sid) return editingStudent.value.sid
  const classCode = String(form.value.class || 0)
  const random = String(Math.floor(1000 + Math.random() * 9000))
  return `SB${form.value.enrollYear}${classCode}${random}`
})

const gradeOptions = computed(() => {
  const grades = new Set(
    classList.value
      .map((c) => Number(c.grade_level))
      .filter((g) => Number.isFinite(g)),
  )
  return [...grades].sort((a, b) => a - b)
})

const gradeLabel = (grade) => t('students.gradeLabel', { grade })

const classFilterOptions = computed(() => {
  if (filterGrade.value === '' || filterGrade.value === null) return classList.value
  return classList.value.filter((c) => Number(c.grade_level) === Number(filterGrade.value))
})

const formClassOptions = computed(() => {
  if (form.value.grade === '' || form.value.grade === null) return []
  return classList.value.filter((c) => Number(c.grade_level) === Number(form.value.grade))
})

const hasFilters = computed(() =>
  Boolean(search.value || filterGrade.value || filterClass.value || filterStatus.value),
)

// Small palette used for covers and initials-only avatars.
const palettes = [
  ['#6366f1', '#a855f7'],
  ['#0ea5e9', '#22d3ee'],
  ['#ec4899', '#f97316'],
  ['#10b981', '#14b8a6'],
]

const paletteFor = (student) => {
  const key = String(student?.name || student?.sid || '')
  const hash = [...key].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return palettes[hash % palettes.length]
}

const avatarStyle = (student) => {
  const [from, to] = paletteFor(student)
  return { background: `linear-gradient(135deg, ${from}, ${to})` }
}

const statCards = computed(() => [
  {
    label: t('students.total'),
    value: students.value.length,
    icon: UsersIcon,
    tone: 'bg-indigo-50 text-indigo-600',
  },
  {
    label: t('students.active'),
    value: activeCount.value,
    icon: CheckCircleIcon,
    tone: 'bg-emerald-50 text-emerald-600',
  },
  {
    label: t('students.classes'),
    value: classCount.value,
    icon: AcademicCapIcon,
    tone: 'bg-sky-50 text-sky-600',
  },
  {
    label: t('students.avgGpa'),
    value: avgGPA.value,
    icon: ChartBarIcon,
    tone: 'bg-amber-50 text-amber-600',
  },
])

watch([search, filterGrade, filterClass, filterStatus, sortBy, sortDir], () => {
  currentPage.value = 1
})

watch(sortBy, (value) => {
  sortDir.value = value === 'gpa' ? 'desc' : 'asc'
})

watch(
  () => form.value.grade,
  () => {
    if (
      form.value.class &&
      !formClassOptions.value.some((c) => String(c.id) === String(form.value.class))
    ) {
      form.value.class = ''
    }
  },
)

watch(filterGrade, () => {
  if (
    filterClass.value &&
    !classFilterOptions.value.some((c) => String(c.id) === String(filterClass.value))
  ) {
    filterClass.value = ''
  }
})

const compareStudents = (a, b) => {
  const direction = sortDir.value === 'desc' ? -1 : 1
  let result = 0

  if (sortBy.value === 'name') result = a.name.localeCompare(b.name)
  else if (sortBy.value === 'sid') result = a.sid.localeCompare(b.sid)
  else if (sortBy.value === 'class') result = a.class.localeCompare(b.class)
  else if (sortBy.value === 'grade') result = (Number(a.gradeLevel) || 0) - (Number(b.gradeLevel) || 0)
  else if (sortBy.value === 'gpa') {
    const aMissing = a.gpa === null
    const bMissing = b.gpa === null
    if (aMissing || bMissing) {
      if (aMissing && bMissing) result = a.name.localeCompare(b.name)
      else return aMissing ? 1 : -1
    } else {
      result = a.gpa - b.gpa
    }
  }

  if (result === 0) result = a.name.localeCompare(b.name)
  return result * direction
}

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()

  return students.value.filter((student) => {
    const matchSearch = !query ||
      student.name.toLowerCase().includes(query) ||
      student.sid.toLowerCase().includes(query)
    const matchGrade = !filterGrade.value || Number(student.gradeLevel) === Number(filterGrade.value)
    const matchClass = !filterClass.value || String(student.class_id) === String(filterClass.value)
    const matchStatus = !filterStatus.value || student.status === filterStatus.value

    return matchSearch && matchGrade && matchClass && matchStatus
  })
})

const sortedStudents = computed(() => [...filtered.value].sort(compareStudents))

const totalPages = computed(() => Math.ceil(filtered.value.length / itemsPerPage.value))
const startIndex = computed(() => (currentPage.value - 1) * itemsPerPage.value)
const endIndex = computed(() => Math.min(startIndex.value + itemsPerPage.value, filtered.value.length))

const paginatedStudents = computed(() =>
  sortedStudents.value.slice(startIndex.value, endIndex.value),
)

const displayedPages = computed(() => {
  const total = totalPages.value
  const current = currentPage.value
  const delta = 2
  const range = []
  const result = []
  let previous

  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
      range.push(i)
    }
  }

  range.forEach((i) => {
    if (previous) {
      if (i - previous === 2) result.push(previous + 1)
      else if (i - previous !== 1) result.push('...')
    }
    result.push(i)
    previous = i
  })

  return result
})

const activeCount = computed(() => students.value.filter((s) => s.status === 'Active').length)
const classCount = computed(() => new Set(students.value.map((s) => s.class)).size)
const avgGPA = computed(() => {
  const graded = students.value
    .map((s) => s.gpa)
    .filter((gpa) => gpa !== null)

  if (graded.length === 0) return t('students.notAvailable')
  return (graded.reduce((sum, gpa) => sum + gpa, 0) / graded.length).toFixed(1)
})

const gpaColor = (gpa) => {
  if (gpa === null || gpa === undefined) return '#cbd5e1'
  if (gpa >= 3.5) return '#22c55e'
  if (gpa >= 3.0) return '#3b82f6'
  if (gpa >= 2.5) return '#f59e0b'
  return '#ef4444'
}

const gradeClass = (grade) => ({
  A: 'badge-green',
  B: 'badge-blue',
  C: 'badge-amber',
  F: 'badge-red',
  '—': 'badge-gray',
}[grade] || 'badge-blue')

const fetchClasses = async () => {
  try {
    const response = await getClasses()
    classList.value = response.data.map((c) => ({
      id: c.id,
      name: c.name,
      grade_level: c.grade_level,
    }))
  } catch (error) {
    console.error('Failed to load classes:', error)
    classList.value = []
  }
}

const fetchStudents = async () => {
  try {
    const response = await getStudents()
    students.value = response.data.map((student) => {
      const matchedClass = classList.value.find((c) => c.id === Number(student.class_id))
      const gradeLevel = matchedClass?.grade_level ?? null

      return {
        id: student.id,
        name: `${student.first_name} ${student.last_name}`,
        first_name: student.first_name,
        last_name: student.last_name,
        email: student.email,
        sid: student.student_code,
        class: matchedClass?.name || t('students.noClass'),
        class_id: Number(student.class_id),
        gradeLevel,
        gradeLabel: gradeLevel === null ? t('students.noGrade') : gradeLabel(gradeLevel),
        gender: student.gender,
        phone: student.phone,
        address: student.address,
        photo_url: student.photo_url || null,
        gpa: student.gpa === null || student.gpa === undefined ? null : Number(student.gpa),
        status: student.status,
        initials: `${student.first_name?.[0] || ''}${student.last_name?.[0] || ''}`,
        grade:
          student.gpa === null || student.gpa === undefined
            ? '—'
            : student.gpa >= 3.5 ? 'A' : student.gpa >= 3.0 ? 'B' : student.gpa >= 2.5 ? 'C' : 'F',
        enrolled: new Date().toISOString().split('T')[0],
      }
    })
  } catch (error) {
    console.error('Failed to load students:', error)
  }
}

const resetFilters = () => {
  search.value = ''
  filterGrade.value = ''
  filterClass.value = ''
  filterStatus.value = ''
  currentPage.value = 1
}

// Export the currently filtered students as one Excel sheet per grade.
const exportStudentsByGrade = async () => {
  if (filtered.value.length === 0) {
    notifyError(t('students.exportEmpty'), t('common.errorTitle'))
    return
  }

  try {
    const XLSX = await import('xlsx')
    const workbook = XLSX.utils.book_new()

    const groups = new Map()
    filtered.value.forEach((student) => {
      const grade = student.gradeLevel ?? 'none'
      if (!groups.has(grade)) groups.set(grade, [])
      groups.get(grade).push(student)
    })

    const grades = [...groups.keys()].sort((a, b) => {
      if (a === 'none') return 1
      if (b === 'none') return -1
      return Number(a) - Number(b)
    })

    grades.forEach((grade) => {
      const rows = groups.get(grade)
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((student) => ({
          [t('students.name')]: student.name,
          [t('students.studentId')]: student.sid,
          [t('students.grade')]: student.gradeLabel,
          [t('students.class')]: student.class,
          [t('students.gender')]: student.gender === 'Female' ? t('students.female') : t('students.male'),
          [t('students.email')]: student.email,
          [t('students.gpa')]: student.gpa === null ? t('students.notAvailable') : student.gpa,
          [t('students.status')]: student.status === 'Active' ? t('students.active') : t('students.inactive'),
          [t('students.enrolled')]: student.enrolled,
        }))

      const sheet = XLSX.utils.json_to_sheet(rows)
      sheet['!cols'] = [
        { wch: 24 }, { wch: 20 }, { wch: 14 }, { wch: 16 },
        { wch: 10 }, { wch: 28 }, { wch: 8 }, { wch: 12 }, { wch: 14 },
      ]

      // Excel sheet names cannot contain these characters or exceed 31 chars.
      const label = grade === 'none' ? t('students.noGrade') : gradeLabel(grade)
      const sheetName = String(label).replace(/[:\\/?*[\]]/g, '-').slice(0, 31) || `Grade ${grade}`
      XLSX.utils.book_append_sheet(workbook, sheet, sheetName)
    })

    XLSX.writeFile(workbook, `students_by_grade_${new Date().toISOString().split('T')[0]}.xlsx`)
    notifySuccess(
      t('students.exportSuccess', { count: filtered.value.length, sheets: grades.length }),
      t('common.successTitle'),
    )
  } catch (error) {
    console.error('Failed to export students:', error)
    notifyError(getApiErrorMessage(error, t('students.exportFailed')), t('common.errorTitle'))
  }
}

const safeSheetName = (name) =>
  String(name).replace(/[:\\/?*[\]]/g, '-').slice(0, 31) || 'Sheet'

const classLabel = (classId) =>
  classList.value.find((c) => Number(c.id) === Number(classId))?.name ||
  t('students.noClass')

const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char],
  )

// Print-friendly document used for the PDF export. Using the browser's print
// engine keeps Khmer names (and other non-Latin scripts) readable, which a
// bundled PDF font would not.
const buildCredentialsPrintHtml = (data) => {
  const accounts = Array.isArray(data.accounts) ? data.accounts : []
  const missing = Array.isArray(data.missing_accounts) ? data.missing_accounts : []
  const generated = new Date(data.generated_at || Date.now()).toLocaleString()

  const accountRows = accounts
    .map(
      (account, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(account.student_code)}</td>
          <td>${escapeHtml(account.full_name)}</td>
          <td>${escapeHtml(classLabel(account.class_id))}</td>
          <td>${escapeHtml(account.email)}</td>
          <td>${escapeHtml(account.username)}</td>
          <td class="password">${escapeHtml(account.password)}</td>
          <td>${escapeHtml(account.account_status)}</td>
        </tr>`,
    )
    .join('')

  const missingRows = missing
    .map(
      (student, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(student.student_code)}</td>
          <td>${escapeHtml(student.full_name)}</td>
          <td>${escapeHtml(classLabel(student.class_id))}</td>
          <td>${escapeHtml(student.email)}</td>
          <td>${escapeHtml(t('students.credentialsNoAccountValue'))}</td>
        </tr>`,
    )
    .join('')

  const accountsTable =
    accounts.length > 0
      ? `
        <h2>${escapeHtml(t('students.credentialsSheet'))} (${accounts.length})</h2>
        <table>
          <thead>
            <tr>
              <th>${escapeHtml(t('students.credentialsNo'))}</th>
              <th>${escapeHtml(t('students.studentId'))}</th>
              <th>${escapeHtml(t('students.name'))}</th>
              <th>${escapeHtml(t('students.class'))}</th>
              <th>${escapeHtml(t('students.email'))}</th>
              <th>${escapeHtml(t('students.credentialsUsername'))}</th>
              <th>${escapeHtml(t('students.credentialsPassword'))}</th>
              <th>${escapeHtml(t('students.status'))}</th>
            </tr>
          </thead>
          <tbody>${accountRows}</tbody>
        </table>`
      : ''

  const missingTable =
    missing.length > 0
      ? `
        <h2>${escapeHtml(t('students.credentialsMissingSheet'))} (${missing.length})</h2>
        <table>
          <thead>
            <tr>
              <th>${escapeHtml(t('students.credentialsNo'))}</th>
              <th>${escapeHtml(t('students.studentId'))}</th>
              <th>${escapeHtml(t('students.name'))}</th>
              <th>${escapeHtml(t('students.class'))}</th>
              <th>${escapeHtml(t('students.email'))}</th>
              <th>${escapeHtml(t('students.credentialsNoAccount'))}</th>
            </tr>
          </thead>
          <tbody>${missingRows}</tbody>
        </table>`
      : ''

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="referrer" content="no-referrer">
  <title>${escapeHtml(t('students.credentialsPdfTitle'))}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      color: #111827;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Khmer', Arial, sans-serif;
    }
    .toolbar {
      display: flex;
      gap: 10px;
      margin-bottom: 20px;
    }
    .toolbar button {
      border: 0;
      border-radius: 9px;
      padding: 10px 16px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      background: #4f46e5;
      color: #fff;
    }
    .toolbar button.ghost {
      background: #e5e7eb;
      color: #374151;
    }
    h1 { margin: 0 0 4px; font-size: 20px; }
    h2 { margin: 24px 0 8px; font-size: 14px; }
    .meta { margin: 0 0 6px; color: #6b7280; font-size: 12px; }
    .warning {
      margin: 0 0 18px;
      padding: 10px 12px;
      border-radius: 8px;
      border: 1px solid #fde68a;
      background: #fffbeb;
      color: #92400e;
      font-size: 12px;
      line-height: 1.5;
    }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #d1d5db; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f3f4f6; font-weight: 700; }
    td.password { font-family: ui-monospace, Menlo, Consolas, monospace; font-weight: 700; letter-spacing: .04em; }
    tr { break-inside: avoid; }
    thead { display: table-header-group; }
    @page { size: A4 landscape; margin: 10mm; }
    @media print {
      body { padding: 0; }
      .toolbar { display: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" onclick="window.print()">${escapeHtml(t('students.credentialsPdfPrint'))}</button>
    <button type="button" class="ghost" onclick="window.close()">${escapeHtml(t('students.credentialsPdfClose'))}</button>
  </div>
  <h1>${escapeHtml(t('students.credentialsPdfTitle'))}</h1>
  <p class="meta">${escapeHtml(generated)}</p>
  <p class="warning">${escapeHtml(t('students.credentialsPdfWarning'))}</p>
  ${accountsTable}
  ${missingTable}
</body>
</html>`
}

const exportStudentLogins = async (format) => {
  const isPdf = format === 'pdf'
  let printWindow = null

  if (isPdf) {
    // Open the window synchronously on the confirm click so pop-up blockers do
    // not reject a window opened after the API request finishes.
    printWindow = window.open('', '_blank')
    if (!printWindow) {
      notifyError(t('students.credentialsPdfBlocked'), t('common.errorTitle'))
      return
    }

    printWindow.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(
        t('students.credentialsPdfTitle'),
      )}</title></head><body style="font-family: sans-serif; padding: 24px; color: #374151;">${escapeHtml(
        t('students.credentialsPreparing'),
      )}</body></html>`,
    )
    printWindow.document.close()
  }

  try {
    // Load the Excel writer before resetting passwords so a failed import
    // cannot leave students with new passwords the admin never receives.
    const XLSX = isPdf ? null : await import('xlsx')
    const { data } = await requestStudentCredentials()
    const accounts = Array.isArray(data.accounts) ? data.accounts : []
    const missing = Array.isArray(data.missing_accounts) ? data.missing_accounts : []

    if (accounts.length === 0 && missing.length === 0) {
      if (printWindow && !printWindow.closed) printWindow.close()
      notifyError(t('students.credentialsEmpty'), t('common.errorTitle'))
      return
    }

    if (isPdf) {
      const html = buildCredentialsPrintHtml(data)
      const stamp = new Date().toISOString().split('T')[0]

      // If the admin closed the preview window while the request was running,
      // fall back to an HTML download so the fresh passwords are not lost.
      if (!printWindow || printWindow.closed) {
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `student_logins_${stamp}.html`
        link.click()
        URL.revokeObjectURL(url)

        notifySuccess(
          t('students.credentialsPdfFallback', { count: accounts.length }),
          t('common.successTitle'),
        )
        return
      }

      printWindow.document.open()
      printWindow.document.write(html)
      printWindow.document.close()
      printWindow.focus()

      setTimeout(() => {
        try {
          if (!printWindow.closed) printWindow.print()
        } catch {
          // The user can still print from the toolbar button.
        }
      }, 500)

      notifySuccess(
        accounts.length > 0
          ? t('students.credentialsPdfSuccess', { count: accounts.length })
          : t('students.credentialsMissingOnly', { missing: missing.length }),
        t('common.successTitle'),
      )
      return
    }

    const workbook = XLSX.utils.book_new()

    if (accounts.length > 0) {
      const rows = accounts.map((account, index) => ({
        [t('students.credentialsNo')]: index + 1,
        [t('students.name')]: account.full_name,
        [t('students.studentId')]: account.student_code,
        [t('students.class')]: classLabel(account.class_id),
        [t('students.email')]: account.email,
        [t('students.credentialsUsername')]: account.username,
        [t('students.credentialsPassword')]: account.password,
        [t('students.status')]: account.account_status,
      }))

      const sheet = XLSX.utils.json_to_sheet(rows)
      sheet['!cols'] = [
        { wch: 6 }, { wch: 24 }, { wch: 16 }, { wch: 18 },
        { wch: 30 }, { wch: 20 }, { wch: 16 }, { wch: 12 },
      ]
      XLSX.utils.book_append_sheet(
        workbook,
        sheet,
        safeSheetName(t('students.credentialsSheet')),
      )
    }

    if (missing.length > 0) {
      const rows = missing.map((student, index) => ({
        [t('students.credentialsNo')]: index + 1,
        [t('students.name')]: student.full_name,
        [t('students.studentId')]: student.student_code,
        [t('students.class')]: classLabel(student.class_id),
        [t('students.email')]: student.email,
        [t('students.credentialsNoAccount')]: t('students.credentialsNoAccountValue'),
      }))

      const sheet = XLSX.utils.json_to_sheet(rows)
      sheet['!cols'] = [
        { wch: 6 }, { wch: 24 }, { wch: 16 }, { wch: 18 },
        { wch: 30 }, { wch: 22 },
      ]
      XLSX.utils.book_append_sheet(
        workbook,
        sheet,
        safeSheetName(t('students.credentialsMissingSheet')),
      )
    }

    const stamp = new Date().toISOString().split('T')[0]
    XLSX.writeFile(workbook, `student_logins_${stamp}.xlsx`)

    notifySuccess(
      accounts.length > 0
        ? t('students.credentialsSuccess', {
            count: accounts.length,
            missing: missing.length,
          })
        : t('students.credentialsMissingOnly', { missing: missing.length }),
      t('common.successTitle'),
    )
  } catch (error) {
    if (printWindow && !printWindow.closed) printWindow.close()
    console.error('Failed to export student credentials:', error)
    notifyError(
      getApiErrorMessage(error, t('students.credentialsFailed')),
      t('common.errorTitle'),
    )
  }
}

const toggleCredentialsMenu = () => {
  if (!showCredentialsMenu.value) {
    const rect = credentialsButtonRef.value?.getBoundingClientRect()
    if (rect) {
      const menuWidth = 224
      const left = Math.max(
        8,
        Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8),
      )
      credentialsMenuStyle.value = {
        top: `${rect.bottom + 8}px`,
        left: `${left}px`,
      }
    }
  }

  showCredentialsMenu.value = !showCredentialsMenu.value
}

const startStudentCredentialsExport = (format) => {
  showCredentialsMenu.value = false
  askAction({
    variant: 'warning',
    title: t('students.credentialsTitle'),
    message: t('students.credentialsConfirm'),
    confirmText:
      format === 'pdf'
        ? t('students.credentialsConfirmPdf')
        : t('students.credentialsConfirmButton'),
    onConfirm: () => exportStudentLogins(format),
  })
}

const prevPage = () => {
  if (currentPage.value > 1) currentPage.value--
}

const nextPage = () => {
  if (currentPage.value < totalPages.value) currentPage.value++
}

const goToPage = (page) => {
  if (page !== '...') currentPage.value = page
}

// --- Photo handling -------------------------------------------------------

const photoErrorText = (code) => ({
  [PHOTO_ERRORS.TYPE]: t('students.photoType'),
  [PHOTO_ERRORS.SIZE]: t('students.photoSize'),
  [PHOTO_ERRORS.DECODE]: t('students.photoDecode'),
}[code] || t('students.photoDecode'))

const applyPhotoFile = async (file) => {
  if (!file) return

  isPreparingPhoto.value = true
  photoError.value = ''

  try {
    form.value.photo_url = await compressStudentPhoto(file)
    photoFileName.value = file.name
  } catch (error) {
    photoError.value = photoErrorText(error?.message)
  } finally {
    isPreparingPhoto.value = false
  }
}

const openFilePicker = () => photoInput.value?.click()

const onPhotoChange = (event) => {
  applyPhotoFile(event.target.files?.[0])
  // Allow choosing the same file again after removing or replacing it.
  event.target.value = ''
}

const onPhotoDrop = (event) => {
  isDragging.value = false
  applyPhotoFile(event.dataTransfer?.files?.[0])
}

const removePhoto = () => {
  form.value.photo_url = null
  photoFileName.value = ''
  photoError.value = ''
  if (photoInput.value) photoInput.value.value = ''
}

// --- Modal actions --------------------------------------------------------

const openAddModal = () => {
  editingId.value = null
  editingStudent.value = null
  form.value = emptyForm()
  photoFileName.value = ''
  photoError.value = ''
  showModal.value = true
}

const saveStudent = async () => {
  if (isPreparingPhoto.value) return

  if (photoError.value) {
    notifyError(photoError.value, t('common.errorTitle'))
    return
  }

  try {
    if (!form.value.name.trim()) {
      alert(t('students.nameRequired'))
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(form.value.email)) {
      alert(t('students.emailInvalid'))
      return
    }

    if (form.value.grade === '' || form.value.grade === null) {
      alert(t('students.gradeRequired'))
      return
    }

    if (!form.value.class) {
      alert(t('students.classRequired'))
      return
    }

    if (
      form.value.gpa !== null &&
      form.value.gpa !== '' &&
      (form.value.gpa < 0 || form.value.gpa > 4)
    ) {
      alert(t('students.gpaInvalid'))
      return
    }

    const names = form.value.name.trim().split(' ')
    const payload = {
      student_code: editingStudent.value?.sid || generatedStudentId.value,
      first_name: names[0] || '',
      last_name: names.slice(1).join(' ') || '',
      gender: form.value.gender || 'Male',
      email: form.value.email.trim(),
      phone: editingStudent.value?.phone || '000000000',
      address: editingStudent.value?.address || 'Phnom Penh',
      class_id: Number(form.value.class),
      gpa:
        form.value.gpa === null || form.value.gpa === ''
          ? null
          : Number(form.value.gpa),
      status: form.value.status,
      photo_url: form.value.photo_url || null,
    }

    const isEditing = Boolean(editingId.value)
    const savedId = editingId.value
    const displayName = form.value.name.trim()

    const performSave = async () => {
      saving.value = true
      try {
        if (isEditing) {
          await updateStudent(savedId, payload)
        } else {
          await createStudent(payload)
        }

        await fetchStudents()
        closeModal()
        notifySuccess(
          isEditing
            ? t('common.updatedMessage', { name: displayName })
            : t('common.createdMessage', { name: displayName }),
          t('common.successTitle'),
        )
      } catch (error) {
        console.error(error)
        notifyError(getApiErrorMessage(error, t('students.saveFailed')), t('common.errorTitle'))
      } finally {
        saving.value = false
      }
    }

    if (isEditing) {
      askAction({
        title: t('common.updateTitle'),
        message: t('common.updateMessage', { name: displayName }),
        confirmText: t('common.save'),
        onConfirm: performSave,
      })
    } else {
      await performSave()
    }
  } catch (error) {
    alert(getApiErrorMessage(error, t('students.saveFailed')))
    console.error(error)
  }
}

const editStudent = (student) => {
  editingId.value = student.id
  editingStudent.value = student
  const selectedClass = classList.value.find((c) => c.name === student.class)
  form.value = {
    name: student.name,
    email: student.email,
    gender: student.gender === 'Female' ? 'Female' : 'Male',
    enrollYear: new Date().getFullYear(),
    grade: selectedClass?.grade_level ?? student.gradeLevel ?? '',
    class: selectedClass?.id || student.class_id || '',
    gpa: student.gpa ?? null,
    status: student.status,
    photo_url: student.photo_url || null,
  }
  photoFileName.value = ''
  photoError.value = ''
  showModal.value = true
}

const openDeleteModal = (student) => {
  deletingStudent.value = student
  showDeleteModal.value = true
}

const deleteStudent = async () => {
  if (!deletingStudent.value) return
  const student = deletingStudent.value
  try {
    await removeStudent(student.id)
    await fetchStudents()
    closeDeleteModal()
    notifySuccess(
      t('common.deletedMessage', { name: student.name }),
      t('common.successTitle'),
    )
  } catch (error) {
    console.error(error)
    notifyError(getApiErrorMessage(error, t('students.deleteFailed')), t('common.errorTitle'))
  }
}

const closeModal = () => {
  showModal.value = false
  editingId.value = null
  editingStudent.value = null
  photoFileName.value = ''
  photoError.value = ''
}

const closeDeleteModal = () => {
  showDeleteModal.value = false
  deletingStudent.value = null
}

const handleCredentialsMenuOutside = (event) => {
  if (!showCredentialsMenu.value) return

  const insideMenu = credentialsMenuRef.value?.contains(event.target)
  const insideButton = credentialsButtonRef.value?.contains(event.target)

  if (!insideMenu && !insideButton) {
    showCredentialsMenu.value = false
  }
}

const closeCredentialsMenu = () => {
  showCredentialsMenu.value = false
}

onMounted(async () => {
  document.addEventListener('click', handleCredentialsMenuOutside)
  window.addEventListener('scroll', closeCredentialsMenu, true)
  window.addEventListener('resize', closeCredentialsMenu)
  await fetchClasses()
  await fetchStudents()
})

onUnmounted(() => {
  document.removeEventListener('click', handleCredentialsMenuOutside)
  window.removeEventListener('scroll', closeCredentialsMenu, true)
  window.removeEventListener('resize', closeCredentialsMenu)
})
</script>

<style scoped>
.photo-dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  border: 2px dashed #c7d2fe;
  border-radius: 1rem;
  background: linear-gradient(160deg, #f8faff, #f5f3ff);
  text-align: center;
  transition: border-color 0.2s, background-color 0.2s;
}

.photo-dropzone--active {
  border-color: #4f46e5;
  background-color: #eef2ff;
}

.segment-btn {
  width: 100%;
  padding: 0.55rem 0.5rem;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  background-color: white;
  color: #6b7280;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.segment-btn:hover {
  border-color: #a5b4fc;
  color: #4f46e5;
}

.segment-btn--active {
  border-color: #4f46e5;
  background-color: #eef2ff;
  color: #4338ca;
  box-shadow: inset 0 0 0 1px #4f46e5;
}

.form-label.required::after {
  content: '*';
  margin-left: 0.2rem;
  color: #ef4444;
}
</style>

<template>
  <div class="space-y-5 md:space-y-6">
    <!-- Hero header -->
    <section class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 p-5 text-white shadow-lg shadow-indigo-200/50 md:p-7">
      <div class="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-white/10"></div>
      <div class="pointer-events-none absolute -bottom-20 right-32 h-40 w-40 rounded-full bg-cyan-300/20"></div>

      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-indigo-100">
            Class Management
          </p>
          <h2 class="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight md:text-3xl">
            <BuildingLibraryIcon class="h-7 w-7 text-indigo-200" />
            Classes
          </h2>
          <p class="mt-1.5 max-w-xl text-xs text-indigo-100 md:text-sm">
            Manage class sections, homeroom teachers, and scheduling
            <span class="font-semibold text-white">• {{ classes.length }} total classes</span>
          </p>
        </div>

        <button
          v-if="canEdit"
          type="button"
          class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-indigo-600 shadow-sm transition hover:-translate-y-px hover:bg-indigo-50"
          @click="openAddModal"
        >
          <PlusIcon class="h-4 w-4" />
          Add Class
        </button>
      </div>
    </section>

    <!-- Stats -->
    <div class="grid grid-cols-2 gap-3 md:grid-cols-5">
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
    <section class="rounded-2xl border border-gray-100 bg-white p-3.5 shadow-sm md:p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div class="relative w-full lg:flex-1">
          <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">Search</label>
          <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-[calc(50%_+_6px)] h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            v-model="search"
            type="search"
            class="form-input !py-2.5 pl-9 pr-9"
            placeholder="Search by class name or teacher..."
          />
          <button
            v-if="search"
            type="button"
            class="absolute right-2.5 top-[calc(50%_+_6px)] -translate-y-1/2 rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            aria-label="Clear search"
            @click="search = ''"
          >
            <XMarkIcon class="h-4 w-4" />
          </button>
        </div>

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap">
          <div class="min-w-[110px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">Grade</label>
            <select v-model="filterGrade" class="form-input !px-3 !py-2.5">
              <option value="">All grades</option>
              <option value="7">Grade 7</option>
              <option value="8">Grade 8</option>
              <option value="9">Grade 9</option>
            </select>
          </div>

          <div class="min-w-[110px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">Status</label>
            <select v-model="filterStatus" class="form-input !px-3 !py-2.5">
              <option value="">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div class="min-w-[110px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">Sort by</label>
            <select v-model="sortBy" class="form-input !px-3 !py-2.5">
              <option value="name">Class name</option>
              <option value="grade">Grade</option>
              <option value="students">Students</option>
              <option value="gpa">GPA</option>
            </select>
          </div>

          <button
            v-if="hasFilters"
            type="button"
            class="inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
            @click="resetFilters"
          >
            <XMarkIcon class="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      <!-- Grade quick filter -->
      <div class="mt-3 flex flex-wrap items-center gap-1.5 border-t border-gray-100 pt-3">
        <span class="mr-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">Quick filter</span>
        <button
          v-for="g in ['All', '7', '8', '9']"
          :key="g"
          type="button"
          class="rounded-lg px-3 py-1.5 text-xs font-bold transition"
          :class="activeGrade === g ? 'bg-indigo-600 text-white shadow-sm' : 'bg-gray-50 text-gray-500 hover:bg-indigo-50 hover:text-indigo-600'"
          @click="activeGrade = g"
        >
          {{ g === 'All' ? 'All Grades' : `Grade ${g}` }}
        </button>
      </div>
    </section>

    <!-- Class directory -->
    <section class="card card-shadow overflow-hidden">
      <!-- Desktop table -->
      <div class="hidden md:block">
        <div class="flex items-center justify-between border-b border-gray-100 bg-gray-50/60 px-4 py-3">
          <div>
            <h3 class="text-sm font-bold text-gray-800">Class Directory</h3>
            <p class="mt-0.5 text-[11px] text-gray-400">Homeroom assignments and enrollment at a glance</p>
          </div>
          <span class="badge badge-indigo">{{ filteredClasses.length }} {{ filteredClasses.length === 1 ? 'result' : 'results' }}</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[920px]">
            <thead>
              <tr class="border-b border-gray-100 bg-gray-50/40">
                <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Class</th>
                <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Grade</th>
                <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Homeroom Teacher</th>
                <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Students / Capacity</th>
                <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Room</th>
                <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Avg GPA</th>
                <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Status</th>
                <th class="px-4 py-3 text-center text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr v-for="c in paginatedClasses" :key="c.id" class="transition hover:bg-indigo-50/30">
                <td class="px-4 py-3">
                  <div class="flex items-center gap-3">
                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                      <BuildingLibraryIcon class="h-4 w-4 text-indigo-600" />
                    </div>
                    <button type="button" class="text-sm font-extrabold text-gray-800 transition hover:text-indigo-600" @click="viewClass(c)">
                      {{ c.name }}
                    </button>
                  </div>
                </td>
                <td class="px-4 py-3">
                  <span class="badge badge-indigo">Grade {{ c.grade }}</span>
                </td>
                <td class="px-4 py-3">
                  <div class="flex items-center gap-2">
                    <div class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold text-white shadow-sm" :style="{ background: c.tcolor }">
                      {{ c.tinit || 'N/A' }}
                    </div>
                    <span class="text-sm font-medium text-gray-700">{{ truncateText(c.teacher || 'Not Assigned', 20) }}</span>
                  </div>
                </td>
                <td class="px-4 py-3">
                  <div class="flex min-w-[160px] items-center gap-2">
                    <span class="w-11 shrink-0 text-right text-xs font-bold text-gray-700">{{ c.students }}/{{ c.cap }}</span>
                    <div class="h-1.5 w-24 overflow-hidden rounded-full bg-gray-100">
                      <div
                        class="h-full rounded-full transition-all"
                        :style="{ width: capacityWidth(c), background: getFillColor(capacityRatio(c)) }"
                      ></div>
                    </div>
                    <span class="text-[11px] text-gray-400">{{ Math.round(capacityRatio(c) * 100) }}%</span>
                  </div>
                </td>
                <td class="px-4 py-3">
                  <span class="flex items-center gap-1.5 text-sm text-gray-600">
                    <HomeIcon class="h-3.5 w-3.5 text-gray-400" />
                    {{ c.room || '—' }}
                  </span>
                </td>
                <td class="px-4 py-3">
                  <span class="inline-flex rounded-lg px-2 py-1 text-xs font-extrabold" :class="gpaTone(c.gpa)">{{ c.gpa }}</span>
                </td>
                <td class="px-4 py-3">
                  <span class="badge" :class="c.status === 'Active' ? 'badge-green' : 'badge-gray'">
                    <span class="mr-1 h-1.5 w-1.5 rounded-full" :class="c.status === 'Active' ? 'bg-emerald-500' : 'bg-gray-400'"></span>
                    {{ c.status }}
                  </span>
                </td>
                <td class="px-4 py-3">
                  <div class="flex justify-center gap-1">
                    <button type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-blue-50 hover:text-blue-600" title="View" aria-label="View class" @click="viewClass(c)">
                      <EyeIcon class="h-4 w-4" />
                    </button>
                    <button v-if="canEdit" type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-indigo-50 hover:text-indigo-600" title="Edit" aria-label="Edit class" @click="editClass(c)">
                      <PencilSquareIcon class="h-4 w-4" />
                    </button>
                    <button v-if="canEdit" type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600" title="Delete" aria-label="Delete class" @click="openDeleteModal(c)">
                      <TrashIcon class="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="paginatedClasses.length === 0">
                <td colspan="8" class="px-4 py-14 text-center">
                  <div class="flex flex-col items-center">
                    <div class="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                      <BuildingLibraryIcon class="h-8 w-8 text-gray-400" />
                    </div>
                    <p class="text-sm font-bold text-gray-600">No classes found</p>
                    <p class="mt-1 text-xs text-gray-400">Try adjusting your filters or add a new class</p>
                    <button v-if="canEdit" type="button" class="btn-primary btn mt-4" @click="openAddModal">
                      <PlusIcon class="h-4 w-4" />
                      Add Class
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Mobile cards -->
      <div class="block space-y-3 p-3 md:hidden">
        <div
          v-for="c in paginatedClasses"
          :key="c.id"
          class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition hover:border-indigo-100"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="flex min-w-0 items-center gap-3">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                <BuildingLibraryIcon class="h-5 w-5 text-indigo-600" />
              </div>
              <div class="min-w-0">
                <p class="truncate text-base font-extrabold text-gray-900">{{ c.name }}</p>
                <div class="mt-1 flex flex-wrap items-center gap-1.5">
                  <span class="badge badge-indigo !text-[10px]">Grade {{ c.grade }}</span>
                  <span class="badge badge-gray !text-[10px]"><HomeIcon class="mr-1 h-3 w-3" />{{ c.room || '—' }}</span>
                </div>
              </div>
            </div>
            <div class="flex shrink-0 gap-1">
              <button type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-blue-50 hover:text-blue-600" aria-label="View class" @click="viewClass(c)">
                <EyeIcon class="h-4 w-4" />
              </button>
              <button v-if="canEdit" type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-indigo-50 hover:text-indigo-600" aria-label="Edit class" @click="editClass(c)">
                <PencilSquareIcon class="h-4 w-4" />
              </button>
              <button v-if="canEdit" type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600" aria-label="Delete class" @click="openDeleteModal(c)">
                <TrashIcon class="h-4 w-4" />
              </button>
            </div>
          </div>

          <div class="mt-3 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3">
            <div class="min-w-0">
              <p class="text-[10px] font-bold uppercase tracking-wide text-gray-400">Teacher</p>
              <div class="mt-1 flex items-center gap-1.5">
                <div class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[9px] font-extrabold text-white" :style="{ background: c.tcolor }">
                  {{ c.tinit || 'N/A' }}
                </div>
                <span class="truncate text-xs font-medium text-gray-700">{{ truncateText(c.teacher || 'Not Assigned', 15) }}</span>
              </div>
            </div>
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wide text-gray-400">Enrollment</p>
              <div class="mt-1.5 flex items-center gap-2">
                <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div class="h-full rounded-full transition-all" :style="{ width: capacityWidth(c), background: getFillColor(capacityRatio(c)) }"></div>
                </div>
                <span class="text-xs font-bold text-gray-700">{{ c.students }}/{{ c.cap }}</span>
              </div>
            </div>
          </div>

          <div class="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
            <div class="flex items-center gap-1.5">
              <span class="text-[10px] font-bold uppercase tracking-wide text-gray-400">GPA</span>
              <span class="inline-flex rounded-lg px-2 py-0.5 text-xs font-extrabold" :class="gpaTone(c.gpa)">{{ c.gpa }}</span>
            </div>
            <span class="badge" :class="c.status === 'Active' ? 'badge-green' : 'badge-gray'">
              <span class="mr-1 h-1.5 w-1.5 rounded-full" :class="c.status === 'Active' ? 'bg-emerald-500' : 'bg-gray-400'"></span>
              {{ c.status }}
            </span>
          </div>
        </div>

        <div v-if="paginatedClasses.length === 0" class="rounded-2xl border border-gray-100 bg-white px-6 py-12 text-center">
          <div class="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
            <BuildingLibraryIcon class="h-8 w-8 text-gray-400" />
          </div>
          <p class="text-sm font-bold text-gray-600">No classes found</p>
          <p class="mt-1 text-xs text-gray-400">Try adjusting your filters</p>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="filteredClasses.length > 0" class="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-2 text-[11px] text-gray-500">
          <span>Show</span>
          <select v-model="itemsPerPage" class="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-700 outline-none focus:border-indigo-400">
            <option :value="5">5</option>
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
          <span class="hidden sm:inline">• Showing {{ startIndex + 1 }}–{{ endIndex }} of {{ filteredClasses.length }} classes</span>
        </div>

        <div class="flex items-center gap-1">
          <button
            type="button"
            :disabled="currentPage === 1"
            class="rounded-lg p-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40"
            :class="currentPage === 1 ? 'bg-gray-100 text-gray-400' : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'"
            aria-label="Previous page"
            @click="prevPage"
          >
            <ChevronLeftIcon class="h-4 w-4" />
          </button>

          <div class="hidden gap-1 sm:flex">
            <button
              v-for="page in displayedPages"
              :key="page"
              type="button"
              class="h-8 min-w-8 rounded-lg px-1.5 text-xs font-bold transition"
              :class="currentPage === page ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'"
              @click="goToPage(page)"
            >
              {{ page }}
            </button>
          </div>

          <select v-model.number="currentPage" class="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-700 outline-none focus:border-indigo-400 sm:hidden" aria-label="Page number">
            <option v-for="page in totalPages" :key="page" :value="page">Page {{ page }} / {{ totalPages }}</option>
          </select>

          <button
            type="button"
            :disabled="currentPage === totalPages"
            class="rounded-lg p-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40"
            :class="currentPage === totalPages ? 'bg-gray-100 text-gray-400' : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'"
            aria-label="Next page"
            @click="nextPage"
          >
            <ChevronRightIcon class="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>

    <!-- Grade overview -->
    <section>
      <div class="mb-3">
        <h3 class="text-sm font-bold text-gray-800">Grade Overview</h3>
        <p class="mt-0.5 text-[11px] text-gray-400">Enrollment and performance by grade level</p>
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div v-for="g in gradeSummary" :key="g.grade" class="card card-shadow card-hover p-4">
          <div class="mb-3 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <div
                class="flex h-8 w-8 items-center justify-center rounded-lg"
                :class="g.grade == 7 ? 'bg-indigo-50 text-indigo-600' : g.grade == 8 ? 'bg-pink-50 text-pink-600' : 'bg-teal-50 text-teal-600'"
              >
                <AcademicCapIcon class="h-4 w-4" />
              </div>
              <span class="text-xs font-extrabold uppercase tracking-wide text-gray-600">Grade {{ g.grade }}</span>
            </div>
            <span class="text-[11px] font-semibold text-gray-400">{{ g.classes }} {{ g.classes === 1 ? 'class' : 'classes' }}</span>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div class="rounded-xl bg-gray-50 p-2.5">
              <p class="text-[10px] text-gray-400">Students</p>
              <p class="text-sm font-extrabold text-blue-600">{{ g.students }}</p>
            </div>
            <div class="rounded-xl bg-gray-50 p-2.5">
              <p class="text-[10px] text-gray-400">Avg GPA</p>
              <p class="text-sm font-extrabold" :style="{ color: gpaColor(g.gpa) }">{{ g.gpa }}</p>
            </div>
          </div>

          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
            <div
              class="h-full rounded-full transition-all"
              :class="g.grade == 7 ? 'bg-indigo-500' : g.grade == 8 ? 'bg-pink-500' : 'bg-teal-500'"
              :style="{ width: (g.students / maxStudentsPerGrade * 100) + '%' }"
            ></div>
          </div>
        </div>
      </div>
    </section>

    <!-- Add / Edit modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm md:p-4" @click.self="closeModal">
      <div class="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl md:rounded-3xl">
        <div class="flex items-start justify-between border-b border-gray-100 bg-gradient-to-r from-indigo-50/80 to-white px-5 py-4 md:px-6">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <component :is="editingId ? PencilSquareIcon : PlusIcon" class="h-5 w-5" />
            </div>
            <div>
              <h3 class="text-lg font-extrabold text-gray-900 md:text-xl">{{ editingId ? 'Edit Class' : 'Add Class' }}</h3>
              <p class="mt-0.5 text-xs text-gray-500">{{ editingId ? 'Update class information' : 'Create a new class section' }}</p>
            </div>
          </div>
          <button type="button" class="rounded-lg p-1 text-gray-400 transition hover:bg-white hover:text-gray-700" aria-label="Close" @click="closeModal">
            <XMarkIcon class="h-5 w-5" />
          </button>
        </div>

        <div class="max-h-[70vh] overflow-y-auto px-5 py-5 md:px-6">
          <p class="mb-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-gray-400">Class Information</p>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="form-label">Class Name <span class="text-red-500">*</span></label>
              <input v-model="form.name" type="text" class="form-input !py-2.5" placeholder="7A" />
            </div>
            <div>
              <label class="form-label">Grade <span class="text-red-500">*</span></label>
              <select v-model.number="form.grade" class="form-input !py-2.5">
                <option value="">Select grade</option>
                <option :value="7">Grade 7</option>
                <option :value="8">Grade 8</option>
                <option :value="9">Grade 9</option>
              </select>
            </div>
            <div>
              <label class="form-label">Homeroom Teacher</label>
              <input v-model="form.teacher" type="text" class="form-input !py-2.5" placeholder="Teacher name" />
            </div>
            <div>
              <label class="form-label">Room</label>
              <input v-model="form.room" type="text" class="form-input !py-2.5" placeholder="Room number" />
            </div>
          </div>

          <p class="mb-3 mt-6 text-[10px] font-extrabold uppercase tracking-[0.18em] text-gray-400">Enrollment & Status</p>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="form-label">Students</label>
              <input v-model.number="form.students" type="number" min="0" class="form-input !py-2.5" />
            </div>
            <div>
              <label class="form-label">Capacity</label>
              <input v-model.number="form.cap" type="number" min="1" class="form-input !py-2.5" />
            </div>
            <div>
              <label class="form-label">Average GPA</label>
              <input v-model.number="form.gpa" type="number" step="0.1" min="0" max="4" class="form-input !py-2.5" />
            </div>
            <div>
              <label class="form-label">Status</label>
              <select v-model="form.status" class="form-input !py-2.5">
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </div>
          </div>
        </div>

        <div class="flex justify-end gap-3 border-t border-gray-100 bg-gray-50/50 px-5 py-4 md:px-6">
          <button type="button" class="btn-outline btn" :disabled="saving" @click="closeModal">Cancel</button>
          <button type="button" class="btn-primary btn" :disabled="saving" @click="saveClass">
            <span v-if="saving" class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
            {{ saving ? 'Saving...' : (editingId ? 'Update Class' : 'Save Class') }}
          </button>
        </div>
      </div>
    </div>

    <!-- View modal -->
    <div v-if="showViewModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm md:p-4" @click.self="closeViewModal">
      <div class="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl md:rounded-3xl">
        <div class="flex items-start justify-between border-b border-gray-100 bg-gradient-to-r from-indigo-50/80 to-white px-5 py-4 md:px-6">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <EyeIcon class="h-5 w-5" />
            </div>
            <div>
              <h3 class="text-lg font-extrabold text-gray-900 md:text-xl">Class Details</h3>
              <p class="mt-0.5 text-xs text-gray-500">Detailed class information</p>
            </div>
          </div>
          <button type="button" class="rounded-lg p-1 text-gray-400 transition hover:bg-white hover:text-gray-700" aria-label="Close" @click="closeViewModal">
            <XMarkIcon class="h-5 w-5" />
          </button>
        </div>

        <div v-if="selectedClass" class="max-h-[70vh] space-y-3 overflow-y-auto px-5 py-5 md:px-6">
          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-xl bg-indigo-50/70 p-3.5">
              <p class="text-[10px] font-bold uppercase tracking-wide text-gray-500">Class</p>
              <p class="mt-1 text-lg font-extrabold text-gray-900">{{ selectedClass.name }}</p>
            </div>
            <div class="rounded-xl bg-purple-50/70 p-3.5">
              <p class="text-[10px] font-bold uppercase tracking-wide text-gray-500">Grade</p>
              <p class="mt-1 text-lg font-extrabold text-gray-900">Grade {{ selectedClass.grade }}</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-xl bg-gray-50 p-3.5">
              <p class="text-[10px] font-bold uppercase tracking-wide text-gray-500">Homeroom Teacher</p>
              <p class="mt-1 text-sm font-bold text-gray-800">{{ selectedClass.teacher || 'Not Assigned' }}</p>
            </div>
            <div class="rounded-xl bg-gray-50 p-3.5">
              <p class="text-[10px] font-bold uppercase tracking-wide text-gray-500">Room</p>
              <p class="mt-1 text-sm font-bold text-gray-800">{{ selectedClass.room || '—' }}</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-xl bg-gray-50 p-3.5">
              <p class="text-[10px] font-bold uppercase tracking-wide text-gray-500">Students</p>
              <p class="mt-1 text-lg font-extrabold text-gray-900">{{ selectedClass.students }} / {{ selectedClass.cap }}</p>
              <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-200">
                <div
                  class="h-full rounded-full transition-all"
                  :style="{ width: capacityWidth(selectedClass), background: getFillColor(capacityRatio(selectedClass)) }"
                ></div>
              </div>
            </div>
            <div class="rounded-xl bg-gray-50 p-3.5">
              <p class="text-[10px] font-bold uppercase tracking-wide text-gray-500">Average GPA</p>
              <p class="mt-1 text-xl font-extrabold" :style="{ color: gpaColor(selectedClass.gpa) }">{{ selectedClass.gpa }}</p>
            </div>
          </div>

          <div class="flex items-center justify-between rounded-xl bg-gray-50 p-3.5">
            <p class="text-[10px] font-bold uppercase tracking-wide text-gray-500">Status</p>
            <span class="badge" :class="selectedClass.status === 'Active' ? 'badge-green' : 'badge-gray'">{{ selectedClass.status }}</span>
          </div>
        </div>

        <div class="flex justify-end border-t border-gray-100 bg-gray-50/50 px-5 py-4 md:px-6">
          <button type="button" class="btn-primary btn" @click="closeViewModal">Close</button>
        </div>
      </div>
    </div>

    <!-- Delete modal -->
    <div v-if="showDeleteModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm md:p-4" @click.self="closeDeleteModal">
      <div class="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl md:rounded-3xl md:p-6">
        <div class="flex justify-center">
          <div class="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 md:h-16 md:w-16">
            <TrashIcon class="h-7 w-7 text-red-500 md:h-8 md:w-8" />
          </div>
        </div>
        <div class="mt-4 text-center md:mt-5">
          <h3 class="text-lg font-extrabold text-gray-900 md:text-xl">Delete Class</h3>
          <p class="mt-2 text-xs text-gray-500 md:text-sm">
            Are you sure you want to delete
            <span class="font-bold text-gray-800">{{ selectedClass?.name }}</span>?
          </p>
          <p class="mt-1 text-[11px] text-red-400">This action cannot be undone.</p>
        </div>
        <div class="mt-6 flex justify-center gap-3 md:mt-8">
          <button type="button" class="btn-outline btn" @click="closeDeleteModal">Cancel</button>
          <button type="button" class="btn-danger btn" @click="confirmDelete">Delete</button>
        </div>
      </div>
    </div>

    <ActionDialog v-bind="actionDialog" @confirm="confirmAction" @cancel="closeActionDialog" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
  PlusIcon,
  PencilSquareIcon,
  TrashIcon,
  EyeIcon,
  BuildingLibraryIcon,
  AcademicCapIcon,
  UsersIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ChartPieIcon,
  HomeIcon,
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'
import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import { getClasses, createClass, updateClass, removeClass } from '../services/classService'
import { canManageAcademic } from '../utils/permissions'
import { t } from '../i18n'

const canEdit = canManageAcademic()

const {
  actionDialog,
  askAction,
  notifySuccess,
  notifyError,
  confirmAction,
  closeActionDialog,
} = useActionDialog()

// Helper to truncate text
const truncateText = (text, length) => {
  if (!text) return '—'
  return text.length > length ? text.substring(0, length) + '...' : text
}

// Data
const classes = ref([])
const activeGrade = ref('All')
const search = ref('')
const filterGrade = ref('')
const filterStatus = ref('')
const sortBy = ref('name')
const loading = ref(false)
const saving = ref(false)

// Modal states
const showModal = ref(false)
const showViewModal = ref(false)
const showDeleteModal = ref(false)
const editingId = ref(null)
const selectedClass = ref(null)

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(10)

// Reset page when filters change
watch([search, filterGrade, filterStatus, activeGrade, sortBy], () => {
  currentPage.value = 1
})

// Form
const form = ref({
  name: '',
  grade: '',
  teacher: '',
  students: 0,
  cap: 40,
  room: '',
  gpa: 0,
  status: 'Active',
})

// Fetch Classes
const fetchClasses = async () => {
  try {
    loading.value = true
    const response = await getClasses()
    classes.value = response.data.map((c) => ({
      id: c.id,
      name: c.name,
      grade: c.grade_level,
      grade_level: c.grade_level,
      teacher: c.teacher,
      students: Number(c.students),
      cap: Number(c.capacity),
      capacity: Number(c.capacity),
      room: c.room,
      gpa: Number(c.gpa),
      status: c.status,
      tinit: c.teacher?.split(' ').map(t => t[0]).join('').toUpperCase().substring(0, 2),
      tcolor: c.grade_level == 7 ? '#6366f1' : c.grade_level == 8 ? '#ec4899' : '#14b8a6',
    }))
  } catch (error) {
    console.error('Fetch Error:', error)
  } finally {
    loading.value = false
  }
}

// Computed - Stats
const totalStudents = computed(() => classes.value.reduce((sum, c) => sum + c.students, 0))
const overallAvgGPA = computed(() => {
  if (classes.value.length === 0) return '0.0'
  const sum = classes.value.reduce((acc, c) => acc + c.gpa, 0)
  return (sum / classes.value.length).toFixed(1)
})
const activeClasses = computed(() => classes.value.filter(c => c.status === 'Active').length)
const fillRate = computed(() => {
  if (classes.value.length === 0) return 0
  const totalCapacity = classes.value.reduce((sum, c) => sum + c.cap, 0)
  if (totalCapacity === 0) return 0
  return Math.round((totalStudents.value / totalCapacity) * 100)
})
const maxStudentsPerGrade = computed(() => {
  const max = Math.max(...gradeSummary.value.map(g => g.students))
  return max || 100
})
const statCards = computed(() => [
  { label: 'Total Classes', value: classes.value.length, icon: AcademicCapIcon, tone: 'bg-indigo-50 text-indigo-600' },
  { label: 'Students', value: totalStudents.value, icon: UsersIcon, tone: 'bg-blue-50 text-blue-600' },
  { label: 'Average GPA', value: overallAvgGPA.value, icon: ChartBarIcon, tone: 'bg-emerald-50 text-emerald-600' },
  { label: 'Active', value: activeClasses.value, icon: CheckCircleIcon, tone: 'bg-green-50 text-green-600' },
  { label: 'Fill Rate', value: `${fillRate.value}%`, icon: ChartPieIcon, tone: 'bg-purple-50 text-purple-600' },
])

// Computed - Filtered Classes
const filteredClasses = computed(() => {
  let result = classes.value.filter((c) => {
    const matchSearch = !search.value || 
      c.name.toLowerCase().includes(search.value.toLowerCase()) ||
      c.teacher?.toLowerCase().includes(search.value.toLowerCase())
    const matchGrade = !filterGrade.value || c.grade == filterGrade.value
    const matchStatus = !filterStatus.value || c.status === filterStatus.value
    const matchActiveGrade = activeGrade.value === 'All' || c.grade == activeGrade.value
    return matchSearch && matchGrade && matchStatus && matchActiveGrade
  })
  
  // Sort
  result.sort((a, b) => {
    if (sortBy.value === 'name') return a.name.localeCompare(b.name)
    if (sortBy.value === 'grade') return a.grade - b.grade
    if (sortBy.value === 'students') return b.students - a.students
    if (sortBy.value === 'gpa') return b.gpa - a.gpa
    return 0
  })
  
  return result
})

// Pagination Computed
const totalPages = computed(() => Math.ceil(filteredClasses.value.length / itemsPerPage.value))
const startIndex = computed(() => (currentPage.value - 1) * itemsPerPage.value)
const endIndex = computed(() => Math.min(startIndex.value + itemsPerPage.value, filteredClasses.value.length))
const paginatedClasses = computed(() => filteredClasses.value.slice(startIndex.value, endIndex.value))
const hasFilters = computed(() => Boolean(search.value || filterGrade.value || filterStatus.value || activeGrade.value !== 'All'))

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

// Reset Filters
const resetFilters = () => {
  search.value = ''
  filterGrade.value = ''
  filterStatus.value = ''
  activeGrade.value = 'All'
  currentPage.value = 1
}

// Grade Summary
const gradeSummary = computed(() => {
  return [7, 8, 9].map((grade) => {
    const gradeClasses = classes.value.filter(c => c.grade == grade)
    const totalStudents = gradeClasses.reduce((sum, c) => sum + c.students, 0)
    const avgGpa = gradeClasses.length ? (gradeClasses.reduce((sum, c) => sum + c.gpa, 0) / gradeClasses.length).toFixed(1) : 0
    return { grade, classes: gradeClasses.length, students: totalStudents, gpa: avgGpa }
  })
})

// UI Helpers
const gpaColor = (gpa) => {
  if (gpa >= 3.5) return '#22c55e'
  if (gpa >= 3.0) return '#f59e0b'
  return '#ef4444'
}

const gpaTone = (gpa) => {
  if (gpa >= 3.5) return 'bg-emerald-50 text-emerald-700'
  if (gpa >= 3.0) return 'bg-amber-50 text-amber-700'
  return 'bg-red-50 text-red-700'
}

const capacityRatio = (c) => (c.cap > 0 ? c.students / c.cap : 0)
const capacityWidth = (c) => `${Math.min(100, capacityRatio(c) * 100)}%`

const getFillColor = (ratio) => {
  if (ratio > 0.85) return '#f59e0b'
  return '#22c55e'
}

// Modal Functions
const openAddModal = () => {
  editingId.value = null
  form.value = {
    name: '',
    grade: '',
    teacher: '',
    students: 0,
    cap: 40,
    room: '',
    gpa: 0,
    status: 'Active',
  }
  showModal.value = true
}

const saveClass = async () => {
  try {
    if (!form.value.name || !form.value.grade) {
      notifyError('Class name and grade are required', t('common.errorTitle'))
      return
    }

    const payload = {
      name: form.value.name,
      grade_level: String(form.value.grade),
      teacher: form.value.teacher,
      students: Number(form.value.students),
      capacity: Number(form.value.cap),
      room: form.value.room,
      gpa: Number(form.value.gpa),
      status: form.value.status,
    }

    const isEditing = Boolean(editingId.value)
    const savedId = editingId.value
    const displayName = form.value.name

    const performSave = async () => {
      if (saving.value) return
      saving.value = true
      try {
        if (isEditing) {
          await updateClass(Number(savedId), payload)
        } else {
          await createClass(payload)
        }
        await fetchClasses()
        closeModal()
        notifySuccess(
          isEditing
            ? t('common.updatedMessage', { name: displayName })
            : t('common.createdMessage', { name: displayName }),
          t('common.successTitle'),
        )
      } catch (error) {
        console.error('Save Error:', error)
        notifyError('Failed to save class', t('common.errorTitle'))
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
    console.error('Save Error:', error)
    notifyError('Failed to save class', t('common.errorTitle'))
  }
}

const editClass = (c) => {
  editingId.value = Number(c.id)
  form.value = {
    name: c.name,
    grade: c.grade_level || c.grade,
    teacher: c.teacher,
    students: Number(c.students),
    cap: Number(c.capacity || c.cap),
    room: c.room,
    gpa: Number(c.gpa),
    status: c.status,
  }
  showModal.value = true
}

const viewClass = (c) => {
  selectedClass.value = c
  showViewModal.value = true
}

const openDeleteModal = (c) => {
  selectedClass.value = c
  showDeleteModal.value = true
}

const confirmDelete = async () => {
  const target = selectedClass.value
  if (!target) return
  try {
    await removeClass(target.id)
    await fetchClasses()
    closeDeleteModal()
    notifySuccess(
      t('common.deletedMessage', { name: target.name }),
      t('common.successTitle'),
    )
  } catch (error) {
    console.error('Delete Error:', error)
    notifyError('Failed to delete class', t('common.errorTitle'))
  }
}

const closeModal = () => {
  showModal.value = false
  editingId.value = null
}

const closeViewModal = () => {
  showViewModal.value = false
  selectedClass.value = null
}

const closeDeleteModal = () => {
  showDeleteModal.value = false
  selectedClass.value = null
}

// Lifecycle
onMounted(() => {
  fetchClasses()
})
</script>

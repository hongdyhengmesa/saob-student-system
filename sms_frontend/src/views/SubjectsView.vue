<template>
  <div class="space-y-4 md:space-y-5">
    <!-- Header -->
    <header class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div class="flex items-start gap-3">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <BookOpenIcon class="h-5 w-5" />
        </div>
        <div>
          <h2 class="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">Subjects</h2>
          <p class="mt-0.5 text-xs text-gray-500 md:text-sm">
            Subject catalogue &middot; {{ families.length }} subject families &middot; {{ subjects.length }} grade entries
          </p>
        </div>
      </div>

      <button v-if="canEdit" class="btn-primary shadow-btn" @click="openAddModal">
        <PlusIcon class="h-4 w-4" />
        <span class="hidden sm:inline">Add subject</span>
        <span class="sm:hidden">Add</span>
      </button>
    </header>

    <!-- Summary -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <div class="card card-shadow p-4">
        <div class="flex items-start justify-between gap-2">
          <p class="text-xs font-medium text-gray-500">Subject families</p>
          <BookOpenIcon class="h-3.5 w-3.5 text-gray-400" />
        </div>
        <p class="mt-2 text-2xl font-bold text-gray-900">{{ families.length }}</p>
        <p class="mt-0.5 text-[10px] text-gray-400">{{ subjects.length }} grade entries</p>
      </div>
      <div class="card card-shadow p-4">
        <div class="flex items-start justify-between gap-2">
          <p class="text-xs font-medium text-gray-500">Core</p>
          <StarIcon class="h-3.5 w-3.5 text-gray-400" />
        </div>
        <p class="mt-2 text-2xl font-bold text-indigo-600">{{ coreCount }}</p>
      </div>
      <div class="card card-shadow p-4">
        <div class="flex items-start justify-between gap-2">
          <p class="text-xs font-medium text-gray-500">Science</p>
          <BeakerIcon class="h-3.5 w-3.5 text-gray-400" />
        </div>
        <p class="mt-2 text-2xl font-bold text-blue-600">{{ scienceCount }}</p>
      </div>
      <div class="card card-shadow p-4">
        <div class="flex items-start justify-between gap-2">
          <p class="text-xs font-medium text-gray-500">Average score</p>
          <ChartBarIcon class="h-3.5 w-3.5 text-gray-400" />
        </div>
        <p class="mt-2 text-2xl font-bold text-emerald-600">{{ avgPerformance }}%</p>
      </div>
      <div class="card card-shadow p-4">
        <div class="flex items-start justify-between gap-2">
          <p class="text-xs font-medium text-gray-500">Students</p>
          <UsersIcon class="h-3.5 w-3.5 text-gray-400" />
        </div>
        <p class="mt-2 text-2xl font-bold text-purple-600">{{ totalStudents }}</p>
      </div>
    </section>

    <!-- Filters -->
    <section class="card card-shadow space-y-4 p-4 md:p-5">
      <div class="grid gap-3 md:grid-cols-[1fr_180px_180px] md:items-end">
        <div>
          <label class="section-label">Search</label>
          <div class="relative">
            <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              v-model="search"
              type="text"
              class="filter-input w-full pl-9"
              placeholder="Search by subject, code, or teacher..."
            />
          </div>
        </div>
        <div>
          <label class="section-label">Category</label>
          <select v-model="filterCategory" class="filter-select w-full">
            <option value="">All categories</option>
            <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div>
          <label class="section-label">Sort by</label>
          <select v-model="sortBy" class="filter-select w-full">
            <option value="name">Name</option>
            <option value="grade_level">Grade</option>
            <option value="avg">Average score</option>
            <option value="enrolled">Students</option>
          </select>
        </div>
      </div>

      <div>
        <div class="mb-2 flex items-center justify-between">
          <label class="section-label !mb-0">Grade level</label>
          <button
            v-if="search || filterCategory || filterGrade || sortBy !== 'name'"
            class="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            @click="resetFilters"
          >
            Clear filters
          </button>
        </div>
        <div class="flex gap-2 overflow-x-auto pb-1">
          <button
            v-for="g in grades"
            :key="g"
            class="chip"
            :class="filterGrade === g
              ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
              : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200'"
            @click="filterGrade = filterGrade === g ? '' : g"
          >
            {{ g }}
            <span class="text-[10px] font-medium opacity-60">{{ gradeCounts[g] || 0 }}</span>
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
        <span class="badge badge-indigo">Grades 7&ndash;9 &middot; Khmer 100 pts</span>
        <span class="badge badge-green">Grade 9 &middot; Math 100 pts</span>
        <span class="badge badge-amber">Grade 9 &middot; Bio / Geo / Hist 35 pts</span>
        <span class="badge badge-gray">All other subjects &middot; 50 pts</span>
        <span class="text-[11px] text-gray-400">Full marks: 500 (Grades 7&ndash;8) &middot; 440 (Grade 9) &middot; 400 (other grades). Grade 9: History, Biology, Geography, Chemistry = 35. Math &amp; Khmer = 100 (Grades 7&ndash;9).</span>
      </div>
    </section>

    <!-- Subject family cards -->
    <section class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 md:gap-4">
      <article
        v-for="family in paginatedFamilies"
        :key="family.key"
        class="card card-shadow p-4 transition duration-200 hover:-translate-y-0.5 md:p-5"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-center gap-3">
            <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-xl">
              {{ family.emoji }}
            </div>
            <div class="min-w-0">
              <p class="truncate font-bold text-gray-900">{{ truncateText(family.name, 26) }}</p>
              <p v-if="family.name_kh" class="truncate text-xs font-medium text-indigo-600">{{ truncateText(family.name_kh, 30) }}</p>
              <p class="mt-0.5 text-[10px] text-gray-400">
                {{ family.variants.length }} grade{{ family.variants.length === 1 ? '' : 's' }} &middot;
                {{ family.codes.join(' · ') }}
              </p>
            </div>
          </div>
          <span class="badge text-[11px]" :class="badgeColor(family.category)">{{ family.category }}</span>
        </div>

        <!-- Grades in this family -->
        <div class="mt-3 space-y-2">
          <div
            v-for="variant in family.variants"
            :key="variant.id"
            class="rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex min-w-0 items-center gap-2">
                <span class="badge badge-indigo whitespace-nowrap text-[11px]">Grade {{ variant.grade_level }}</span>
                <span class="truncate text-[10px] text-gray-400">{{ variant.code }}</span>
              </div>
              <div v-if="canEdit" class="flex items-center gap-0.5">
                <button
                  class="rounded-lg p-1 text-gray-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                  title="Edit this grade"
                  @click="editSubject(variant)"
                >
                  <PencilSquareIcon class="h-3.5 w-3.5" />
                </button>
                <button
                  class="rounded-lg p-1 text-gray-400 transition hover:bg-rose-50 hover:text-rose-600"
                  title="Delete this grade"
                  @click="openDeleteModal(variant)"
                >
                  <TrashIcon class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-gray-500">
              <span class="font-semibold" :class="subjectFullScore(variant) === 100 ? 'text-emerald-600' : subjectFullScore(variant) === 35 ? 'text-amber-600' : 'text-gray-500'">
                {{ subjectFullScore(variant) }} pts
              </span>
              <span v-if="variant.credit_hours != null && variant.credit_hours !== ''" class="font-medium text-indigo-600">{{ variant.credit_hours }} cr</span>
              <span>{{ variant.enrolled }} students</span>
              <span>{{ variant.avg }}% avg</span>
              <span class="font-medium text-gray-600">{{ variant.teacher || 'No teacher' }}</span>
            </div>
            <p v-if="variant.description" class="mt-1 text-[10px] leading-relaxed text-gray-500">{{ truncateText(variant.description, 90) }}</p>
          </div>
        </div>

        <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <p class="text-[11px] text-gray-500">
            <span class="font-semibold text-gray-700">{{ family.enrolled }}</span> students
            <span class="mx-1 text-gray-300">&middot;</span>
            <span class="font-semibold text-gray-700">{{ family.avg }}%</span> average
          </p>
          <div v-if="canEdit" class="flex items-center gap-1.5">
            <button class="btn-outline btn-sm" @click="openAssignModal(family)">
              <UserPlusIcon class="h-3.5 w-3.5" />
              Assign teacher
            </button>
            <button class="btn-outline btn-sm" @click="openAddGradeModal(family)">
              <PlusIcon class="h-3.5 w-3.5" />
              Add grade
            </button>
          </div>
        </div>

        <p class="mt-2 text-[10px] text-gray-400">
          Teacher: <span class="font-semibold text-gray-600">{{ family.teacherLabel }}</span>
        </p>
      </article>
    </section>

    <!-- Empty / Loading -->
    <div v-if="filteredFamilies.length === 0 && !loading" class="card card-shadow px-4 py-14 text-center">
      <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
        <BookOpenIcon class="h-7 w-7" />
      </div>
      <p class="font-semibold text-gray-800">No subjects found</p>
      <p class="mt-1 text-sm text-gray-500">Try adjusting your filters or add a new subject.</p>
      <button v-if="canEdit" class="btn-primary mt-5" @click="openAddModal">
        <PlusIcon class="h-4 w-4" />
        Add subject
      </button>
    </div>

    <div v-if="loading" class="flex justify-center py-12">
      <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600"></div>
    </div>

    <!-- Pagination -->
    <section
      v-if="filteredFamilies.length > 0"
      class="card card-shadow flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:px-5"
    >
      <p class="text-xs text-gray-500">
        Showing <span class="font-semibold text-gray-700">{{ startIndex + 1 }}</span>
        to <span class="font-semibold text-gray-700">{{ endIndex }}</span>
        of <span class="font-semibold text-gray-700">{{ filteredFamilies.length }}</span> subject families
      </p>
      <div class="flex items-center gap-1">
        <button class="page-btn" :disabled="currentPage === 1" @click="prevPage">
          <ChevronLeftIcon class="h-4 w-4" />
        </button>
        <span class="badge badge-indigo">{{ currentPage }} / {{ totalPages }}</span>
        <button class="page-btn" :disabled="currentPage === totalPages" @click="nextPage">
          <ChevronRightIcon class="h-4 w-4" />
        </button>
      </div>
      <div class="flex items-center gap-2 text-xs text-gray-500">
        <label for="subjects-page-size">Rows per page</label>
        <select id="subjects-page-size" v-model.number="itemsPerPage" class="filter-select !px-2 !py-1 text-xs">
          <option :value="6">6</option>
          <option :value="12">12</option>
          <option :value="24">24</option>
        </select>
      </div>
    </section>

    <!-- Add / Edit Modal -->
    <div v-if="showModal" class="modal-backdrop" @click.self="closeModal">
      <div class="modal-panel">
        <div class="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gray-100 bg-white/95 px-5 py-4 backdrop-blur">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-widest text-indigo-500">Subject catalogue</p>
            <h3 class="mt-0.5 text-lg font-bold text-gray-900">{{ editingId ? 'Edit subject grade' : 'Add subject' }}</h3>
            <p class="mt-0.5 text-xs text-gray-500">
              {{ editingId ? 'Update this grade entry' : 'Create one subject for one or more grades' }}
            </p>
          </div>
          <button class="icon-btn text-gray-400 hover:bg-gray-100 hover:text-gray-700" @click="closeModal">
            <span class="text-lg leading-none">&times;</span>
          </button>
        </div>

        <div class="px-5 py-5">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label">Subject name <span class="text-rose-500">*</span></label>
              <input v-model="form.name" type="text" class="form-input" placeholder="English" />
              <p class="mt-1 text-[10px] text-gray-400">Grades with the same name are grouped as one subject.</p>
              <p v-if="errors.name" class="mt-1 text-xs text-rose-600">{{ errors.name }}</p>
            </div>
            <div>
              <label class="field-label">Khmer name</label>
              <input v-model="form.name_kh" type="text" class="form-input" placeholder="ភាសាអង់គ្លេស" lang="km" />
              <p class="mt-1 text-[10px] text-gray-400">Optional. Shown alongside the subject name.</p>
            </div>
            <div>
              <label class="field-label">Subject code <span class="text-rose-500">*</span></label>
              <input v-model="form.code" type="text" class="form-input" placeholder="ENG" />
              <p class="mt-1 text-[10px] text-gray-400">
                {{ editingId ? 'Code for this grade entry.' : 'Base code. If you pick several grades, the grade is appended (e.g. ENG-7A).' }}
              </p>
              <p v-if="errors.code" class="mt-1 text-xs text-rose-600">{{ errors.code }}</p>
            </div>
            <div>
              <label class="field-label">Category <span class="text-rose-500">*</span></label>
              <select v-model="form.category" class="form-input">
                <option value="">Select category</option>
                <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
              </select>
              <p v-if="errors.category" class="mt-1 text-xs text-rose-600">{{ errors.category }}</p>
            </div>
            <div>
              <label class="field-label">Emoji</label>
              <input v-model="form.emoji" type="text" class="form-input" placeholder="📘" />
            </div>

            <!-- Add mode: choose several grades -->
            <div v-if="!editingId" class="sm:col-span-2">
              <label class="field-label">Grade levels <span class="text-rose-500">*</span></label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="g in grades"
                  :key="g"
                  type="button"
                  class="chip"
                  :class="form.grade_levels.includes(g)
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200'"
                  @click="toggleGrade(g)"
                >
                  {{ g }}
                </button>
              </div>
              <p class="mt-1 text-[10px] text-gray-400">Select every grade that offers this subject. They will share one subject family.</p>
              <p v-if="errors.grade_levels" class="mt-1 text-xs text-rose-600">{{ errors.grade_levels }}</p>
              <p v-if="formVariants.length" class="mt-2 text-[11px] text-gray-500">
                Codes:
                <span v-for="(variant, index) in formVariants" :key="variant.grade_level" class="font-semibold text-gray-700">
                  {{ variant.code || '—' }}<span v-if="index < formVariants.length - 1">, </span>
                </span>
              </p>
            </div>

            <!-- Edit mode: one grade -->
            <div v-else>
              <label class="field-label">Grade level <span class="text-rose-500">*</span></label>
              <select v-model="form.grade_level" class="form-input">
                <option value="">Select grade</option>
                <option v-for="g in grades" :key="g" :value="g">{{ g }}</option>
              </select>
              <p v-if="errors.grade_level" class="mt-1 text-xs text-rose-600">{{ errors.grade_level }}</p>
            </div>

            <div>
              <label class="field-label">Teacher</label>
              <input v-model="form.teacher" type="text" class="form-input" list="subject-teacher-options" placeholder="Mr. Dara" />
              <datalist id="subject-teacher-options">
                <option v-for="teacher in teachers" :key="teacher.id" :value="teacherDisplayName(teacher)"></option>
              </datalist>
            </div>
            <div>
              <label class="field-label">Enrolled students</label>
              <input v-model.number="form.enrolled" type="number" min="0" class="form-input" />
            </div>
            <div>
              <label class="field-label">Average score (0&ndash;100)</label>
              <input v-model.number="form.avg" type="number" min="0" max="100" class="form-input" />
            </div>
            <div>
              <label class="field-label">Credit hours</label>
              <input v-model.number="form.credit_hours" type="number" min="0" step="0.5" class="form-input" placeholder="e.g. 3" />
              <p class="mt-1 text-[10px] text-gray-400">Optional. Used for planning/weighting reference.</p>
            </div>
            <div class="sm:col-span-2">
              <label class="field-label">Description</label>
              <textarea v-model="form.description" rows="3" class="form-input" placeholder="Short description of this subject..."></textarea>
            </div>
          </div>

          <div v-if="formFullScores.length" class="mt-5 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="text-[11px] font-bold uppercase tracking-wider text-indigo-500">Full score</p>
                <p class="mt-0.5 text-xs text-gray-500">Derived from the subject and grade level</p>
              </div>
              <div class="text-right">
                <p
                  v-for="item in formFullScores"
                  :key="item.grade"
                  class="text-sm font-bold text-indigo-700"
                >
                  Grade {{ item.grade }}: {{ item.score }} pts
                </p>
              </div>
            </div>
            <p class="mt-2 text-[11px] text-gray-500">
              Khmer is out of 100 in Grades 7&ndash;9. In Grade 9, Math is out of 100 and Biology, Geography and History are out of 35. Every other subject is out of 50.
            </p>
          </div>

          <div v-if="form.name && form.category" class="mt-5 rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-gray-400">Preview</p>
            <div class="mt-2 flex items-center gap-3">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-sm">
                {{ form.emoji || '📘' }}
              </div>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-bold text-gray-900">{{ truncateText(form.name, 25) || 'Subject name' }}</p>
                <p v-if="form.name_kh" class="truncate text-xs text-indigo-600">{{ truncateText(form.name_kh, 30) }}</p>
                <p class="text-xs text-gray-500">
                  {{ form.code || 'CODE' }} &middot; {{ form.category || 'Category' }} &middot;
                  {{ editingId
                    ? `Grade ${form.grade_level || '?'}`
                    : (form.grade_levels.length ? `Grades ${form.grade_levels.join(', ')}` : 'No grade selected') }}
                </p>
              </div>
              <div class="text-right">
                <p class="text-[10px] text-gray-500">Average</p>
                <p class="text-base font-bold" :class="getScoreTextClass(form.avg)">{{ form.avg || 0 }}%</p>
              </div>
            </div>
          </div>
        </div>

        <div class="sticky bottom-0 flex items-center justify-end gap-2 border-t border-gray-100 bg-white/95 px-5 py-4 backdrop-blur">
          <button class="btn-outline" @click="closeModal">Cancel</button>
          <button class="btn-primary shadow-btn" :disabled="saving" @click="saveSubject">
            {{ saving ? 'Saving…' : editingId ? 'Update subject' : 'Save subject' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Assign teacher across grades -->
    <div v-if="showAssignModal" class="modal-backdrop" @click.self="closeAssignModal">
      <div class="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <div class="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-widest text-indigo-500">Teacher assignment</p>
            <h3 class="mt-0.5 text-lg font-bold text-gray-900">{{ assigningFamily?.name }}</h3>
            <p class="mt-0.5 text-xs text-gray-500">Assign one teacher to the selected grades at once.</p>
          </div>
          <button class="icon-btn text-gray-400 hover:bg-gray-100 hover:text-gray-700" @click="closeAssignModal">
            <span class="text-lg leading-none">&times;</span>
          </button>
        </div>

        <div class="space-y-4 px-5 py-5">
          <div>
            <label class="field-label">Teacher</label>
            <input
              v-model="assignTeacherName"
              type="text"
              class="form-input"
              list="assign-teacher-options"
              placeholder="Select a teacher or type a name"
            />
            <datalist id="assign-teacher-options">
              <option v-for="teacher in teachers" :key="teacher.id" :value="teacherDisplayName(teacher)"></option>
            </datalist>
            <p class="mt-1 text-[10px] text-gray-400">Leave the name empty to clear the teacher for the selected grades.</p>
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between">
              <label class="field-label !mb-0">Grades</label>
              <button
                type="button"
                class="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                @click="toggleAllAssignGrades"
              >
                {{ allAssignGradesSelected ? 'Clear all' : 'Select all' }}
              </button>
            </div>
            <div class="space-y-2">
              <label
                v-for="variant in assigningFamily?.variants || []"
                :key="variant.id"
                class="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-100 px-3 py-2.5 transition hover:border-indigo-100 hover:bg-indigo-50/40"
              >
                <div class="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300 text-indigo-600"
                    :checked="assignGradeIds.includes(variant.id)"
                    @change="toggleAssignGrade(variant.id)"
                  />
                  <span class="badge badge-indigo text-[11px]">Grade {{ variant.grade_level }}</span>
                  <span class="text-[11px] text-gray-400">{{ variant.code }}</span>
                </div>
                <span class="truncate text-[11px] text-gray-500">{{ variant.teacher || 'No teacher' }}</span>
              </label>
            </div>
            <p v-if="assignError" class="mt-2 text-xs text-rose-600">{{ assignError }}</p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-4">
          <button class="btn-outline" @click="closeAssignModal">Cancel</button>
          <button class="btn-primary shadow-btn" :disabled="savingAssign" @click="saveAssignTeacher">
            {{ savingAssign ? 'Assigning…' : 'Assign teacher' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Delete Modal -->
    <div v-if="showDeleteModal" class="modal-backdrop" @click.self="closeDeleteModal">
      <div class="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
        <div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <TrashIcon class="h-6 w-6" />
        </div>
        <h3 class="text-base font-bold text-gray-900">Delete subject grade?</h3>
        <p class="mt-1.5 text-sm leading-relaxed text-gray-500">
          <span class="font-semibold text-gray-800">{{ deletingSubject?.name }}</span>
          &middot; Grade {{ deletingSubject?.grade_level }} will be permanently removed.
        </p>
        <div class="mt-5 flex gap-2">
          <button class="btn-outline flex-1 justify-center" @click="closeDeleteModal">Cancel</button>
          <button class="btn flex-1 justify-center bg-rose-600 text-white hover:bg-rose-700" @click="confirmDelete">Delete</button>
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
import { ref, computed, onMounted, watch } from 'vue'
import {
  PlusIcon,
  PencilSquareIcon,
  TrashIcon,
  BookOpenIcon,
  StarIcon,
  BeakerIcon,
  ChartBarIcon,
  UsersIcon,
  UserPlusIcon,
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/vue/24/outline'
import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import {
  getSubjects,
  bulkCreateSubjects,
  assignTeacherToSubjects,
  updateSubject,
  removeSubject,
} from '../services/subjectService'
import { getTeachers } from '../services/teacherService'
import { getApiErrorMessage } from '../services/api'
import { canManageAcademic } from '../utils/permissions'
import { subjectFullScore } from '../utils/scoreRules'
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

// Data
const subjects = ref([])
const teachers = ref([])
const search = ref('')
const filterCategory = ref('')
const filterGrade = ref('')
const sortBy = ref('name')
const loading = ref(false)
const saving = ref(false)

// Modal states
const showModal = ref(false)
const showDeleteModal = ref(false)
const editingId = ref(null)
const deletingSubject = ref(null)

// Assign teacher modal
const showAssignModal = ref(false)
const assigningFamily = ref(null)
const assignGradeIds = ref([])
const assignTeacherName = ref('')
const assignError = ref('')
const savingAssign = ref(false)

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(12)

// Categories and Grades
const categories = ['Core', 'Science', 'Language', 'Social Studies', 'Technology', 'Arts']
const grades = ['7A', '7B', '7C', '8A', '8B', '9A', '9B']

// Errors
const errors = ref({})

// Form
const emptyForm = () => ({
  name: '',
  name_kh: '',
  code: '',
  category: '',
  grade_levels: [],
  grade_level: '',
  teacher: '',
  enrolled: 0,
  avg: 0,
  emoji: '📘',
  description: '',
  credit_hours: null,
})
const form = ref(emptyForm())

const trim = (value) => String(value ?? '').trim()
const normalize = (value) => trim(value).toLowerCase()
const gradeNumber = (value) => {
  const match = String(value ?? '').match(/\d+/)
  return match ? Number(match[0]) : 0
}

const teacherDisplayName = (teacher) =>
  `${teacher.first_name || ''} ${teacher.last_name || ''}`.trim() || teacher.email || 'Teacher'

const asArray = (data) => (Array.isArray(data) ? data : [])

// Reset to page 1 when filters change
watch([search, filterCategory, filterGrade, sortBy, itemsPerPage], () => {
  currentPage.value = 1
})

// Computed - Statistics
const coreCount = computed(() => subjects.value.filter((s) => s.category === 'Core').length)
const scienceCount = computed(() => subjects.value.filter((s) => s.category === 'Science').length)
const totalStudents = computed(() => subjects.value.reduce((sum, s) => sum + (s.enrolled || 0), 0))

const avgPerformance = computed(() => {
  if (!subjects.value.length) return 0
  const total = subjects.value.reduce((sum, s) => sum + (s.avg || 0), 0)
  return Math.round(total / subjects.value.length)
})

const gradeCounts = computed(() =>
  grades.reduce((counts, grade) => {
    counts[grade] = subjects.value.filter((s) => s.grade_level === grade).length
    return counts
  }, {}),
)

// Group grade entries that share the same subject name into one family.
const families = computed(() => {
  const map = new Map()

  subjects.value.forEach((subject) => {
    const key = normalize(subject.name)
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: subject.name,
        name_kh: subject.name_kh || '',
        category: subject.category,
        emoji: subject.emoji || '📘',
        variants: [],
      })
    } else if (!map.get(key).name_kh && subject.name_kh) {
      map.get(key).name_kh = subject.name_kh
    }
    map.get(key).variants.push(subject)
  })

  return [...map.values()].map((family) => {
    const variants = [...family.variants].sort(
      (a, b) => gradeNumber(a.grade_level) - gradeNumber(b.grade_level)
        || String(a.grade_level).localeCompare(String(b.grade_level)),
    )
    const teacherNames = [...new Set(
      variants.map((variant) => trim(variant.teacher)).filter(Boolean),
    )]
    const enrolled = variants.reduce((sum, variant) => sum + (Number(variant.enrolled) || 0), 0)
    const avg = variants.length
      ? Math.round(variants.reduce((sum, variant) => sum + (Number(variant.avg) || 0), 0) / variants.length)
      : 0

    return {
      ...family,
      variants,
      grades: variants.map((variant) => variant.grade_level),
      codes: variants.map((variant) => variant.code),
      teacherNames,
      teacherLabel: teacherNames.length ? teacherNames.join(', ') : 'Not assigned',
      enrolled,
      avg,
    }
  })
})

// Computed - Filtered subject families
const filteredFamilies = computed(() => {
  const query = normalize(search.value)

  let result = families.value.filter((family) => {
    const haystack = [
      family.name,
      family.name_kh,
      family.category,
      family.teacherLabel,
      ...family.codes,
      ...family.grades,
    ].join(' ').toLowerCase()

    const matchSearch = !query || haystack.includes(query)
    const matchCategory = !filterCategory.value || family.category === filterCategory.value
    const matchGrade = !filterGrade.value || family.grades.includes(filterGrade.value)
    return matchSearch && matchCategory && matchGrade
  })

  result = [...result].sort((a, b) => {
    if (sortBy.value === 'name') return a.name.localeCompare(b.name)
    if (sortBy.value === 'avg') return b.avg - a.avg
    if (sortBy.value === 'enrolled') return b.enrolled - a.enrolled
    if (sortBy.value === 'grade_level') {
      return gradeNumber(a.grades[0]) - gradeNumber(b.grades[0])
        || a.name.localeCompare(b.name)
    }
    return 0
  })

  return result
})

// Pagination Computed
const totalPages = computed(() => Math.max(1, Math.ceil(filteredFamilies.value.length / itemsPerPage.value)))
const startIndex = computed(() => (currentPage.value - 1) * itemsPerPage.value)
const endIndex = computed(() => Math.min(startIndex.value + itemsPerPage.value, filteredFamilies.value.length))
const paginatedFamilies = computed(() => filteredFamilies.value.slice(startIndex.value, endIndex.value))

// Pagination Methods
const prevPage = () => { if (currentPage.value > 1) currentPage.value-- }
const nextPage = () => { if (currentPage.value < totalPages.value) currentPage.value++ }

// Reset Filters
const resetFilters = () => {
  search.value = ''
  filterCategory.value = ''
  filterGrade.value = ''
  sortBy.value = 'name'
  currentPage.value = 1
}

// Fetch
const fetchSubjects = async () => {
  loading.value = true
  try {
    const [subjectResult, teacherResult] = await Promise.allSettled([
      getSubjects(),
      getTeachers(),
    ])

    if (subjectResult.status === 'fulfilled') {
      subjects.value = asArray(subjectResult.value.data).map((s) => ({
        id: s.id,
        name: s.name,
        name_kh: s.name_kh || '',
        code: s.code,
        category: s.category,
        grade_level: s.grade_level,
        teacher: s.teacher || '',
        enrolled: s.enrolled || 0,
        avg: s.avg || 0,
        emoji: s.emoji || '📘',
        description: s.description || '',
        credit_hours: s.credit_hours ?? null,
      }))
    }

    if (teacherResult.status === 'fulfilled') {
      teachers.value = asArray(teacherResult.value.data)
    }
  } catch (error) {
    console.error('Fetch Error:', error)
    notifyError(getApiErrorMessage(error, 'Failed to load subjects'), t('common.errorTitle'))
  } finally {
    loading.value = false
  }
}

// UI Helper Functions
const badgeColor = (category) => {
  switch (category) {
    case 'Science': return 'badge-blue'
    case 'Language': return 'badge-green'
    case 'Arts': return 'badge-purple'
    case 'Technology': return 'badge-amber'
    default: return 'badge-indigo'
  }
}

const getScoreTextClass = (score) => {
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  return 'text-red-600'
}

const truncateText = (text, length) => {
  if (!text) return '—'
  return text.length > length ? text.substring(0, length) + '...' : text
}

// Grades picked in the add modal
const toggleGrade = (grade) => {
  const index = form.value.grade_levels.indexOf(grade)
  if (index >= 0) form.value.grade_levels.splice(index, 1)
  else form.value.grade_levels.push(grade)
}

const activeFormGrades = computed(() =>
  editingId.value
    ? (form.value.grade_level ? [form.value.grade_level] : [])
    : form.value.grade_levels,
)

const formFullScores = computed(() =>
  activeFormGrades.value.map((grade) => ({
    grade,
    score: subjectFullScore({
      name: form.value.name,
      code: form.value.code,
      grade_level: grade,
    }),
  })),
)

// Codes that will be created for each selected grade.
const formVariants = computed(() => {
  if (editingId.value) return []
  const base = trim(form.value.code)
  return form.value.grade_levels.map((grade) => ({
    grade_level: grade,
    code: form.value.grade_levels.length > 1 ? `${base}-${grade}` : base,
  }))
})

// Validation
const validateForm = () => {
  errors.value = {}

  const name = trim(form.value.name)
  const code = trim(form.value.code)

  if (!name) errors.value.name = 'Subject name is required'
  if (!code) errors.value.code = 'Subject code is required'
  if (!form.value.category) errors.value.category = 'Category is required'

  if (editingId.value) {
    if (!form.value.grade_level) errors.value.grade_level = 'Grade level is required'
  } else if (!form.value.grade_levels.length) {
    errors.value.grade_levels = 'Choose at least one grade'
  }

  if (name) {
    const targetGrades = editingId.value
      ? (form.value.grade_level ? [form.value.grade_level] : [])
      : form.value.grade_levels

    targetGrades.forEach((grade) => {
      const duplicate = subjects.value.find(
        (subject) =>
          subject.id !== editingId.value
          && normalize(subject.name) === normalize(name)
          && trim(subject.grade_level) === trim(grade),
      )
      if (duplicate) {
        errors.value.name = `${name} already exists for grade ${grade}`
      }
    })
  }

  const targetCodes = editingId.value ? [code] : formVariants.value.map((variant) => variant.code)
  targetCodes.forEach((targetCode) => {
    if (!targetCode) return
    const duplicate = subjects.value.find(
      (subject) =>
        subject.id !== editingId.value
        && normalize(subject.code) === normalize(targetCode),
    )
    if (duplicate) {
      errors.value.code = `Code ${targetCode} is already used by ${duplicate.name} (Grade ${duplicate.grade_level})`
    }
  })

  return Object.keys(errors.value).length === 0
}

// Modal Functions
const openAddModal = () => {
  editingId.value = null
  errors.value = {}
  form.value = emptyForm()
  showModal.value = true
}

const openAddGradeModal = (family) => {
  editingId.value = null
  errors.value = {}
  form.value = {
    ...emptyForm(),
    name: family.name,
    name_kh: family.name_kh || '',
    category: family.category,
    emoji: family.emoji,
    description: family.variants[0]?.description || '',
    credit_hours: family.variants[0]?.credit_hours ?? null,
  }
  showModal.value = true
}

const editSubject = (subject) => {
  editingId.value = subject.id
  errors.value = {}
  form.value = {
    name: subject.name,
    name_kh: subject.name_kh || '',
    code: subject.code,
    category: subject.category,
    grade_levels: [],
    grade_level: subject.grade_level,
    teacher: subject.teacher || '',
    enrolled: subject.enrolled || 0,
    avg: subject.avg || 0,
    emoji: subject.emoji || '📘',
    description: subject.description || '',
    credit_hours: subject.credit_hours ?? null,
  }
  showModal.value = true
}

const saveSubject = async () => {
  if (!validateForm()) return

  const isEditing = Boolean(editingId.value)
  const savedId = editingId.value
  const displayName = trim(form.value.name)
  const payload = {
    name: displayName,
    name_kh: trim(form.value.name_kh) || null,
    category: form.value.category,
    teacher: trim(form.value.teacher),
    enrolled: Number(form.value.enrolled) || 0,
    avg: Number(form.value.avg) || 0,
    emoji: form.value.emoji || '📘',
    description: trim(form.value.description) || null,
    credit_hours: form.value.credit_hours === '' || form.value.credit_hours == null
      ? null
      : Number(form.value.credit_hours),
  }

  const performSave = async () => {
    saving.value = true
    try {
      if (isEditing) {
        await updateSubject(savedId, {
          ...payload,
          code: trim(form.value.code),
          grade_level: form.value.grade_level,
        })
      } else {
        // Bulk create derives each grade's code from `variants`; the endpoint
        // does not accept a top-level `code` and rejects unknown fields.
        await bulkCreateSubjects({
          ...payload,
          variants: formVariants.value,
        })
      }

      await fetchSubjects()
      closeModal()
      notifySuccess(
        isEditing
          ? t('common.updatedMessage', { name: displayName })
          : t('common.createdMessage', { name: displayName }),
        t('common.successTitle'),
      )
    } catch (error) {
      console.error('Save Error:', error)
      notifyError(getApiErrorMessage(error, 'Failed to save subject'), t('common.errorTitle'))
    } finally {
      saving.value = false
    }
  }

  if (isEditing) {
    saving.value = false
    askAction({
      title: t('common.updateTitle'),
      message: t('common.updateMessage', { name: `${displayName} · Grade ${form.value.grade_level}` }),
      confirmText: t('common.save'),
      onConfirm: performSave,
    })
  } else {
    await performSave()
  }
}

const openAssignModal = (family) => {
  assigningFamily.value = family
  assignGradeIds.value = family.variants.map((variant) => variant.id)
  assignTeacherName.value = family.teacherNames.length === 1 ? family.teacherNames[0] : ''
  assignError.value = ''
  showAssignModal.value = true
}

const allAssignGradesSelected = computed(() => {
  const variants = assigningFamily.value?.variants || []
  return variants.length > 0 && variants.every((variant) => assignGradeIds.value.includes(variant.id))
})

const toggleAssignGrade = (id) => {
  const index = assignGradeIds.value.indexOf(id)
  if (index >= 0) assignGradeIds.value.splice(index, 1)
  else assignGradeIds.value.push(id)
}

const toggleAllAssignGrades = () => {
  const variants = assigningFamily.value?.variants || []
  assignGradeIds.value = allAssignGradesSelected.value
    ? []
    : variants.map((variant) => variant.id)
}

const closeAssignModal = () => {
  showAssignModal.value = false
  assigningFamily.value = null
  assignGradeIds.value = []
  assignTeacherName.value = ''
  assignError.value = ''
}

const saveAssignTeacher = async () => {
  if (assignGradeIds.value.length === 0) {
    assignError.value = 'Select at least one grade.'
    return
  }

  try {
    savingAssign.value = true
    assignError.value = ''
    await assignTeacherToSubjects(assignGradeIds.value, trim(assignTeacherName.value))
    const familyName = assigningFamily.value?.name
    await fetchSubjects()
    closeAssignModal()
    notifySuccess(
      `${familyName} teacher updated for the selected grades.`,
      t('common.successTitle'),
    )
  } catch (error) {
    console.error('Assign Error:', error)
    assignError.value = getApiErrorMessage(error, 'Failed to assign teacher')
    notifyError(assignError.value, t('common.errorTitle'))
  } finally {
    savingAssign.value = false
  }
}

const openDeleteModal = (subject) => {
  deletingSubject.value = subject
  showDeleteModal.value = true
}

const confirmDelete = async () => {
  const subject = deletingSubject.value
  if (!subject) return
  try {
    await removeSubject(subject.id)
    await fetchSubjects()
    closeDeleteModal()
    notifySuccess(
      t('common.deletedMessage', { name: `${subject.name} · Grade ${subject.grade_level}` }),
      t('common.successTitle'),
    )
  } catch (error) {
    console.error('Delete Error:', error)
    notifyError(getApiErrorMessage(error, 'Failed to delete subject'), t('common.errorTitle'))
  }
}

const closeModal = () => {
  showModal.value = false
  editingId.value = null
  errors.value = {}
}

const closeDeleteModal = () => {
  showDeleteModal.value = false
  deletingSubject.value = null
}

// Lifecycle
onMounted(fetchSubjects)
</script>

<style scoped>
.section-label {
  @apply mb-2 block text-[11px] font-bold uppercase tracking-wider text-gray-400;
}

.section-title {
  @apply text-sm font-bold text-gray-800;
}

.field-label {
  @apply mb-1.5 block text-xs font-semibold text-gray-600;
}

.chip {
  @apply inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-semibold transition;
}

.icon-btn {
  @apply flex h-8 w-8 items-center justify-center rounded-lg transition;
}

.page-btn {
  @apply flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition disabled:cursor-not-allowed;
}

.modal-backdrop {
  @apply fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-3 backdrop-blur-sm md:p-5;
}

.modal-panel {
  @apply max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl;
}
</style>

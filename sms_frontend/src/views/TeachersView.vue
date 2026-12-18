<template>
  <div class="space-y-5 md:space-y-6">
    <!-- Hero header -->
    <section class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-600 via-indigo-600 to-violet-600 p-5 md:p-7 text-white shadow-lg shadow-indigo-200/50">
      <div class="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-white/10"></div>
      <div class="pointer-events-none absolute -bottom-20 right-32 h-40 w-40 rounded-full bg-cyan-300/20"></div>

      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-indigo-100">
            {{ t('teachers.directory') }}
          </p>
          <h2 class="flex items-center gap-2.5 text-2xl md:text-3xl font-extrabold tracking-tight">
            <UserGroupIcon class="h-7 w-7 text-indigo-200" />
            {{ t('teachers.title') }}
          </h2>
          <p class="mt-1.5 max-w-xl text-xs md:text-sm text-indigo-100">
            {{ t('teachers.directoryHint') }}
            <span class="font-semibold text-white">• {{ t('teachers.subtitle', { count: teachers.length }) }}</span>
          </p>
        </div>

        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
            :title="t('teachers.export')"
            @click="exportTeachersBySubject"
          >
            <ArrowDownTrayIcon class="h-4 w-4" />
            <span class="hidden sm:inline">{{ t('teachers.export') }}</span>
          </button>

          <button
            v-if="canEdit"
            class="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-indigo-600 shadow-sm transition hover:-translate-y-px hover:bg-indigo-50"
            @click="openAddModal"
          >
            <PlusIcon class="h-4 w-4" />
            {{ t('teachers.add') }}
          </button>
        </div>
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
    <div class="rounded-2xl border border-gray-100 bg-white p-3.5 shadow-sm md:p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div class="relative w-full lg:flex-1">
          <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">
            {{ t('teachers.search') }}
          </label>
          <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-[calc(50%_+_6px)] h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            v-model="search"
            type="search"
            class="form-input !py-2.5 pl-9 pr-9"
            :placeholder="t('teachers.searchPlaceholder')"
          />
          <button
            v-if="search"
            type="button"
            class="absolute right-2.5 top-[calc(50%_+_6px)] -translate-y-1/2 rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            :aria-label="t('teachers.clear')"
            @click="search = ''"
          >
            <XMarkIcon class="h-4 w-4" />
          </button>
        </div>

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap">
          <div class="min-w-[110px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">{{ t('teachers.gender') }}</label>
            <select v-model="filterGender" class="form-input !py-2.5 !px-3">
              <option value="">{{ t('teachers.all') }}</option>
              <option value="Male">{{ t('teachers.male') }}</option>
              <option value="Female">{{ t('teachers.female') }}</option>
            </select>
          </div>

          <div class="min-w-[120px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">{{ t('teachers.subject') }}</label>
            <select v-model="filterSubject" class="form-input !py-2.5 !px-3">
              <option value="">{{ t('teachers.allSubjects') }}</option>
              <option v-for="subject in subjects" :key="subject.id" :value="subject.name">{{ subject.name }}</option>
            </select>
          </div>

          <div class="min-w-[110px]">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">{{ t('teachers.sortBy') }}</label>
            <select v-model="sortBy" class="form-input !py-2.5 !px-3">
              <option value="name">{{ t('teachers.name') }}</option>
              <option value="gender">{{ t('teachers.gender') }}</option>
              <option value="position">{{ t('teachers.position') }}</option>
              <option value="subject">{{ t('teachers.subject') }}</option>
            </select>
          </div>

          <button
            v-if="hasFilters"
            type="button"
            class="inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
            @click="resetFilters"
          >
            <XMarkIcon class="h-3.5 w-3.5" />
            {{ t('teachers.clear') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Teacher list -->
    <div v-if="paginatedTeachers.length > 0" class="card card-shadow overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[940px]">
          <thead>
            <tr class="border-b border-gray-100 bg-gray-50/80">
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('teachers.teacher') }}</th>
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('teachers.gender') }}</th>
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('teachers.position') }}</th>
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('teachers.subjects') }}</th>
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('teachers.phone') }}</th>
              <th class="px-4 py-3 text-left text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('teachers.status') }}</th>
              <th class="px-4 py-3 text-center text-[10px] font-extrabold uppercase tracking-wider text-gray-400">{{ t('teachers.actions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50">
            <tr v-for="teacher in paginatedTeachers" :key="teacher.id" class="transition hover:bg-indigo-50/30">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <div class="h-9 w-9 shrink-0 overflow-hidden rounded-xl ring-1 ring-gray-100">
                    <img v-if="teacher.photo_url" :src="teacher.photo_url" :alt="teacher.name" class="h-full w-full object-cover" />
                    <div v-else class="flex h-full w-full items-center justify-center text-[11px] font-extrabold text-white" :style="avatarStyle(teacher)">{{ teacher.initials }}</div>
                  </div>
                  <div class="min-w-0">
                    <p class="truncate text-sm font-bold text-gray-800">{{ teacher.name }}</p>
                    <p class="truncate text-[11px] text-gray-400">{{ teacher.email }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">
                <span class="badge" :class="teacher.gender === 'Male' ? 'badge-blue' : 'badge-pink'">
                  {{ teacher.gender === 'Male' ? t('teachers.male') : t('teachers.female') }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span class="badge badge-gray">{{ positionLabel(teacher.position) }}</span>
              </td>
              <td class="px-4 py-3">
                <div class="flex max-w-[240px] flex-wrap gap-1">
                  <span
                    v-for="subject in uniqueSubjects(teacher.subjects)"
                    :key="subject.id"
                    class="badge badge-indigo"
                  >
                    {{ subject.name }}
                  </span>
                  <span v-if="!teacher.subjects?.length" class="badge badge-gray">
                    {{ t('teachers.notAssigned') }}
                  </span>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-1.5">
                  <PhoneIcon class="h-3.5 w-3.5 text-gray-400" />
                  <span class="text-xs text-gray-600">{{ teacher.phone || '—' }}</span>
                </div>
              </td>
              <td class="px-4 py-3">
                <span class="badge badge-green">
                  <span class="mr-1 h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                  {{ teacher.status }}
                </span>
              </td>
              <td class="px-4 py-3">
                <div v-if="canEdit" class="flex justify-center gap-1.5">
                  <button type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-indigo-50 hover:text-indigo-600" :title="t('students.edit')" :aria-label="t('students.edit')" @click="editTeacher(teacher)">
                    <PencilSquareIcon class="h-4 w-4" />
                  </button>
                  <button type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600" :title="t('teachers.delete')" :aria-label="t('teachers.delete')" @click="openDeleteModal(teacher)">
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
        <UserGroupIcon class="h-8 w-8 text-indigo-400" />
      </div>
      <p class="font-bold text-gray-700">{{ t('teachers.noTeachers') }}</p>
      <p class="mt-1 text-xs text-gray-400">{{ t('teachers.tryFiltersOrAdd') }}</p>
      <button v-if="canEdit" class="btn-primary btn mt-5" @click="openAddModal">
        <PlusIcon class="h-4 w-4" />
        {{ t('teachers.add') }}
      </button>
    </div>

    <!-- Pagination -->
    <div v-if="filteredTeachers.length > 0" class="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <p class="text-[11px] text-gray-500">
        {{ t('teachers.showing', { start: startIndex + 1, end: endIndex, total: filteredTeachers.length }) }}
      </p>

      <div class="flex items-center justify-between gap-2 sm:justify-end">
        <button
          type="button"
          class="rounded-lg p-1.5 transition disabled:cursor-not-allowed disabled:opacity-40"
          :class="currentPage === 1 ? 'bg-gray-100 text-gray-400' : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'"
          :disabled="currentPage === 1"
          :aria-label="t('teachers.page')"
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
          <span class="text-gray-500">{{ t('teachers.page') }}</span>
          <select v-model="currentPage" class="rounded-lg border border-gray-200 px-2 py-1">
            <option v-for="page in totalPages" :key="page" :value="page">{{ page }}</option>
          </select>
          <span class="text-gray-400">{{ t('teachers.of', { total: totalPages }) }}</span>
        </div>

        <button
          type="button"
          class="rounded-lg p-1.5 transition disabled:cursor-not-allowed disabled:opacity-40"
          :class="currentPage === totalPages ? 'bg-gray-100 text-gray-400' : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'"
          :disabled="currentPage === totalPages"
          :aria-label="t('teachers.page')"
          @click="nextPage"
        >
          <ChevronRightIcon class="h-4 w-4" />
        </button>

        <label class="ml-1 flex items-center gap-1.5 text-[11px] text-gray-500">
          {{ t('teachers.show') }}
          <select v-model="itemsPerPage" class="rounded-lg border border-gray-200 px-1.5 py-1">
            <option :value="5">5</option>
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </label>
      </div>
    </div>

    <!-- Add / edit modal -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-sm md:p-6"
      @click.self="closeModal"
    >
      <div class="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div class="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gray-100 bg-white px-5 py-4 md:px-6">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <UserCircleIcon class="h-5 w-5" />
            </div>
            <div>
              <h3 class="text-lg font-extrabold text-gray-900 md:text-xl">
                {{ editingId ? t('teachers.editTitle') : t('teachers.addTitle') }}
              </h3>
              <p class="text-[11px] text-gray-500 md:text-xs">
                {{ editingId ? t('teachers.editSubtitle') : t('teachers.addSubtitle') }}
              </p>
            </div>
          </div>
          <button type="button" class="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700" :aria-label="t('common.close')" @click="closeModal">
            <XMarkIcon class="h-5 w-5" />
          </button>
        </div>

        <div class="grid gap-6 px-5 py-5 md:grid-cols-[280px_1fr] md:px-6 md:py-6">
          <!-- Photo uploader -->
          <div>
            <label class="mb-2 flex items-center justify-between">
              <span class="form-label !mb-0">{{ t('students.photo') }}</span>
              <span class="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-500">{{ t('students.photoOptional') }}</span>
            </label>

            <div
              class="photo-dropzone"
              :class="{ 'photo-dropzone--active': isDragging }"
              @dragover.prevent="isDragging = true"
              @dragleave.prevent="isDragging = false"
              @drop.prevent="onPhotoDrop"
            >
              <div class="h-32 w-32 overflow-hidden rounded-2xl bg-white shadow-md ring-4 ring-white">
                <img v-if="form.photo_url" :src="form.photo_url" :alt="t('students.photoPreview')" class="h-full w-full object-cover" />
                <div v-else class="flex h-full w-full items-center justify-center bg-gradient-to-br from-sky-50 to-indigo-100 text-indigo-400">
                  <PhotoIcon class="h-12 w-12" />
                </div>
              </div>

              <p class="mt-3 text-xs font-bold text-gray-600">{{ t('students.photoDropzone') }}</p>
              <p class="my-1 text-[10px] font-semibold uppercase tracking-wide text-gray-300">{{ t('students.photoOr') }}</p>

              <button type="button" class="btn-outline btn-sm" :disabled="isPreparingPhoto" @click="openFilePicker">
                <CameraIcon class="h-3.5 w-3.5" />
                {{ isPreparingPhoto ? t('students.photoUploading') : (form.photo_url ? t('students.photoChange') : t('students.photoChoose')) }}
              </button>

              <input ref="photoInput" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="onPhotoChange" />
            </div>

            <p v-if="photoError" class="mt-2 text-[11px] font-semibold text-red-500">{{ photoError }}</p>
            <p v-else class="mt-2 text-[11px] leading-relaxed text-gray-400">{{ t('students.photoHint') }}</p>
            <p v-if="photoFileName" class="mt-1 truncate text-[10px] font-medium text-indigo-500">{{ photoFileName }}</p>

            <button v-if="form.photo_url" type="button" class="mt-2 text-xs font-bold text-red-500 transition hover:text-red-600" @click="removePhoto">
              {{ t('students.photoRemove') }}
            </button>
          </div>

          <!-- Details -->
          <div>
            <p class="text-xs font-extrabold uppercase tracking-wider text-indigo-600">{{ t('teachers.personalInfo') }}</p>
            <p class="mt-0.5 text-[11px] text-gray-400">{{ t('teachers.personalInfoHint') }}</p>

            <div class="mt-3 grid gap-4 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label class="form-label required">{{ t('teachers.teacherName') }}</label>
                <input v-model="form.name" type="text" class="form-input !py-2.5" :placeholder="t('teachers.namePlaceholder')" />
              </div>

              <div class="sm:col-span-2">
                <label class="form-label required">{{ t('teachers.email') }}</label>
                <input v-model="form.email" type="email" class="form-input !py-2.5" :placeholder="t('teachers.emailPlaceholder')" />
              </div>

              <div>
                <label class="form-label">{{ t('teachers.gender') }}</label>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    v-for="option in ['Male', 'Female']"
                    :key="option"
                    type="button"
                    class="segment-btn"
                    :class="{ 'segment-btn--active': form.gender === option }"
                    @click="form.gender = option"
                  >
                    {{ option === 'Male' ? t('teachers.male') : t('teachers.female') }}
                  </button>
                </div>
              </div>

              <div>
                <label class="form-label">{{ t('teachers.phone') }}</label>
                <input v-model="form.phone" type="text" class="form-input !py-2.5" :placeholder="t('teachers.phonePlaceholder')" />
              </div>

              <div class="sm:col-span-2">
                <label class="form-label">{{ t('teachers.position') }}</label>
                <select v-model="form.position" class="form-input !py-2.5">
                  <option v-for="option in positionOptions" :key="option.value" :value="option.value">
                    {{ t(option.labelKey) }}
                  </option>
                </select>
              </div>

              <div v-if="form.position === 'teacher'" class="sm:col-span-2">
                <label class="form-label">{{ t('teachers.subjects') }}</label>
                <div class="mt-2 grid max-h-40 grid-cols-2 gap-1 overflow-y-auto rounded-xl border border-gray-200 p-2 sm:grid-cols-3">
                  <label
                    v-for="group in subjectGroups"
                    :key="group.name"
                    class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-gray-700 hover:bg-indigo-50"
                  >
                    <input
                      type="checkbox"
                      :checked="isSubjectGroupSelected(group)"
                      class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      @change="toggleSubjectGroup(group, $event)"
                    />
                    <span class="truncate">{{ group.name }}</span>
                  </label>
                </div>
                <p class="mt-1 text-[11px] text-gray-400">{{ t('teachers.selectSubjectsHint') }}</p>
              </div>

              <div v-else class="sm:col-span-2 rounded-xl bg-gray-50 px-3 py-2 text-[11px] text-gray-500">
                {{ t('teachers.noSubjectsForPosition') }}
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end gap-3 border-t border-gray-100 bg-gray-50/70 px-5 py-4 md:px-6">
          <button type="button" class="btn-outline btn" @click="closeModal">{{ t('common.cancel') }}</button>
          <button type="button" class="btn-primary btn" :disabled="saving || isPreparingPhoto" @click="saveTeacher">
            <span v-if="saving">{{ t('common.processing') }}</span>
            <template v-else>{{ editingId ? t('teachers.updateTeacher') : t('teachers.saveTeacher') }}</template>
          </button>
        </div>
      </div>
    </div>

    <!-- Delete modal -->
    <div v-if="showDeleteModal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" @click.self="closeDeleteModal">
      <div class="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl">
        <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50">
          <TrashIcon class="h-8 w-8 text-red-500" />
        </div>
        <h3 class="text-lg font-extrabold text-gray-900">{{ t('teachers.deleteTitle') }}</h3>
        <p class="mt-2 text-sm text-gray-500">{{ t('teachers.deleteConfirm', { name: deletingTeacher?.name }) }}</p>
        <p class="mt-1 text-xs font-semibold text-red-400">{{ t('teachers.deleteWarning') }}</p>
        <div class="mt-6 flex justify-center gap-3">
          <button class="btn-outline btn" @click="closeDeleteModal">{{ t('common.cancel') }}</button>
          <button class="btn-danger btn" @click="deleteTeacher">{{ t('teachers.delete') }}</button>
        </div>
      </div>
    </div>

    <ActionDialog v-bind="actionDialog" @confirm="confirmAction" @cancel="closeActionDialog" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import {
  ArrowDownTrayIcon,
  BookOpenIcon,
  CameraIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PhoneIcon,
  PhotoIcon,
  PlusIcon,
  TrashIcon,
  UserCircleIcon,
  UserGroupIcon,
  UsersIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import {
  getTeachers,
  createTeacher,
  updateTeacher,
  removeTeacher,
} from '../services/teacherService'
import { getSubjects } from '../services/subjectService'
import { getApiErrorMessage } from '../services/api'
import { canManageAcademic } from '../utils/permissions'
import { compressStudentPhoto, PHOTO_ERRORS } from '../utils/photoUpload'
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

const teachers = ref([])

const search = ref('')
const filterGender = ref('')
const filterSubject = ref('')
const sortBy = ref('name')

const currentPage = ref(1)
const itemsPerPage = ref(10)

const showModal = ref(false)
const showDeleteModal = ref(false)
const deletingTeacher = ref(null)
const editingId = ref(null)
const saving = ref(false)

const photoInput = ref(null)
const photoFileName = ref('')
const photoError = ref('')
const isDragging = ref(false)
const isPreparingPhoto = ref(false)

const subjects = ref([])

const subjectGroups = computed(() => {
  const groups = new Map()
  for (const subject of subjects.value) {
    if (!groups.has(subject.name)) groups.set(subject.name, [])
    groups.get(subject.name).push(subject.id)
  }
  return [...groups].map(([name, ids]) => ({ name, ids }))
})

const positionOptions = [
  { value: 'teacher', labelKey: 'teachers.positionTeacher' },
  { value: 'head_school', labelKey: 'teachers.positionHeadSchool' },
  { value: 'assistant_school', labelKey: 'teachers.positionAssistantSchool' },
  { value: 'after_head_school', labelKey: 'teachers.positionAfterHeadSchool' },
]

const positionLabel = (position) => {
  const option = positionOptions.find((item) => item.value === position)
  return option ? t(option.labelKey) : t('teachers.positionTeacher')
}

const uniqueSubjects = (items) => {
  const seen = new Set()
  return (items || []).filter((subject) => {
    if (seen.has(subject.name)) return false
    seen.add(subject.name)
    return true
  })
}

const loadSubjects = async () => {
  try {
    const response = await getSubjects()
    const rows = Array.isArray(response.data) ? response.data : []
    subjects.value = rows.map((subject) => ({
      id: Number(subject.id),
      name: subject.name,
    }))
  } catch (error) {
    console.error('Failed to load subjects:', error)
  }
}

const emptyForm = () => ({
  name: '',
  email: '',
  gender: 'Male',
  phone: '',
  position: 'teacher',
  subject_ids: [],
  photo_url: null,
})

const form = ref(emptyForm())

const isSubjectGroupSelected = (group) => {
  const selected = new Set(form.value.subject_ids.map(Number))
  return group.ids.every((id) => selected.has(id))
}

const toggleSubjectGroup = (group, event) => {
  const selected = new Set(form.value.subject_ids.map(Number))
  if (event.target.checked) {
    group.ids.forEach((id) => selected.add(id))
  } else {
    group.ids.forEach((id) => selected.delete(id))
  }
  form.value.subject_ids = [...selected]
}

const hasFilters = computed(() =>
  Boolean(search.value || filterGender.value || filterSubject.value),
)

const activeCount = computed(() => teachers.value.length)

const palettes = [
  ['#6366f1', '#a855f7'],
  ['#0ea5e9', '#22d3ee'],
  ['#ec4899', '#f97316'],
]

const avatarStyle = (teacher) => {
  const key = String(teacher?.name || teacher?.email || '')
  const hash = [...key].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const [from, to] = palettes[hash % palettes.length]
  return { background: `linear-gradient(135deg, ${from}, ${to})` }
}

const statCards = computed(() => [
  {
    label: t('teachers.total'),
    value: teachers.value.length,
    icon: UsersIcon,
    tone: 'bg-indigo-50 text-indigo-600',
  },
  {
    label: t('teachers.male'),
    value: teachers.value.filter((teacher) => teacher.gender === 'Male').length,
    icon: UserGroupIcon,
    tone: 'bg-blue-50 text-blue-600',
  },
  {
    label: t('teachers.female'),
    value: teachers.value.filter((teacher) => teacher.gender === 'Female').length,
    icon: UserGroupIcon,
    tone: 'bg-pink-50 text-pink-600',
  },
  {
    label: t('teachers.subjects'),
    value: subjects.length,
    icon: BookOpenIcon,
    tone: 'bg-emerald-50 text-emerald-600',
  },
  {
    label: t('teachers.active'),
    value: activeCount.value,
    icon: CheckCircleIcon,
    tone: 'bg-amber-50 text-amber-600',
  },
])

const filteredTeachers = computed(() => {
  const result = teachers.value.filter((teacher) => {
    const query = search.value.trim().toLowerCase()
    const matchSearch = !query ||
      teacher.name.toLowerCase().includes(query) ||
      teacher.email.toLowerCase().includes(query) ||
      teacher.subject.toLowerCase().includes(query) ||
      positionLabel(teacher.position).toLowerCase().includes(query)
    const matchGender = !filterGender.value || teacher.gender === filterGender.value
    const matchSubject = !filterSubject.value || teacher.subject === filterSubject.value

    return matchSearch && matchGender && matchSubject
  })

  return result.sort((a, b) => {
    if (sortBy.value === 'gender') return a.gender.localeCompare(b.gender)
    if (sortBy.value === 'position') return positionLabel(a.position).localeCompare(positionLabel(b.position))
    if (sortBy.value === 'subject') return a.subject.localeCompare(b.subject)
    return a.name.localeCompare(b.name)
  })
})

watch([search, filterGender, filterSubject, sortBy], () => {
  currentPage.value = 1
})

const totalPages = computed(() => Math.ceil(filteredTeachers.value.length / itemsPerPage.value))
const startIndex = computed(() => (currentPage.value - 1) * itemsPerPage.value)
const endIndex = computed(() => Math.min(startIndex.value + itemsPerPage.value, filteredTeachers.value.length))
const paginatedTeachers = computed(() => filteredTeachers.value.slice(startIndex.value, endIndex.value))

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

const resetFilters = () => {
  search.value = ''
  filterGender.value = ''
  filterSubject.value = ''
  currentPage.value = 1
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

const fetchTeachers = async () => {
  try {
    const response = await getTeachers()
    teachers.value = response.data.map((teacher) => ({
      id: teacher.id,
      name: `${teacher.first_name} ${teacher.last_name}`,
      email: teacher.email,
      gender: teacher.gender,
      phone: teacher.phone,
      position: teacher.position || 'teacher',
      subject_ids: Array.isArray(teacher.subject_ids) ? teacher.subject_ids : [],
      subjects: Array.isArray(teacher.subjects) ? teacher.subjects : [],
      subject: (teacher.subjects?.length
        ? teacher.subjects.map((subject) => subject.name).join(', ')
        : teacher.main_subject) || t('teachers.notAssigned'),
      photo_url: teacher.photo_url || null,
      initials: `${teacher.first_name?.[0] || ''}${teacher.last_name?.[0] || ''}`,
      status: 'Active',
    }))
  } catch (error) {
    console.error('Failed to fetch teachers:', error)
  }
}

// Export the currently filtered teachers as one Excel sheet per subject.
const exportTeachersBySubject = async () => {
  if (filteredTeachers.value.length === 0) {
    notifyError(t('teachers.exportEmpty'), t('common.errorTitle'))
    return
  }

  try {
    const XLSX = await import('xlsx')
    const workbook = XLSX.utils.book_new()

    const groups = new Map()
    filteredTeachers.value.forEach((teacher) => {
      const subject = teacher.subject || t('teachers.notAssigned')
      if (!groups.has(subject)) groups.set(subject, [])
      groups.get(subject).push(teacher)
    })

    const subjectsInExport = [...groups.keys()].sort((a, b) => a.localeCompare(b))

    subjectsInExport.forEach((subject) => {
      const rows = groups.get(subject)
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((teacher) => ({
          [t('teachers.teacherName')]: teacher.name,
          [t('teachers.email')]: teacher.email,
          [t('teachers.gender')]: teacher.gender === 'Male' ? t('teachers.male') : t('teachers.female'),
          [t('teachers.subject')]: teacher.subject,
          [t('teachers.phone')]: teacher.phone,
          [t('teachers.status')]: teacher.status,
        }))

      const sheet = XLSX.utils.json_to_sheet(rows)
      sheet['!cols'] = [{ wch: 24 }, { wch: 28 }, { wch: 10 }, { wch: 18 }, { wch: 16 }, { wch: 12 }]

      // Excel forbids these characters and sheet names are limited to 31 chars.
      const sheetName = String(subject).replace(/[:\\/?*[\]]/g, '-').slice(0, 31) || t('teachers.notAssigned')
      XLSX.utils.book_append_sheet(workbook, sheet, sheetName)
    })

    XLSX.writeFile(workbook, `teachers_by_subject_${new Date().toISOString().split('T')[0]}.xlsx`)
    notifySuccess(
      t('teachers.exportSuccess', { count: filteredTeachers.value.length, sheets: subjectsInExport.length }),
      t('common.successTitle'),
    )
  } catch (error) {
    console.error('Failed to export teachers:', error)
    notifyError(getApiErrorMessage(error, t('teachers.exportFailed')), t('common.errorTitle'))
  }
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
  form.value = emptyForm()
  photoFileName.value = ''
  photoError.value = ''
  showModal.value = true
}

const saveTeacher = async () => {
  if (isPreparingPhoto.value) return

  if (photoError.value) {
    notifyError(photoError.value, t('common.errorTitle'))
    return
  }

  try {
    if (!form.value.name.trim()) {
      alert(t('teachers.nameRequired'))
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(form.value.email)) {
      alert(t('teachers.emailInvalid'))
      return
    }

    const names = form.value.name.trim().split(' ')
    const isTeaching = form.value.position === 'teacher'
    const selectedIds = isTeaching
      ? [...new Set(form.value.subject_ids.map(Number))]
      : []
    const selectedNames = selectedIds.map(
      (id) => subjects.value.find((subject) => subject.id === id)?.name,
    ).filter(Boolean)

    const payload = {
      first_name: names[0] || '',
      last_name: names.slice(1).join(' ') || 'Unknown',
      gender: form.value.gender,
      email: form.value.email.trim(),
      phone: form.value.phone.trim(),
      position: form.value.position,
      subject_ids: selectedIds,
      photo_url: form.value.photo_url || null,
    }

    // Keep the primary subject for the existing filters and exports.
    if (selectedNames.length) {
      payload.main_subject = selectedNames[0]
    }

    const isEditing = Boolean(editingId.value)
    const savedId = editingId.value
    const displayName = form.value.name.trim()

    const performSave = async () => {
      saving.value = true
      try {
        if (isEditing) {
          await updateTeacher(savedId, payload)
        } else {
          await createTeacher(payload)
        }

        await fetchTeachers()
        closeModal()
        notifySuccess(
          isEditing
            ? t('common.updatedMessage', { name: displayName })
            : t('common.createdMessage', { name: displayName }),
          t('common.successTitle'),
        )
      } catch (error) {
        console.error('Failed to save teacher:', error.response?.data || error)
        notifyError(
          getApiErrorMessage(error, t('teachers.saveFailed')),
          t('common.errorTitle'),
        )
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
    alert(getApiErrorMessage(error, t('teachers.saveFailed')))
    console.error(error)
  }
}

const editTeacher = (teacher) => {
  editingId.value = teacher.id
  form.value = {
    name: teacher.name,
    email: teacher.email,
    gender: teacher.gender,
    phone: teacher.phone,
    position: teacher.position || 'teacher',
    subject_ids: [...(teacher.subject_ids || [])],
    photo_url: teacher.photo_url || null,
  }
  photoFileName.value = ''
  photoError.value = ''
  showModal.value = true
}

const openDeleteModal = (teacher) => {
  deletingTeacher.value = teacher
  showDeleteModal.value = true
}

const deleteTeacher = async () => {
  const teacher = deletingTeacher.value
  if (!teacher) return

  try {
    await removeTeacher(teacher.id)
    await fetchTeachers()
    closeDeleteModal()
    notifySuccess(
      t('common.deletedMessage', { name: teacher.name }),
      t('common.successTitle'),
    )
  } catch (error) {
    console.error(error)
    notifyError(getApiErrorMessage(error, t('teachers.deleteFailed')), t('common.errorTitle'))
  }
}

const closeModal = () => {
  showModal.value = false
  editingId.value = null
  photoFileName.value = ''
  photoError.value = ''
}

const closeDeleteModal = () => {
  showDeleteModal.value = false
  deletingTeacher.value = null
}

onMounted(async () => {
  await Promise.all([fetchTeachers(), loadSubjects()])
})
</script>

<style scoped>
.photo-dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  border: 2px dashed #bae6fd;
  border-radius: 1rem;
  background: linear-gradient(160deg, #f8fbff, #eef2ff);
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

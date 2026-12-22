<template>
  <div class="space-y-4 md:space-y-5">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 md:gap-4">
      <div>
        <h2 class="text-xl md:text-2xl font-extrabold text-gray-900 flex items-center gap-2">
          <UsersIcon class="w-5 h-5 md:w-6 md:h-6 text-indigo-500" />
          Users
        </h2>
        <p class="text-xs md:text-sm text-gray-500 mt-0.5 md:mt-1">
          Create accounts and assign roles • Total: {{ users.length }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div
          v-if="canExportLogins"
          class="relative"
          @keydown.esc="showCredentialMenu = false"
        >
          <button
            ref="credentialButtonRef"
            type="button"
            class="btn gap-2 border border-emerald-200 bg-emerald-50 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 md:text-base"
            :disabled="exportingCredentials"
            @click="toggleCredentialMenu"
          >
            <ArrowDownTrayIcon class="h-4 w-4" />
            <span>
              {{
                exportingCredentials
                  ? 'Exporting…'
                  : activeTab === 'student'
                    ? t('students.credentialsExport')
                    : 'Export teacher logins'
              }}
            </span>
          </button>

          <div
            v-if="showCredentialMenu"
            ref="credentialMenuRef"
            :style="credentialMenuStyle"
            class="fixed z-50 w-56 rounded-xl border border-gray-100 bg-white p-1.5 shadow-xl"
          >
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-emerald-50 hover:text-emerald-700"
              @click="exportLogins('xlsx')"
            >
              <TableCellsIcon class="h-4 w-4 text-emerald-600" />
              {{ t('students.credentialsFormatExcel') }}
            </button>
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-emerald-50 hover:text-emerald-700"
              @click="exportLogins('pdf')"
            >
              <DocumentArrowDownIcon class="h-4 w-4 text-emerald-600" />
              {{ t('students.credentialsFormatPdf') }}
            </button>
          </div>
        </div>

        <button class="btn-primary btn gap-2 text-sm md:text-base" @click="openAddModal">
          <PlusIcon class="w-4 h-4" />
          <span>Add user</span>
        </button>
      </div>
    </div>

    <div
      v-if="error"
      class="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700"
    >
      <i class="fas fa-triangle-exclamation mt-0.5"></i>
      <span class="flex-1">{{ error }}</span>
      <button type="button" class="text-rose-500 hover:text-rose-700" @click="error = ''">
        <XMarkIcon class="w-4 h-4" />
      </button>
    </div>

    <div
      v-if="loading"
      class="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-700"
    >
      Loading users...
    </div>

    <!-- Role tabs -->
    <div class="flex flex-wrap gap-2 border-b border-gray-200">
      <button
        v-for="tab in userTabs"
        :key="tab.id"
        type="button"
        class="rounded-t-lg px-3 py-2 text-sm font-semibold transition"
        :class="activeTab === tab.id
          ? 'border-b-2 border-indigo-500 text-indigo-600'
          : 'text-gray-500 hover:text-gray-700'"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
        <span class="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-500">
          {{ tab.count }}
        </span>
      </button>
    </div>

    <!-- Users -->
    <div class="card card-shadow overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="bg-gradient-to-r from-gray-50 to-indigo-50/30 border-b border-gray-200">
              <th class="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Name</th>
              <th class="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Username</th>
              <th class="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Role</th>
              <th class="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Status</th>
              <th class="px-4 py-3 text-center text-xs font-bold text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="user in paginatedUsers" :key="user.id" class="hover:bg-gray-50/80 transition">
              <td class="px-4 py-3">
                <p class="font-semibold text-gray-800 text-sm">
                  {{ user.full_name || user.username }}
                </p>
                <p class="text-xs text-gray-400 break-all">{{ user.email }}</p>
              </td>
              <td class="px-4 py-3 text-sm text-gray-600">{{ user.username }}</td>
              <td class="px-4 py-3">
                <span class="badge" :class="roleBadgeClass(user.role_id)">
                  {{ roleLabel(user.role_id) }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span
                  class="badge"
                  :class="user.status === 'Active' ? 'badge-green' : 'badge-gray'"
                >
                  {{ user.status }}
                </span>
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center justify-center gap-1.5">
                  <button
                    v-if="canExportUser(user)"
                    class="p-2 rounded-lg text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition"
                    title="Export data"
                    @click="exportUserData(user)"
                  >
                    <ArrowDownTrayIcon class="w-4 h-4" />
                  </button>
                  <button
                    class="p-2 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                    title="Edit user"
                    @click="editUser(user)"
                  >
                    <PencilSquareIcon class="w-4 h-4" />
                  </button>
                  <button
                    class="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition disabled:opacity-40"
                    title="Delete user"
                    :disabled="user.id === currentUserId"
                    @click="deleteUser(user)"
                  >
                    <TrashIcon class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>

            <tr v-if="!loading && visibleUsers.length === 0">
              <td colspan="5" class="px-4 py-10 text-center text-sm text-gray-500">
                {{ emptyMessage }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Pagination -->
    <div
      v-if="visibleUsers.length > 0"
      class="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <p class="text-[11px] text-gray-500">
        Showing {{ startIndex + 1 }}–{{ endIndex }} of {{ visibleUsers.length }}
      </p>

      <div class="flex items-center justify-between gap-2 sm:justify-end">
        <button
          type="button"
          class="rounded-lg p-1.5 transition disabled:cursor-not-allowed disabled:opacity-40"
          :class="currentPage === 1 ? 'bg-gray-100 text-gray-400' : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'"
          :disabled="currentPage === 1"
          aria-label="Previous page"
          @click="prevPage"
        >
          <ChevronLeftIcon class="h-4 w-4" />
        </button>

        <div class="hidden items-center gap-1 sm:flex">
          <template v-for="(page, index) in displayedPages" :key="`${page}-${index}`">
            <span v-if="page === '...'" class="px-1 text-xs text-gray-400">…</span>
            <button
              v-else
              type="button"
              class="h-8 min-w-8 rounded-lg px-2 text-xs font-bold transition"
              :class="currentPage === page ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'"
              @click="goToPage(page)"
            >
              {{ page }}
            </button>
          </template>
        </div>

        <div class="flex items-center gap-1 text-xs sm:hidden">
          <span class="text-gray-500">Page</span>
          <select v-model.number="currentPage" class="rounded-lg border border-gray-200 px-2 py-1">
            <option v-for="page in totalPages" :key="page" :value="page">{{ page }}</option>
          </select>
          <span class="text-gray-400">of {{ totalPages }}</span>
        </div>

        <button
          type="button"
          class="rounded-lg p-1.5 transition disabled:cursor-not-allowed disabled:opacity-40"
          :class="currentPage === totalPages ? 'bg-gray-100 text-gray-400' : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'"
          :disabled="currentPage === totalPages"
          aria-label="Next page"
          @click="nextPage"
        >
          <ChevronRightIcon class="h-4 w-4" />
        </button>

        <label class="ml-1 flex items-center gap-1.5 text-[11px] text-gray-500">
          Show
          <select v-model.number="itemsPerPage" class="rounded-lg border border-gray-200 px-1.5 py-1">
            <option :value="5">5</option>
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </label>
      </div>
    </div>

    <!-- Create / edit modal -->
    <div
      v-if="modalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="closeModal"
    >
      <div class="w-full max-w-lg rounded-2xl bg-white p-4 md:p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
          <h3 class="text-base md:text-lg font-bold text-gray-900">
            {{ editingId ? 'Edit user' : 'New user' }}
          </h3>
          <button
            class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            @click="closeModal"
          >
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <form class="space-y-3 md:space-y-4" @submit.prevent="saveUser">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
            <div class="sm:col-span-2">
              <label class="form-label">Full name</label>
              <input v-model="form.full_name" class="form-input text-sm md:text-base" placeholder="Full name" />
            </div>

            <div>
              <label class="form-label">Username</label>
              <input v-model="form.username" class="form-input text-sm md:text-base" placeholder="username" required />
            </div>

            <div>
              <label class="form-label">Role</label>
              <select v-model.number="form.role_id" class="form-input text-sm md:text-base" required>
                <option v-for="option in roleOptions" :key="option.id" :value="option.id">
                  {{ option.label }}
                </option>
              </select>
            </div>

            <div v-if="form.role_id === ROLE_IDS.TEACHER" class="sm:col-span-2">
              <label class="form-label">Teacher</label>
              <select
                v-model.number="form.teacher_id"
                class="form-input text-sm md:text-base"
                required
                @change="onTeacherSelected"
              >
                <option :value="null">Select a teacher</option>
                <option v-for="teacher in teacherOptions" :key="teacher.id" :value="teacher.id">
                  {{ teacher.name }} · {{ teacherPositionLabel(teacher.position) }} · {{ teacher.email }}
                </option>
              </select>
              <p class="mt-1 text-[11px] text-gray-400">
                Selecting a teacher fills the name and email. Add a password below.
              </p>
            </div>

            <div v-if="form.role_id === ROLE_IDS.STUDENT" class="sm:col-span-2">
              <label class="form-label">{{ t('nav.students') }}</label>
              <select
                v-model.number="form.student_id"
                class="form-input text-sm md:text-base"
                required
                @change="onStudentSelected"
              >
                <option :value="null">Select a student</option>
                <option v-for="student in studentOptions" :key="student.id" :value="student.id">
                  {{ student.name }}{{ student.sid ? ' · ' + student.sid : '' }}{{ student.email ? ' · ' + student.email : '' }}
                </option>
              </select>
              <p class="mt-1 text-[11px] text-gray-400">
                Selecting a student fills the name and email. Add a password below.
              </p>
            </div>

            <div class="sm:col-span-2">
              <label class="form-label">Email</label>
              <input v-model="form.email" type="email" class="form-input text-sm md:text-base" placeholder="name@school.com" required />
            </div>

            <div class="sm:col-span-2">
              <label class="form-label">
                {{ editingId ? 'New password (leave blank to keep current)' : 'Password' }}
              </label>
              <div class="relative">
                <input
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  class="form-input text-sm md:text-base pr-10"
                  :required="!editingId"
                  minlength="8"
                  autocomplete="new-password"
                />
                <button
                  type="button"
                  class="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
                  :aria-label="showPassword ? 'Hide password' : 'Show password'"
                  @click="showPassword = !showPassword"
                >
                  <svg v-if="!showPassword" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
                    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  <svg v-else class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
                    <path d="M3 3l18 18" />
                    <path d="M10.6 6.1A9.9 9.9 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.2 3.8M6.6 6.7A16.8 16.8 0 0 0 2.5 12S6 18 12 18a9.6 9.6 0 0 0 3.4-.6" />
                    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                  </svg>
                </button>
              </div>
            </div>

            <div class="sm:col-span-2">
              <label class="form-label">Status</label>
              <select v-model="form.status" class="form-input text-sm md:text-base">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div class="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              class="rounded-xl bg-white px-3 py-2 text-xs md:text-sm font-semibold text-gray-600 ring-1 ring-inset ring-gray-200 hover:bg-gray-50"
              @click="closeModal"
            >
              Cancel
            </button>
            <button
              type="submit"
              class="btn-primary btn gap-2 text-sm md:text-base"
              :disabled="saving"
            >
              <CheckIcon class="w-4 h-4" />
              {{ saving ? 'Saving...' : editingId ? 'Update user' : 'Create user' }}
            </button>
          </div>
        </form>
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
  ArrowDownTrayIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DocumentArrowDownIcon,
  PencilSquareIcon,
  PlusIcon,
  TableCellsIcon,
  TrashIcon,
  UsersIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import { t } from '../i18n'
import {
  createUser,
  exportStudentCredentials,
  exportTeacherCredentials,
  getUsers,
  removeUser,
  updateUser,
} from '../services/userService'
import { getApiErrorMessage } from '../services/api'
import { getStudent, getStudents } from '../services/studentService'
import { getTeacher, getTeachers } from '../services/teacherService'
import { getUser } from '../utils/auth'
import { ROLE_IDS } from '../utils/permissions'

const {
  actionDialog,
  askAction,
  notifySuccess,
  notifyError,
  confirmAction,
  closeActionDialog,
} = useActionDialog()

const users = ref([])
const students = ref([])
const teachers = ref([])
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const modalOpen = ref(false)
const editingId = ref(null)

const currentUserId = computed(() => getUser()?.id)
const isAdmin = computed(() => getUser()?.role_id === ROLE_IDS.ADMIN)

const roleOptions = computed(() => [
  { id: ROLE_IDS.ADMIN, label: t('roles.admin') },
  { id: ROLE_IDS.HEAD_TEACHER, label: t('roles.headTeacher') },
  { id: ROLE_IDS.TEACHER, label: t('roles.teacher') },
  { id: ROLE_IDS.STAFF, label: t('roles.staff') },
  { id: ROLE_IDS.STUDENT, label: t('roles.student') },
])

const studentOptions = computed(() =>
  students.value.map((student) => ({
    id: Number(student.id),
    name:
      student.name ||
      `${student.first_name || ''} ${student.last_name || ''}`.trim() ||
      student.email ||
      `Student ${student.id}`,
    sid: student.sid || student.student_code || '',
    email: student.email || '',
  })),
)

const teacherName = (teacher) =>
  `${teacher.first_name || ''} ${teacher.last_name || ''}`.trim() ||
  teacher.name ||
  teacher.email ||
  `Teacher ${teacher.id}`

const teacherPositionLabel = (position) => {
  const labels = {
    teacher: 'teachers.positionTeacher',
    head_school: 'teachers.positionHeadSchool',
    assistant_school: 'teachers.positionAssistantSchool',
    after_head_school: 'teachers.positionAfterHeadSchool',
  }
  return t(labels[position] || labels.teacher)
}

const teacherOptions = computed(() =>
  teachers.value.map((teacher) => ({
    id: Number(teacher.id),
    name: teacherName(teacher),
    email: teacher.email || '',
    position: teacher.position || 'teacher',
  })),
)

const emptyForm = () => ({
  full_name: '',
  username: '',
  email: '',
  password: '',
  role_id: ROLE_IDS.TEACHER,
  student_id: null,
  teacher_id: null,
  status: 'Active',
})

const form = ref(emptyForm())
const showPassword = ref(false)
const exportingCredentials = ref(false)
const showCredentialMenu = ref(false)
const credentialButtonRef = ref(null)
const credentialMenuRef = ref(null)
const credentialMenuStyle = ref({})

watch(
  () => form.value.role_id,
  (role) => {
    if (role !== ROLE_IDS.TEACHER) form.value.teacher_id = null
    if (role !== ROLE_IDS.STUDENT) form.value.student_id = null
  },
)

const onTeacherSelected = () => {
  const teacher = teacherOptions.value.find(
    (option) => option.id === Number(form.value.teacher_id),
  )
  if (!teacher) return

  form.value.full_name = teacher.name
  form.value.email = teacher.email

  if (!form.value.username.trim()) {
    const base =
      teacher.email.split('@')[0] ||
      teacher.name.toLowerCase().replace(/\s+/g, '.')
    form.value.username = base.replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase()
  }
}

const onStudentSelected = () => {
  const student = studentOptions.value.find(
    (option) => option.id === Number(form.value.student_id),
  )
  if (!student) return

  form.value.full_name = student.name
  form.value.email = student.email

  if (!form.value.username.trim()) {
    const base =
      (student.email && student.email.split('@')[0]) ||
      student.name.toLowerCase().replace(/\s+/g, '.') ||
      student.sid ||
      ''
    form.value.username = base.replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase()
  }
}

const roleLabel = (id) =>
  roleOptions.value.find((option) => option.id === id)?.label || t('roles.staff')

const roleBadgeClass = (id) => {
  if (id === ROLE_IDS.ADMIN) return 'badge-indigo'
  if (id === ROLE_IDS.HEAD_TEACHER) return 'badge-green'
  if (id === ROLE_IDS.TEACHER) return 'badge-blue'
  if (id === ROLE_IDS.STUDENT) return 'badge-purple'
  return 'badge-gray'
}

const activeTab = ref('all')

const isTeacherRole = (id) =>
  [ROLE_IDS.TEACHER, ROLE_IDS.HEAD_TEACHER].includes(id)

const tabForRole = (id) => {
  if (isTeacherRole(id)) return 'teacher'
  if (id === ROLE_IDS.STUDENT) return 'student'
  return 'other'
}

const userTabs = computed(() => [
  { id: 'all', label: 'All', count: users.value.length },
  {
    id: 'teacher',
    label: t('roles.teacher'),
    count: users.value.filter((user) => isTeacherRole(user.role_id)).length,
  },
  {
    id: 'student',
    label: t('roles.student'),
    count: users.value.filter((user) => user.role_id === ROLE_IDS.STUDENT).length,
  },
  {
    id: 'other',
    label: 'Other',
    count: users.value.filter(
      (user) => !isTeacherRole(user.role_id) && user.role_id !== ROLE_IDS.STUDENT,
    ).length,
  },
])

const visibleUsers = computed(() => {
  if (activeTab.value === 'teacher') {
    return users.value.filter((user) => isTeacherRole(user.role_id))
  }
  if (activeTab.value === 'student') {
    return users.value.filter((user) => user.role_id === ROLE_IDS.STUDENT)
  }
  if (activeTab.value === 'other') {
    return users.value.filter(
      (user) => !isTeacherRole(user.role_id) && user.role_id !== ROLE_IDS.STUDENT,
    )
  }
  return users.value
})

const emptyMessage = computed(() => {
  if (activeTab.value === 'teacher') return 'No teacher accounts yet.'
  if (activeTab.value === 'student') return 'No student accounts yet.'
  if (activeTab.value === 'other') return 'No other accounts yet.'
  return 'No users yet. Create one to get started.'
})

const itemsPerPage = ref(10)
const currentPage = ref(1)

const totalPages = computed(() =>
  Math.max(1, Math.ceil(visibleUsers.value.length / itemsPerPage.value)),
)
const startIndex = computed(() => (currentPage.value - 1) * itemsPerPage.value)
const endIndex = computed(() =>
  Math.min(startIndex.value + itemsPerPage.value, visibleUsers.value.length),
)
const paginatedUsers = computed(() =>
  visibleUsers.value.slice(startIndex.value, endIndex.value),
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

watch([activeTab, itemsPerPage], () => {
  currentPage.value = 1
})

watch(activeTab, () => {
  showCredentialMenu.value = false
})

watch(totalPages, (total) => {
  if (currentPage.value > total) currentPage.value = total
})

const prevPage = () => {
  if (currentPage.value > 1) currentPage.value--
}

const nextPage = () => {
  if (currentPage.value < totalPages.value) currentPage.value++
}

const goToPage = (page) => {
  if (page !== '...') currentPage.value = page
}

const fetchUsers = async () => {
  try {
    loading.value = true
    const { data } = await getUsers()
    users.value = Array.isArray(data) ? data : []
    error.value = ''
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Failed to load users')
  } finally {
    loading.value = false
  }
}

const fetchStudents = async () => {
  try {
    const { data } = await getStudents()
    students.value = Array.isArray(data) ? data : []
  } catch (err) {
    console.error('Could not load students for account linking:', err)
  }
}

const fetchTeachers = async () => {
  try {
    const { data } = await getTeachers()
    teachers.value = Array.isArray(data) ? data : []
  } catch (err) {
    console.error('Could not load teachers for account linking:', err)
  }
}

const canExportUser = (user) =>
  [ROLE_IDS.STUDENT, ROLE_IDS.TEACHER, ROLE_IDS.HEAD_TEACHER].includes(user.role_id)

const canExportLogins = computed(
  () => isAdmin.value && ['teacher', 'student'].includes(activeTab.value),
)

const positionCredentialsMenu = () => {
  const button = credentialButtonRef.value
  if (!button) return
  const rect = button.getBoundingClientRect()
  const menuWidth = 224
  const left = Math.min(
    Math.max(8, rect.right - menuWidth),
    window.innerWidth - menuWidth - 8,
  )
  credentialMenuStyle.value = {
    top: `${rect.bottom + 8}px`,
    left: `${left}px`,
  }
}

const toggleCredentialMenu = () => {
  showCredentialMenu.value = !showCredentialMenu.value
  if (showCredentialMenu.value) positionCredentialsMenu()
}

const closeCredentialMenu = (event) => {
  if (!showCredentialMenu.value) return
  const target = event?.target
  if (credentialMenuRef.value?.contains(target)) return
  if (credentialButtonRef.value?.contains(target)) return
  showCredentialMenu.value = false
}

const safeSheetName = (name) =>
  String(name || 'Sheet')
    .replace(/[\\/?*[\]:]/g, ' ')
    .slice(0, 31)
    .trim() || 'Sheet'

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const teacherPositionText = (position) => {
  const labels = {
    teacher: 'teachers.positionTeacher',
    head_school: 'teachers.positionHeadSchool',
    assistant_school: 'teachers.positionAssistantSchool',
    after_head_school: 'teachers.positionAfterHeadSchool',
  }
  return t(labels[position] || labels.teacher)
}

const buildCredentialsPrintHtml = (data, kind) => {
  const accounts = Array.isArray(data.accounts) ? data.accounts : []
  const missing = Array.isArray(data.missing_accounts) ? data.missing_accounts : []
  const generatedAt = data.generated_at || new Date().toISOString()
  const title = kind === 'teacher' ? 'Teacher login credentials' : t('students.credentialsPdfTitle')
  const nameLabel = kind === 'teacher' ? 'Teacher' : t('students.name')
  const idLabel = kind === 'teacher' ? 'Position' : t('students.studentId')
  const missingLabel = kind === 'teacher' ? 'No account' : t('students.credentialsNoAccount')

  const accountRows = accounts
    .map(
      (account, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(account.full_name || '')}</td>
          <td>${escapeHtml(kind === 'teacher' ? teacherPositionText(account.position) : (account.student_code || ''))}</td>
          <td>${escapeHtml(account.email || '')}</td>
          <td>${escapeHtml(account.username || '')}</td>
          <td class="password">${escapeHtml(account.password || '')}</td>
          <td>${escapeHtml(account.account_status || '')}</td>
        </tr>`,
    )
    .join('')

  const missingRows = missing
    .map((row, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(row.full_name || '')}</td>
        <td>${escapeHtml(kind === 'teacher' ? teacherPositionText(row.position) : (row.student_code || ''))}</td>
        <td>${escapeHtml(row.email || '')}</td>
        <td>${escapeHtml(missingLabel)}</td>
      </tr>`)
    .join('')

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 24px; color: #111827; }
    h1 { margin: 0 0 4px; font-size: 22px; }
    .meta { color: #6b7280; font-size: 12px; margin-bottom: 14px; }
    .warning { background: #fef3c7; color: #92400e; padding: 10px 12px; border-radius: 8px; font-size: 12px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
    th, td { border: 1px solid #d1d5db; padding: 7px 8px; text-align: left; vertical-align: top; }
    th { background: #f3f4f6; }
    .password { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 700; }
    .actions { margin-bottom: 16px; display: flex; gap: 8px; }
    button { border: 0; border-radius: 8px; padding: 8px 12px; font-size: 12px; font-weight: 700; cursor: pointer; }
    .print { background: #059669; color: #fff; }
    .close { background: #e5e7eb; color: #374151; }
    @media print { .actions { display: none; } body { margin: 10mm; } }
  </style>
</head>
<body>
  <div class="actions">
    <button class="print" type="button" onclick="window.print()">${escapeHtml(t('students.credentialsPdfPrint'))}</button>
    <button class="close" type="button" onclick="window.close()">${escapeHtml(t('students.credentialsPdfClose'))}</button>
  </div>
  <h1>${escapeHtml(title)}</h1>
  <div class="meta">${escapeHtml(new Date(generatedAt).toLocaleString())} · ${accounts.length} account(s)</div>
  <div class="warning">${escapeHtml(t('students.credentialsPdfWarning'))}</div>
  ${accounts.length ? `
    <table>
      <thead><tr><th>#</th><th>${escapeHtml(nameLabel)}</th><th>${escapeHtml(idLabel)}</th><th>${escapeHtml(t('students.email'))}</th><th>${escapeHtml(t('students.credentialsUsername'))}</th><th>${escapeHtml(t('students.credentialsPassword'))}</th><th>${escapeHtml(t('students.status'))}</th></tr></thead>
      <tbody>${accountRows}</tbody>
    </table>` : ''}
  ${missing.length ? `
    <h3 style="margin-top:18px;font-size:14px;">${escapeHtml(kind === 'teacher' ? 'Teachers without an account' : t('students.credentialsMissingSheet'))}</h3>
    <table>
      <thead><tr><th>#</th><th>${escapeHtml(nameLabel)}</th><th>${escapeHtml(idLabel)}</th><th>${escapeHtml(t('students.email'))}</th><th>${escapeHtml(missingLabel)}</th></tr></thead>
      <tbody>${missingRows}</tbody>
    </table>` : ''}
</body>
</html>`
}

const exportLogins = async (format) => {
  showCredentialMenu.value = false
  const kind = activeTab.value === 'teacher' ? 'teacher' : 'student'
  const isPdf = format === 'pdf'
  let printWindow = null

  if (isPdf) {
    printWindow = window.open('', '_blank')
    if (!printWindow) {
      notifyError(t('students.credentialsPdfBlocked'), t('common.errorTitle'))
      return
    }
    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(kind === 'teacher' ? 'Teacher login credentials' : t('students.credentialsPdfTitle'))}</title></head><body style="font-family:sans-serif;padding:24px;color:#374151;">${escapeHtml(t('students.credentialsPreparing'))}</body></html>`)
    printWindow.document.close()
  }

  try {
    exportingCredentials.value = true
    const XLSX = isPdf ? null : await import('xlsx')
    const { data } = kind === 'teacher'
      ? await exportTeacherCredentials()
      : await exportStudentCredentials()
    const accounts = Array.isArray(data.accounts) ? data.accounts : []
    const missing = Array.isArray(data.missing_accounts) ? data.missing_accounts : []

    if (accounts.length === 0 && missing.length === 0) {
      if (printWindow && !printWindow.closed) printWindow.close()
      notifyError(t('students.credentialsEmpty'), t('common.errorTitle'))
      return
    }

    const stamp = new Date().toISOString().split('T')[0]
    const filenameBase = kind === 'teacher' ? 'teacher_logins' : 'student_logins'

    if (isPdf) {
      const html = buildCredentialsPrintHtml(data, kind)
      if (!printWindow || printWindow.closed) {
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `${filenameBase}_${stamp}.html`
        link.click()
        URL.revokeObjectURL(url)
        notifySuccess(t('students.credentialsPdfFallback', { count: accounts.length }), t('common.successTitle'))
        return
      }
      printWindow.document.open()
      printWindow.document.write(html)
      printWindow.document.close()
      printWindow.focus()
      setTimeout(() => { try { if (!printWindow.closed) printWindow.print() } catch {} }, 500)
      notifySuccess(
        accounts.length > 0
          ? (kind === 'teacher'
              ? `Exported ${accounts.length} teacher login(s). Passwords were reset.`
              : t('students.credentialsPdfSuccess', { count: accounts.length }))
          : t('students.credentialsMissingOnly', { missing: missing.length }),
        t('common.successTitle'),
      )
      return
    }

    const workbook = XLSX.utils.book_new()
    if (accounts.length > 0) {
      const rows = accounts.map((account, index) => (
        kind === 'teacher'
          ? {
              '#': index + 1,
              Name: account.full_name,
              Position: teacherPositionText(account.position),
              Email: account.email,
              Username: account.username,
              Password: account.password,
              Status: account.account_status,
            }
          : {
              [t('students.credentialsNo')]: index + 1,
              [t('students.name')]: account.full_name,
              [t('students.studentId')]: account.student_code,
              [t('students.email')]: account.email,
              [t('students.credentialsUsername')]: account.username,
              [t('students.credentialsPassword')]: account.password,
              [t('students.status')]: account.account_status,
            }
      ))
      const sheet = XLSX.utils.json_to_sheet(rows)
      XLSX.utils.book_append_sheet(workbook, sheet, safeSheetName(kind === 'teacher' ? 'Teacher logins' : t('students.credentialsSheet')))
    }

    if (missing.length > 0) {
      const rows = missing.map((row, index) => (
        kind === 'teacher'
          ? {
              '#': index + 1,
              Name: row.full_name,
              Position: teacherPositionText(row.position),
              Email: row.email,
              Note: 'No account',
            }
          : {
              [t('students.credentialsNo')]: index + 1,
              [t('students.name')]: row.full_name,
              [t('students.studentId')]: row.student_code,
              [t('students.email')]: row.email,
              [t('students.credentialsNoAccount')]: t('students.credentialsNoAccountValue'),
            }
      ))
      const sheet = XLSX.utils.json_to_sheet(rows)
      XLSX.utils.book_append_sheet(workbook, sheet, safeSheetName(kind === 'teacher' ? 'No account' : t('students.credentialsMissingSheet')))
    }

    XLSX.writeFile(workbook, `${filenameBase}_${stamp}.xlsx`)
    notifySuccess(
      accounts.length > 0
        ? (kind === 'teacher'
            ? `Exported ${accounts.length} teacher login(s). Passwords were reset.${missing.length ? ` ${missing.length} teacher(s) have no account.` : ''}`
            : t('students.credentialsSuccess', { count: accounts.length, missing: missing.length }))
        : t('students.credentialsMissingOnly', { missing: missing.length }),
      t('common.successTitle'),
    )
  } catch (err) {
    if (printWindow && !printWindow.closed) printWindow.close()
    console.error('Failed to export credentials:', err)
    notifyError(getApiErrorMessage(err, t('students.credentialsFailed')), t('common.errorTitle'))
  } finally {
    exportingCredentials.value = false
  }
}

const downloadJson = (filename, data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

const exportUserData = async (user) => {
  try {
    if (user.role_id === ROLE_IDS.STUDENT) {
      if (!user.student_id) {
        notifyError('This student account is not linked to a student record.', 'Export failed')
        return
      }
      const { data } = await getStudent(user.student_id)
      downloadJson(`student-${data.student_code || user.student_id}.json`, {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          full_name: user.full_name,
          role: roleLabel(user.role_id),
          status: user.status,
        },
        student: data,
      })
      notifySuccess('Student data exported.', 'Success')
      return
    }

    const { data: teacherList } = await getTeachers()
    const teachers = Array.isArray(teacherList) ? teacherList : teacherList?.data || []
    const email = String(user.email || '').toLowerCase()
    const teacher = user.teacher_id
      ? teachers.find((item) => Number(item.id) === Number(user.teacher_id))
      : teachers.find((item) => String(item.email || '').toLowerCase() === email)

    if (!teacher) {
      downloadJson(`user-${user.username || user.id}.json`, {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          full_name: user.full_name,
          role: roleLabel(user.role_id),
          status: user.status,
        },
        teacher: null,
        note: 'No matching teacher record found for this user email.',
      })
      notifySuccess('User data exported.', 'Success')
      return
    }

    const { data: teacherDetail } = await getTeacher(teacher.id)
    downloadJson(`teacher-${teacher.teacher_code || teacher.id}.json`, {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role: roleLabel(user.role_id),
        status: user.status,
      },
      teacher: teacherDetail,
    })
    notifySuccess('Teacher data exported.', 'Success')
  } catch (err) {
    notifyError(getApiErrorMessage(err, 'Failed to export data'), 'Export failed')
  }
}

const openAddModal = () => {
  editingId.value = null
  form.value = emptyForm()
  modalOpen.value = true
}

const editUser = (user) => {
  editingId.value = user.id
  form.value = {
    full_name: user.full_name || '',
    username: user.username || '',
    email: user.email || '',
    password: '',
    role_id: user.role_id,
    student_id: user.student_id ?? null,
    teacher_id: user.teacher_id ?? null,
    status: user.status || 'Active',
  }
  modalOpen.value = true
}

const closeModal = () => {
  modalOpen.value = false
  editingId.value = null
}

const saveUser = async () => {
  if (!form.value.username.trim() || !form.value.email.trim()) {
    error.value = 'Username and email are required.'
    return
  }

  if (!editingId.value && form.value.password.length < 8) {
    error.value = 'Password must be at least 8 characters long.'
    return
  }

  if (form.value.role_id === ROLE_IDS.STUDENT && !form.value.student_id) {
    error.value = 'Select the student record linked to this account.'
    return
  }

  if (!editingId.value && form.value.role_id === ROLE_IDS.TEACHER && !form.value.teacher_id) {
    error.value = 'Select the teacher record linked to this account.'
    return
  }

  const payload = {
    username: form.value.username.trim(),
    email: form.value.email.trim(),
    full_name: form.value.full_name.trim(),
    role_id: form.value.role_id,
    student_id: form.value.role_id === ROLE_IDS.STUDENT ? form.value.student_id : null,
    teacher_id: form.value.role_id === ROLE_IDS.TEACHER ? form.value.teacher_id : null,
    status: form.value.status,
  }

  if (form.value.password) {
    payload.password = form.value.password
  }

  const isEditing = Boolean(editingId.value)
  const savedId = editingId.value
  const displayName = form.value.username.trim()

  const performSave = async () => {
    try {
      saving.value = true
      error.value = ''

      if (isEditing) {
        await updateUser(savedId, payload)
      } else {
        await createUser({ ...payload, password: form.value.password })
      }

      activeTab.value = tabForRole(payload.role_id)
      closeModal()
      await fetchUsers()
      notifySuccess(
        isEditing
          ? t('common.updatedMessage', { name: displayName })
          : t('common.createdMessage', { name: displayName }),
        t('common.successTitle'),
      )
    } catch (err) {
      error.value = getApiErrorMessage(err, 'Failed to save user')
      notifyError(error.value, t('common.errorTitle'))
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
}

const deleteUser = (user) => {
  if (user.id === currentUserId.value) {
    error.value = 'You cannot delete your own account.'
    return
  }

  const displayName = user.full_name || user.username

  askAction({
    title: 'Delete user',
    message: `Delete ${displayName}? This action cannot be undone.`,
    variant: 'danger',
    confirmText: 'Delete',
    onConfirm: async () => {
      try {
        error.value = ''
        await removeUser(user.id)
        await fetchUsers()
        notifySuccess(
          t('common.deletedMessage', { name: displayName }),
          t('common.successTitle'),
        )
      } catch (err) {
        error.value = getApiErrorMessage(err, 'Failed to delete user')
        notifyError(error.value, t('common.errorTitle'))
      }
    },
  })
}

const handleWindowResize = () => {
  if (showCredentialMenu.value) positionCredentialsMenu()
}

onMounted(async () => {
  window.addEventListener('mousedown', closeCredentialMenu)
  window.addEventListener('resize', handleWindowResize)
  window.addEventListener('scroll', handleWindowResize, true)
  await Promise.all([fetchUsers(), fetchStudents(), fetchTeachers()])
})

onUnmounted(() => {
  window.removeEventListener('mousedown', closeCredentialMenu)
  window.removeEventListener('resize', handleWindowResize)
  window.removeEventListener('scroll', handleWindowResize, true)
})
</script>

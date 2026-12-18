<template>
  <div class="space-y-4 md:space-y-5">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-xl font-bold text-gray-800 md:text-2xl">Announcements</h1>
        <p class="mt-1 text-sm text-gray-500">
          School updates and notices for your account.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <button
          v-if="unreadCount > 0"
          type="button"
          class="inline-flex items-center rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          @click="handleMarkAllRead"
        >
          Mark all as read
        </button>
        <button
          v-if="canManage"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          @click="startNew"
        >
          <PlusIcon class="h-4 w-4" />
          New announcement
        </button>
      </div>
    </div>

    <div v-if="error" class="rounded-xl border border-rose-100 bg-rose-50 p-3 text-sm text-rose-700">
      {{ error }}
    </div>

    <!-- Manager form -->
    <form
      v-if="canManage && formOpen"
      class="card card-shadow rounded-2xl border border-indigo-100 bg-indigo-50/30 p-4 md:p-5"
      @submit.prevent="submitForm"
    >
      <div class="mb-4 flex items-center justify-between gap-3">
        <p class="text-sm font-bold text-gray-800">
          {{ editingId ? 'Edit announcement' : 'New announcement' }}
        </p>
        <button type="button" class="rounded-lg p-1.5 text-gray-400 hover:bg-white hover:text-gray-700" @click="cancelForm">
          <XMarkIcon class="h-4 w-4" />
        </button>
      </div>

      <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div class="md:col-span-2">
          <label class="form-label">Title</label>
          <input v-model="form.title" type="text" class="form-input" placeholder="Announcement title" maxlength="200" required />
        </div>
        <div class="md:col-span-2">
          <label class="form-label">Message</label>
          <textarea v-model="form.message" rows="4" class="form-input resize-none" placeholder="Write the details..."></textarea>
        </div>
        <div>
          <label class="form-label">Type</label>
          <select v-model="form.type" class="form-input">
            <option v-for="opt in typeOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
          </select>
        </div>
        <div>
          <label class="form-label">Audience</label>
          <select v-model="form.audience" class="form-input">
            <option value="all">Everyone</option>
            <option value="teachers">Teachers & admins</option>
            <option value="students">Students</option>
          </select>
        </div>
        <div class="flex flex-wrap items-center gap-4 md:col-span-2">
          <label class="inline-flex items-center gap-2 text-sm text-gray-700">
            <input v-model="form.is_published" type="checkbox" class="h-4 w-4 rounded border-gray-300 text-indigo-600" />
            Published
          </label>
          <label class="inline-flex items-center gap-2 text-sm text-gray-700">
            <input v-model="form.is_pinned" type="checkbox" class="h-4 w-4 rounded border-gray-300 text-indigo-600" />
            Pin to top
          </label>
        </div>
      </div>

      <div class="mt-4 flex items-center justify-end gap-2">
        <button type="button" class="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50" @click="cancelForm">Cancel</button>
        <button type="submit" class="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60" :disabled="saving">
          {{ saving ? 'Saving...' : (editingId ? 'Save changes' : 'Post announcement') }}
        </button>
      </div>
    </form>

    <!-- Feed -->
    <div class="card card-shadow rounded-2xl bg-white">
      <div class="flex items-center justify-between border-b border-gray-100 px-4 py-3 md:px-5">
        <div class="flex items-center gap-2">
          <MegaphoneIcon class="h-4 w-4 text-indigo-600" />
          <h2 class="text-sm font-bold text-gray-800">Notification center</h2>
          <span v-if="unreadCount > 0" class="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
            {{ unreadCount }} unread
          </span>
        </div>
        <button type="button" class="text-xs font-medium text-gray-500 hover:text-indigo-600" @click="loadFeed">
          Refresh
        </button>
      </div>

      <div v-if="loading" class="p-6 text-sm text-gray-400">Loading announcements...</div>
      <div v-else-if="!items.length" class="p-8 text-center">
        <MegaphoneIcon class="mx-auto h-8 w-8 text-gray-300" />
        <p class="mt-2 text-sm font-semibold text-gray-700">No announcements yet</p>
        <p class="mt-1 text-xs text-gray-400">New school notices will appear here.</p>
      </div>

      <div v-else class="divide-y divide-gray-100">
        <article
          v-for="item in items"
          :key="item.id"
          class="px-4 py-4 transition hover:bg-gray-50/70 md:px-5"
          :class="{ 'bg-indigo-50/30': !item.is_read }"
          @click="openItem(item)"
        >
          <div class="flex items-start gap-3">
            <span class="mt-1 inline-block h-2.5 w-2.5 flex-shrink-0 rounded-full" :class="item.is_read ? 'bg-transparent' : 'bg-indigo-500'"></span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide" :class="typeClass(item.type)">{{ typeLabel(item.type) }}</span>
                <span v-if="item.is_pinned" class="text-[10px] font-semibold text-amber-600">Pinned</span>
                <span class="text-[10px] text-gray-400">{{ audienceLabel(item.audience) }}</span>
                <span class="ml-auto text-[11px] text-gray-400">{{ formatDate(item) }}</span>
              </div>
              <h3 class="mt-1 text-sm font-semibold text-gray-800">{{ item.title }}</h3>
              <p v-if="item.message" class="mt-1 whitespace-pre-line break-words text-sm text-gray-600">{{ item.message }}</p>
              <a
                v-if="item.link_url"
                :href="item.link_url"
                target="_blank"
                rel="noopener noreferrer"
                class="mt-2 inline-flex items-center text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                @click.stop
              >{{ item.link_label || 'Open link' }}</a>

              <div class="mt-3 flex items-center gap-2">
                <button
                  v-if="!item.is_read"
                  type="button"
                  class="rounded-lg border border-indigo-200 px-2.5 py-1 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50"
                  @click.stop="openItem(item)"
                >Mark as read</button>
                <template v-if="canManage">
                <button type="button" class="rounded-lg border border-gray-200 px-2.5 py-1 text-[11px] font-medium text-gray-600 hover:bg-white" @click.stop="startEdit(item)">Edit</button>
                <button type="button" class="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50" @click.stop="handleDelete(item)">Delete</button>
                <span v-if="!item.is_published" class="text-[11px] text-amber-600">Draft</span>
                </template>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { MegaphoneIcon, PlusIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import {
  createAnnouncement,
  getAdminAnnouncements,
  getAnnouncementFeed,
  markAllAnnouncementsRead,
  markAnnouncementRead,
  removeAnnouncement,
  updateAnnouncement,
} from '../services/announcementService'
import { getApiErrorMessage } from '../services/api'
import { canManageAnnouncements } from '../utils/permissions'

const canManage = canManageAnnouncements()
const items = ref([])
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const formOpen = ref(false)
const editingId = ref(null)

const typeOptions = [
  { value: 'info', label: 'Info' },
  { value: 'event', label: 'Event' },
  { value: 'vacation', label: 'Vacation' },
  { value: 'rest_day', label: 'Rest day' },
]

const emptyForm = () => ({
  title: '',
  message: '',
  type: 'info',
  audience: 'all',
  is_published: true,
  is_pinned: false,
})

const form = ref(emptyForm())

const unreadCount = computed(() => items.value.filter((i) => !i.is_read).length)

const loadFeed = async () => {
  loading.value = true
  error.value = ''
  try {
    if (canManage) {
      const [adminRes, feedRes] = await Promise.all([
        getAdminAnnouncements(),
        getAnnouncementFeed(),
      ])
      const readIds = new Set((Array.isArray(feedRes.data) ? feedRes.data : []).filter(i => i.is_read).map(i => i.id))
      const adminItems = Array.isArray(adminRes.data) ? adminRes.data : []
      // show admin items; mark read if known, otherwise treat as read for managers (not in their feed)
      items.value = adminItems.map(i => ({ ...i, is_read: readIds.has(i.id) || !i.is_published }))
    } else {
      const res = await getAnnouncementFeed()
      items.value = Array.isArray(res.data) ? res.data : []
    }
  } catch (e) {
    error.value = getApiErrorMessage(e, 'Failed to load announcements.')
  } finally {
    loading.value = false
  }
}

const openItem = async (item) => {
  if (item.is_read) return
  try {
    await markAnnouncementRead(item.id)
    item.is_read = true
  } catch {
    // non-blocking
  }
}

const handleMarkAllRead = async () => {
  try {
    await markAllAnnouncementsRead()
    items.value = items.value.map((i) => ({ ...i, is_read: true }))
  } catch (e) {
    error.value = getApiErrorMessage(e, 'Failed to mark announcements as read.')
  }
}

const startNew = () => {
  editingId.value = null
  form.value = emptyForm()
  formOpen.value = true
}

const startEdit = (item) => {
  editingId.value = item.id
  form.value = {
    title: item.title || '',
    message: item.message || '',
    type: item.type || 'info',
    audience: item.audience || 'all',
    is_published: item.is_published !== false,
    is_pinned: !!item.is_pinned,
  }
  formOpen.value = true
}

const cancelForm = () => {
  formOpen.value = false
  editingId.value = null
  form.value = emptyForm()
}

const submitForm = async () => {
  if (!form.value.title.trim()) return
  saving.value = true
  error.value = ''
  try {
    const payload = {
      title: form.value.title.trim(),
      message: form.value.message || '',
      type: form.value.type,
      audience: form.value.audience,
      is_published: !!form.value.is_published,
      is_pinned: !!form.value.is_pinned,
    }
    if (editingId.value) {
      await updateAnnouncement(editingId.value, payload)
    } else {
      await createAnnouncement(payload)
    }
    cancelForm()
    await loadFeed()
  } catch (e) {
    error.value = getApiErrorMessage(e, 'Failed to save announcement.')
  } finally {
    saving.value = false
  }
}

const handleDelete = async (item) => {
  if (!window.confirm(`Delete "${item.title}"?`)) return
  error.value = ''
  try {
    await removeAnnouncement(item.id)
    items.value = items.value.filter((i) => i.id !== item.id)
  } catch (e) {
    error.value = getApiErrorMessage(e, 'Failed to delete announcement.')
  }
}

const typeLabel = (type) => ({ info: 'Info', event: 'Event', vacation: 'Vacation', rest_day: 'Rest day' }[type] || 'Info')
const typeClass = (type) => ({
  info: 'bg-blue-100 text-blue-700',
  event: 'bg-indigo-100 text-indigo-700',
  vacation: 'bg-amber-100 text-amber-700',
  rest_day: 'bg-rose-100 text-rose-700',
}[type] || 'bg-gray-100 text-gray-700')

const audienceLabel = (audience) => ({ all: 'Everyone', teachers: 'Teachers & admins', students: 'Students' }[audience] || 'Everyone')

const formatDate = (item) => {
  const value = item?.starts_at || item?.created_at
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString()
}

onMounted(loadFeed)
</script>

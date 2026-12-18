<template>
  <div class="space-y-4 md:space-y-5">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-xl font-bold text-gray-800 md:text-2xl">{{ t('notifications.title') }}</h1>
        <p class="mt-1 text-sm text-gray-500">
          {{ t('notifications.subtitle') }}
        </p>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="inline-flex items-center rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="unreadCount === 0 || markingAll"
          @click="handleMarkAllRead"
        >
          {{ t('notifications.markAllRead') }}
        </button>
      </div>
    </div>

    <div v-if="error" class="rounded-xl border border-rose-100 bg-rose-50 p-3 text-sm text-rose-700">
      {{ error }}
    </div>

    <div class="card card-shadow rounded-2xl bg-white">
      <div class="flex flex-col gap-3 border-b border-gray-100 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-5">
        <div class="flex items-center gap-2">
          <BellIcon class="h-4 w-4 text-indigo-600" />
          <h2 class="text-sm font-bold text-gray-800">{{ t('notifications.center') }}</h2>
          <span v-if="unreadCount > 0" class="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
            {{ t('notifications.unreadCount', { count: unreadCount }) }}
          </span>
        </div>

        <div class="flex items-center gap-2">
          <div class="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1">
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
              :class="filter === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'"
              @click="setFilter('all')"
            >
              {{ t('notifications.filters.all') }}
            </button>
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
              :class="filter === 'unread' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'"
              @click="setFilter('unread')"
            >
              {{ t('notifications.filters.unread') }}
            </button>
          </div>
          <button type="button" class="text-xs font-medium text-gray-500 hover:text-indigo-600" @click="refresh">
            {{ t('notifications.refresh') }}
          </button>
        </div>
      </div>

      <div v-if="loading && !items.length" class="p-6 text-sm text-gray-400">
        {{ t('notifications.loading') }}
      </div>

      <div v-else-if="!items.length" class="p-8 text-center">
        <BellIcon class="mx-auto h-8 w-8 text-gray-300" />
        <p class="mt-2 text-sm font-semibold text-gray-700">{{ t('notifications.emptyTitle') }}</p>
        <p class="mt-1 text-xs text-gray-400">{{ emptyMessage }}</p>
      </div>

      <div v-else class="divide-y divide-gray-100">
        <button
          v-for="item in items"
          :key="item.id"
          type="button"
          class="w-full px-4 py-4 text-left transition hover:bg-gray-50/70 md:px-5"
          :class="{ 'bg-indigo-50/30': !item.is_read }"
          @click="openItem(item)"
        >
          <div class="flex items-start gap-3">
            <span
              class="mt-1 inline-block h-2.5 w-2.5 flex-shrink-0 rounded-full"
              :class="item.is_read ? 'bg-transparent' : 'bg-indigo-500'"
            ></span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                  :class="typeClass(item.type)"
                >
                  {{ typeLabel(item.type) }}
                </span>
                <span class="ml-auto text-[11px] text-gray-400">{{ formatDate(item.created_at) }}</span>
              </div>
              <h3 class="mt-1 text-sm font-semibold text-gray-800">{{ item.title }}</h3>
              <p v-if="item.body" class="mt-1 whitespace-pre-line break-words text-sm text-gray-600">{{ item.body }}</p>
            </div>
          </div>
        </button>
      </div>

      <div v-if="hasMore || loadingMore" class="border-t border-gray-100 px-4 py-3 md:px-5">
        <button
          type="button"
          class="inline-flex items-center rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="loadingMore"
          @click="loadMore"
        >
          {{ loadingMore ? t('notifications.loading') : t('notifications.loadMore') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BellIcon } from '@heroicons/vue/24/outline'
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService'
import { getApiErrorMessage } from '../services/api'
import { t, locale } from '../i18n'

const router = useRouter()

const items = ref([])
const loading = ref(false)
const loadingMore = ref(false)
const markingAll = ref(false)
const error = ref('')
const filter = ref('all')
const page = ref(1)
const totalPages = ref(1)
const unreadCount = ref(0)

const limit = 20

const hasMore = computed(() => page.value < totalPages.value)

const emptyMessage = computed(() =>
  filter.value === 'unread' ? t('notifications.emptyUnread') : t('notifications.emptyAll'),
)

const typeBadgeMap = {
  student_enrolled: 'bg-amber-100 text-amber-700',
  score_created: 'bg-emerald-100 text-emerald-700',
  qa_answer: 'bg-blue-100 text-blue-700',
  qa_accepted: 'bg-indigo-100 text-indigo-700',
  qa_verified: 'bg-violet-100 text-violet-700',
}

function typeLabel(type) {
  return t(`notifications.types.${type || 'info'}`)
}

function typeClass(type) {
  return typeBadgeMap[type] || 'bg-gray-100 text-gray-700'
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleString(locale.value === 'km' ? 'km-KH' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function isInternalLink(link) {
  return typeof link === 'string' && link.startsWith('/')
}

async function loadPage(targetPage, { append = false } = {}) {
  if (append) {
    loadingMore.value = true
  } else {
    loading.value = true
  }
  error.value = ''

  try {
    const res = await getNotifications({
      page: targetPage,
      limit,
      unreadOnly: filter.value === 'unread',
    })
    const payload = res.data || {}
    const rows = Array.isArray(payload.data) ? payload.data : []
    const meta = payload.meta || {}

    items.value = append ? [...items.value, ...rows] : rows
    page.value = Number(meta.page || targetPage)
    totalPages.value = Number(meta.totalPages || 1)
    if (typeof meta.unread === 'number') {
      unreadCount.value = meta.unread
    } else {
      unreadCount.value = items.value.filter((item) => !item.is_read).length
    }
  } catch (e) {
    error.value = getApiErrorMessage(e, t('notifications.loadError'))
    if (!append) {
      items.value = []
      totalPages.value = 1
      page.value = 1
    }
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function refresh() {
  loadPage(1)
}

function setFilter(next) {
  if (filter.value === next) return
  filter.value = next
}

watch(filter, () => {
  items.value = []
  page.value = 1
  totalPages.value = 1
  loadPage(1)
})

async function loadMore() {
  if (loadingMore.value || !hasMore.value) return
  await loadPage(page.value + 1, { append: true })
}

async function openItem(item) {
  if (!item) return

  if (!item.is_read) {
    item.is_read = true
    unreadCount.value = Math.max(0, unreadCount.value - 1)
    try {
      await markNotificationRead(item.id)
    } catch {
      // Navigation should still work; the next refresh will reconcile state.
    }
  }

  router.push(isInternalLink(item.link) ? item.link : '/notifications')
}

async function handleMarkAllRead() {
  if (unreadCount.value === 0 || markingAll.value) return
  markingAll.value = true
  error.value = ''

  try {
    await markAllNotificationsRead()
    items.value = items.value.map((item) => ({ ...item, is_read: true }))
    unreadCount.value = 0
  } catch (e) {
    error.value = getApiErrorMessage(e, t('notifications.markAllError'))
  } finally {
    markingAll.value = false
  }
}

onMounted(() => {
  loadPage(1)
})
</script>

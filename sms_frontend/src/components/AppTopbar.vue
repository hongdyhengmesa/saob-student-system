<template>
  <header
    class="sticky top-0 z-30 flex h-14 w-full max-w-full shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-2 md:h-16 md:gap-3 md:px-5"
  >
    <!-- Sidebar Toggle - Mobile friendly -->
    <button
      aria-controls="app-sidebar"
      :aria-expanded="sidebarExpanded"
      class="btn-ghost p-1.5 md:p-2 rounded-lg hover:bg-gray-100 transition"
      @click="$emit('toggle-sidebar')"
      :aria-label="t('common.toggleSidebar')"
    >
      <Bars3Icon class="w-5 h-5 text-gray-500" />
    </button>

    <!-- PAGE TITLE -->
    <div class="flex-1 min-w-0">
      <h1 class="text-sm md:text-base font-bold text-gray-900 truncate">
        {{ pageTitle }}
      </h1>
      <p class="hidden lg:block text-xs text-slate-500 mt-0.5 truncate">
        {{ t(greetingKey(), { name: admin.name }) }}
      </p>
    </div>

    <!-- SEARCH - Hidden on mobile, visible on lg+ -->
    <div class="hidden lg:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-50 transition-all min-w-[200px]">
      <MagnifyingGlassIcon class="w-4 h-4 text-gray-400" />
      <input
        :aria-label="t('common.search')"
        v-model="search"
        class="bg-transparent border-0 outline-none text-sm text-gray-700 w-36 lg:w-48 placeholder-gray-400"
        :placeholder="t('topbar.searchPlaceholder')"
        @keyup.enter="handleSearch"
      />
    </div>

    <!-- LANGUAGE -->
    <div class="hidden xl:block"><LanguageSwitcher variant="dark" :compact="true" /></div>

    <!-- Mobile Search Button -->
    <button
      class="grid place-items-center lg:hidden p-1.5 rounded-lg bg-gray-50 border border-gray-100 hover:bg-gray-100 transition"
      @click="showMobileSearch = true"
      :aria-label="t('common.search')"
    >
      <MagnifyingGlassIcon class="w-4 h-4 text-gray-600" />
    </button>

    <!-- Mobile Search Modal -->
    <Teleport to="body">
      <Transition name="slide-down">
        <div v-if="showMobileSearch" class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-12 px-4" @click.self="showMobileSearch = false">
          <div class="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-4 animate-slideUp">
            <div class="flex items-center justify-between mb-3">
              <h3 class="font-semibold text-gray-900">{{ t('common.search') }}</h3>
              <button :aria-label="t('common.close')" @click="showMobileSearch = false" class="text-gray-400 hover:text-gray-600">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
            <div class="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-50 transition-all">
              <MagnifyingGlassIcon class="w-4 h-4 text-gray-400" />
              <input
                :aria-label="t('common.search')"
                v-model="search"
                class="bg-transparent border-0 outline-none text-sm text-gray-700 flex-1 placeholder-gray-400"
                :placeholder="t('topbar.searchPlaceholderMobile')"
                @keyup.enter="handleSearchMobile"
                autofocus
              />
            </div>
            <button
              @click="handleSearchMobile"
              class="w-full mt-3 bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-xl font-medium text-sm"
            >
              {{ t('common.search') }}
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- NOTIFICATION -->
    <button
      class="notification-toggle grid place-items-center relative p-1.5 md:p-2 rounded-lg bg-gray-50 border border-gray-100 hover:bg-gray-100 transition-colors"
      @click="toggleNotifications"
      :aria-label="t('topbar.notifications')"
    >
      <BellIcon class="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
      <span
        v-if="unreadCount > 0"
        class="absolute -top-1 -right-1 min-w-[16px] md:min-w-[18px] h-4 md:h-[18px] px-1 rounded-full bg-red-500 text-white text-[9px] md:text-[10px] flex items-center justify-center font-bold border-2 border-white"
      >
        {{ unreadCount > 9 ? '9+' : unreadCount }}
      </span>
    </button>

    <!-- Notifications Dropdown -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showNotifications" class="fixed inset-0 z-40" @click="showNotifications = false"></div>
      </Transition>
      <Transition name="slide-down">
        <div v-if="showNotifications" class="notification-dropdown fixed top-14 md:top-16 right-3 md:right-6 z-50 w-[calc(100vw-1.5rem)] max-w-sm bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden animate-slideUp">
          <div class="p-4 border-b border-gray-100">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h3 class="font-semibold text-gray-900">{{ t('topbar.notifications') }}</h3>
                <p class="text-xs text-gray-400 mt-0.5">{{ t('topbar.unread', { count: unreadCount }) }}</p>
              </div>
              <button
                v-if="unreadCount > 0"
                type="button"
                class="text-xs text-indigo-600 font-medium hover:text-indigo-800 whitespace-nowrap"
                @click="markAllAsRead"
              >
                {{ t('topbar.markAllRead') }}
              </button>
            </div>
          </div>

          <div class="max-h-96 overflow-y-auto">
            <p v-if="notificationLoading" class="p-4 text-sm text-gray-400">
              {{ t('topbar.loading') }}
            </p>
            <div v-else-if="!announcements.length" class="p-6 text-center">
              <BellIcon class="w-8 h-8 mx-auto text-gray-300" />
              <p class="text-sm text-gray-500 mt-2">{{ t('topbar.noNotifications') }}</p>
            </div>
            <template v-else>
              <div
                v-for="item in announcements"
                :key="`${item.kind}:${item.sourceId}`"
                class="p-4 hover:bg-gray-50 transition border-b border-gray-50 last:border-b-0"
                :class="{ 'bg-indigo-50/40': !isRead(item) }"
              >
                <div class="flex items-start gap-2">
                  <span
                    class="notification-dot mt-1.5 w-2 h-2 rounded-full flex-shrink-0"
                    :class="isRead(item) ? '' : 'bg-indigo-500'"
                  ></span>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span
                        class="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded"
                        :class="typeClass(item.notificationType || item.type)"
                      >{{ item.kind === 'event' ? eventTypeLabel(item.type) : typeLabel(item.notificationType || item.type) }}</span>
                      <span v-if="item.is_pinned" class="text-[10px] text-amber-600" aria-hidden="true">★</span>
                    </div>
                    <button
                      type="button"
                      class="block text-left text-sm font-medium text-gray-800 mt-1.5 hover:text-indigo-600"
                      @click="openAnnouncement(item)"
                    >
                      {{ item.title }}
                    </button>
                    <p v-if="item.message || item.body" class="notification-message text-xs text-gray-500 mt-1">
                      {{ item.message || item.body }}
                    </p>
                    <p v-if="formatAnnouncementDate(item)" class="text-[11px] text-gray-400 mt-1.5">
                      {{ formatAnnouncementDate(item) }}
                    </p>
                  </div>
                </div>
              </div>
            </template>
          </div>

          <div class="p-3 bg-gray-50 flex items-center justify-between gap-2">
            <button
              type="button"
              class="text-xs text-indigo-600 font-medium hover:text-indigo-800"
              @click="viewAll"
            >
              {{ t('topbar.viewAllNotifications') }}
            </button>
            <button
              v-if="isAdminUser"
              type="button"
              class="text-xs text-gray-500 font-medium hover:text-gray-700"
              @click="manageAnnouncements"
            >
              {{ t('topbar.manageAnnouncements') }}
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- PROFILE -->
    <RouterLink
      to="/settings"
      :aria-label="t('topbar.pages.settings')"
      class="hidden lg:flex items-center gap-2 pl-2"
    >
      <!-- AVATAR -->
      <div
        class="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center text-white text-[10px] md:text-xs font-bold shadow bg-indigo-600"
      >
        {{ initials }}
      </div>

      <!-- INFO - Hidden on small screens -->
      <div class="hidden xl:block">
        <p class="text-sm font-semibold text-gray-800 leading-none">
          {{ truncateName(admin.name, 20) }}
        </p>
        <p class="text-xs text-gray-400 mt-1">{{ admin.role }}</p>
      </div>
    </RouterLink>

    <!-- LOGOUT -->
    <button
      class="btn-ghost btn-sm text-gray-500 gap-1 !hidden xl:!flex items-center hover:text-red-500 transition p-1.5 md:p-2 rounded-lg hover:bg-red-50"
      @click="logout"
      :aria-label="t('common.logout')"
    >
      <ArrowRightOnRectangleIcon class="w-4 h-4 md:w-5 md:h-5" />
      <span class="hidden sm:inline text-[11px] md:text-xs font-medium">
        {{ t('common.logout') }}
      </span>
    </button>

    <LogoutConfirmModal
      :show="showLogoutModal"
      @cancel="showLogoutModal = false"
      @confirm="confirmLogout"
    />
  </header>
</template>

<script setup>
import {
  ref,
  computed,
  onMounted,
  onUnmounted,
} from 'vue'
import {
  useRoute,
  useRouter,
} from 'vue-router'
import {
  Bars3Icon,
  MagnifyingGlassIcon,
  BellIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/vue/24/outline'

import LanguageSwitcher from './LanguageSwitcher.vue'
import LogoutConfirmModal from './LogoutConfirmModal.vue'
import { t, locale } from '../i18n'
import {
  getAnnouncementFeed,
  markAllAnnouncementsRead,
  markAnnouncementRead,
} from '../services/announcementService'
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService'
import { isAdmin } from '../utils/permissions'

import {
  clearAuth,
  getUser,
  getUserDisplayName,
  getUserInitials,
  getUserRoleLabel,
} from '../utils/auth'

defineProps({ sidebarExpanded: Boolean })
defineEmits(['toggle-sidebar', 'toggle-mobile-sidebar'])

const route = useRoute()
const router = useRouter()

const search = ref('')
const showMobileSearch = ref(false)
const showNotifications = ref(false)
const showLogoutModal = ref(false)
const admin = computed(() => {
  const user = getUser()

  return {
    name: getUserDisplayName(user),
    email: user?.email || '',
    role: getUserRoleLabel(user),
  }
})
// ── Notifications (announcement feed + event notifications) ──
// Announcements keep their own API/read state; events come from /notifications.
// We merge them client-side for one bell/list and avoid duplicating sources.
const KNOWN_ANNOUNCEMENT_TYPES = ['info', 'vacation', 'rest_day', 'event', 'success', 'warning', 'urgent']
const EVENT_BADGE_TYPE = {
  student_enrolled: 'event',
  score_created: 'success',
  qa_answer: 'info',
  qa_accepted: 'info',
  qa_verified: 'info',
}

const announcements = ref([])
const eventUnreadCount = ref(0)
const notificationLoading = ref(false)
const currentUser = computed(() => getUser())
const isAdminUser = computed(() => isAdmin(currentUser.value))

const isRead = (item) => Boolean(item?.is_read)

// Event rows are fetched with a page limit, so use the server's total unread
// count instead of counting only the rows currently shown in the dropdown.
const unreadCount = computed(
  () =>
    announcements.value.filter((item) => !isRead(item)).length +
    eventUnreadCount.value,
)

// Helper to truncate text
const truncateName = (text, length) => {
  if (!text) return '—'
  return text.length > length ? text.substring(0, length) + '...' : text
}

// Page title from the active route (translated)
const pageTitle = computed(() => {
  const key = route.meta?.titleKey
  return key ? t(key) : 'EduCore'
})

function greetingKey() {
  const hour = new Date().getHours()
  if (hour < 12) return 'topbar.goodMorning'
  if (hour < 18) return 'topbar.goodAfternoon'
  return 'topbar.goodEvening'
}

const initials = computed(() => getUserInitials(getUser()))

// Handle search
const handleSearch = () => {
  if (!search.value.trim()) return
  console.log('Searching:', search.value)
  showMobileSearch.value = false
}

const handleSearchMobile = () => {
  handleSearch()
}

function toAnnouncementNotification(item) {
  return {
    ...item,
    kind: 'announcement',
    sourceId: item.id,
    notificationType: item.type || 'info',
    is_read: Boolean(item.is_read),
    message: item.message || '',
  }
}

function toEventNotification(item) {
  const type = item.type || 'info'
  return {
    ...item,
    kind: 'event',
    sourceId: item.id,
    notificationType: EVENT_BADGE_TYPE[type] || 'info',
    is_read: Boolean(item.is_read),
    message: item.body || '',
    link: typeof item.link === 'string' ? item.link : '',
  }
}

function createdAtValue(item) {
  const value = item?.created_at || item?.starts_at
  const time = value ? new Date(value).getTime() : NaN
  return Number.isNaN(time) ? 0 : time
}

// ── Notification actions ──
async function loadNotifications() {
  notificationLoading.value = true

  try {
    const [announcementRes, notificationRes] = await Promise.allSettled([
      getAnnouncementFeed(),
      getNotifications({ page: 1, limit: 20 }),
    ])

    const announcementItems =
      announcementRes.status === 'fulfilled' && Array.isArray(announcementRes.value?.data)
        ? announcementRes.value.data.map(toAnnouncementNotification)
        : []

    const notificationPayload =
      notificationRes.status === 'fulfilled' ? notificationRes.value?.data : null
    const notificationRows = Array.isArray(notificationPayload?.data)
      ? notificationPayload.data
      : []
    const eventItems = notificationRows.map(toEventNotification)
    const reportedUnread = Number(notificationPayload?.meta?.unread)
    eventUnreadCount.value = Number.isFinite(reportedUnread)
      ? reportedUnread
      : eventItems.filter((item) => !item.is_read).length

    announcements.value = [...announcementItems, ...eventItems].sort(
      (a, b) => createdAtValue(b) - createdAtValue(a),
    )
  } catch (error) {
    console.error('Failed to load notifications:', error)
    announcements.value = []
    eventUnreadCount.value = 0
  } finally {
    notificationLoading.value = false
  }
}

function toggleNotifications() {
  showNotifications.value = !showNotifications.value
  if (showNotifications.value) loadNotifications()
}

function markAsRead(item) {
  if (!item || item.is_read) return
  item.is_read = true

  if (item.kind === 'announcement') {
    markAnnouncementRead(item.id).catch(() => {})
    return
  }

  if (item.kind === 'event') {
    eventUnreadCount.value = Math.max(0, eventUnreadCount.value - 1)
    markNotificationRead(item.id).catch(() => {})
  }
}

async function markAllAsRead() {
  announcements.value.forEach((item) => {
    item.is_read = true
  })
  eventUnreadCount.value = 0

  await Promise.allSettled([markAllAnnouncementsRead(), markAllNotificationsRead()])
}

function isInternalLink(link) {
  return typeof link === 'string' && link.startsWith('/')
}

function openAnnouncement(item) {
  markAsRead(item)
  showNotifications.value = false

  if (item.kind === 'event') {
    router.push(isInternalLink(item.link) ? item.link : '/notifications')
    return
  }

  if (item.link_url) {
    window.open(item.link_url, '_blank', 'noopener,noreferrer')
  } else {
    router.push('/announcements')
  }
}

function viewAll() {
  showNotifications.value = false
  router.push('/notifications')
}

function manageAnnouncements() {
  showNotifications.value = false
  router.push('/announcements')
}

function normalizedType(type) {
  return KNOWN_ANNOUNCEMENT_TYPES.includes(type) ? type : 'info'
}

function typeLabel(type) {
  return t(`landing.updates.types.${normalizedType(type)}`)
}

function eventTypeLabel(type) {
  return t(`notifications.types.${type || 'info'}`)
}

function typeClass(type) {
  return `ann-type--${normalizedType(type)}`
}

function formatAnnouncementDate(item) {
  const value = item?.starts_at || item?.created_at
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleDateString(locale.value === 'km' ? 'km-KH' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

// Click outside to close notifications
const handleClickOutside = (event) => {
  const notificationBtn = event.target.closest('.notification-toggle')
  const notificationDropdown = event.target.closest('.notification-dropdown')
  if (!notificationBtn && !notificationDropdown && showNotifications.value) {
    showNotifications.value = false
  }
}

// Logout
const logout = () => {
  showLogoutModal.value = true
}

const confirmLogout = () => {
  showLogoutModal.value = false
  clearAuth()
  router.replace('/login')
}

// Close notifications on escape key
const handleEscape = (event) => {
  if (event.key === 'Escape' && showNotifications.value) {
    showNotifications.value = false
  }
  if (event.key === 'Escape' && showMobileSearch.value) {
    showMobileSearch.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', handleEscape)
  loadNotifications()
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleEscape)
})
</script>

<style scoped>
/* Custom animations */
@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.animate-slideUp {
  animation: slideUp 0.2s ease-out;
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.2s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Hover transitions */
.btn-ghost {
  transition: all 0.2s ease;
}

.btn-ghost:hover {
  background-color: #f3f4f6;
}

/* Notification dropdown */
.notification-message {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.notification-dot {
  width: 0.5rem;
  height: 0.5rem;
}

.ann-type--info {
  background-color: rgb(var(--accent-50, 238 242 255));
  color: rgb(var(--accent-700, 67 56 202));
}

.ann-type--vacation {
  background-color: #ecfdf5;
  color: #0f766e;
}

.ann-type--rest_day {
  background-color: #f1f5f9;
  color: #475569;
}

.ann-type--event {
  background-color: #fef7ed;
  color: #92400e;
}

.ann-type--success {
  background-color: #ecfdf5;
  color: #047857;
}

.ann-type--warning {
  background-color: #fffbeb;
  color: #b45309;
}

.ann-type--urgent {
  background-color: #fef2f2;
  color: #b91c1c;
}

/* Responsive adjustments */
@media (max-width: 640px) {
  button:active {
    transform: scale(0.96);
  }
}

/* Smooth transitions */
* {
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}
</style>
<template>
  <div class="space-y-4 md:space-y-5">
    <!-- HEADER - Responsive -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 md:gap-4">
      <div>
        <h2 class="text-xl md:text-2xl font-extrabold text-gray-900">
          Settings
        </h2>
        <p class="text-xs md:text-sm text-gray-500 mt-0.5">
          Configure your school management system
        </p>
      </div>

      <!-- SAVE BUTTON - Mobile friendly -->
      <button
        class="btn-primary btn gap-2 text-sm md:text-base"
        @click="saveSettings"
        :disabled="saving"
      >
        <CheckIcon class="w-4 h-4" />
        <span class="hidden xs:inline">{{ saving ? 'Saving...' : isAdmin ? 'Save Changes' : 'Save Profile' }}</span>
        <span class="xs:hidden">{{ saving ? 'Saving' : 'Save' }}</span>
      </button>
    </div>

    <!-- LOADING -->
    <div v-if="loading" class="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm md:text-base">
      <div class="flex items-center gap-2">
        <div class="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        Loading settings...
      </div>
    </div>

    <!-- CONTENT - Responsive Grid -->
    <div class="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6">
      <!-- LEFT COLUMN: school settings are admin-only -->
      <fieldset class="space-y-4 md:space-y-6" :disabled="!isAdmin">
        <div
          v-if="!isAdmin"
          class="rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs text-amber-800"
        >
          Only an administrator can change school information and attendance rules.
        </div>

        <!-- SCHOOL INFO -->
        <div class="card card-shadow p-4 md:p-6">
          <h3 class="text-sm font-bold text-gray-800 pb-3 mb-4 border-b border-gray-100">
            School Information
          </h3>

          <div class="space-y-3 md:space-y-4">
            <!-- SCHOOL NAME -->
            <div>
              <label class="form-label">School Name</label>
              <input
                v-model="school.school_name"
                type="text"
                class="form-input text-sm md:text-base"
                placeholder="Enter school name"
              />
            </div>

            <!-- SCHOOL MOTTO -->
            <div>
              <label class="form-label">School Motto</label>
              <input
                v-model="school.school_motto"
                type="text"
                class="form-input text-sm md:text-base"
                placeholder="A short tagline shown on the landing page"
                maxlength="200"
              />
              <p class="text-[11px] text-gray-400 mt-1">
                Shown under the school name on the public landing page.
              </p>
            </div>

            <!-- PRINCIPAL -->
            <div>
              <label class="form-label">Principal Name</label>
              <input
                v-model="school.principal"
                type="text"
                class="form-input text-sm md:text-base"
                placeholder="Enter principal name"
              />
            </div>

            <!-- EMAIL -->
            <div>
              <label class="form-label">School Email</label>
              <input
                v-model="school.email"
                type="email"
                class="form-input text-sm md:text-base"
                placeholder="school@example.com"
              />
            </div>

            <!-- PHONE -->
            <div>
              <label class="form-label">Phone Number</label>
              <input
                v-model="school.phone"
                type="text"
                class="form-input text-sm md:text-base"
                placeholder="+855 12 345 678"
              />
            </div>

            <!-- ADDRESS -->
            <div>
              <label class="form-label">Address</label>
              <textarea
                v-model="school.address"
                rows="3"
                class="form-input text-sm md:text-base resize-none"
                placeholder="School address"
              />
            </div>
          </div>
        </div>

        <!-- ACADEMIC CALENDAR -->
        <div class="card card-shadow p-4 md:p-6">
          <h3 class="text-sm font-bold text-gray-800 pb-3 mb-4 border-b border-gray-100">
            Academic Calendar
          </h3>

          <div class="space-y-3 md:space-y-4">
            <!-- YEAR -->
            <div>
              <label class="form-label">Academic Year</label>
              <input
                v-model="school.academic_year"
                class="form-input text-sm md:text-base"
                placeholder="2024-2025"
              />
            </div>

            <!-- SEMESTER -->
            <div>
              <label class="form-label">Current Semester</label>
              <select v-model="school.semester" class="form-input text-sm md:text-base">
                <option>Semester 1</option>
                <option>Semester 2</option>
              </select>
            </div>

            <!-- GRADING SCALE -->
            <div>
              <label class="form-label">Grading Scale</label>
              <select v-model="school.grading_scale" class="form-input text-sm md:text-base">
                <option>100-Point Scale</option>
                <option>10.0 GPA Scale</option>
                <option>4.0 GPA Scale</option>
              </select>
            </div>

            <!-- DATES - Responsive Grid -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
              <div>
                <label class="form-label">Semester Start</label>
                <input
                  v-model="school.semester_start"
                  type="date"
                  class="form-input text-sm md:text-base"
                />
              </div>
              <div>
                <label class="form-label">Semester End</label>
                <input
                  v-model="school.semester_end"
                  type="date"
                  class="form-input text-sm md:text-base"
                />
              </div>
            </div>
          </div>
        </div>
        <!-- ATTENDANCE RULES -->
        <div class="card card-shadow p-4 md:p-6">
          <div class="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-gray-100">
            <div>
              <h3 class="text-sm font-bold text-gray-800">
                Attendance Rules
              </h3>
              <p class="text-[11px] md:text-xs text-gray-400 mt-0.5">
                The server uses these rules to decide the check-in date, lateness and the daily window.
              </p>
            </div>
            <span class="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-600">
              <i class="fas fa-shield-halved"></i>
              Server clock
            </span>
          </div>

          <div class="space-y-3 md:space-y-4">
            <!-- TIMEZONE -->
            <div>
              <label class="form-label">School Timezone</label>
              <input
                v-model="school.timezone"
                type="text"
                list="settings-timezone-options"
                class="form-input text-sm md:text-base"
                placeholder="Asia/Phnom_Penh"
                autocomplete="off"
              />
              <datalist id="settings-timezone-options">
                <option v-for="zone in commonTimezones" :key="zone" :value="zone" />
              </datalist>
              <p class="text-[11px] text-gray-400 mt-1">
                IANA timezone name. “Today” and “now” for attendance are calculated in this zone.
              </p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
              <!-- LATE AFTER -->
              <div>
                <label class="form-label">Late After</label>
                <input
                  v-model="school.late_after"
                  type="time"
                  class="form-input text-sm md:text-base"
                />
                <p class="text-[11px] text-gray-400 mt-1">
                  Check-ins after {{ formatTime12h(school.late_after) || '09:00 AM' }} are late.
                </p>
              </div>

              <!-- ATTENDANCE CLOSE -->
              <div>
                <label class="form-label">Check-in Closes</label>
                <input
                  v-model="school.attendance_close"
                  type="time"
                  class="form-input text-sm md:text-base"
                />
                <p class="text-[11px] text-gray-400 mt-1">
                  After this time the public check-in page shows as closed.
                </p>
              </div>
            </div>

            <!-- ATTENDANCE OPEN -->
            <div>
              <label class="form-label">Check-in Opens</label>
              <input
                v-model="school.attendance_open"
                type="time"
                class="form-input text-sm md:text-base"
              />
              <p class="text-[11px] text-gray-400 mt-1">
                Daily window: {{ formatTime12h(school.attendance_open) || '6:00 AM' }} –
                {{ formatTime12h(school.attendance_close) || '6:00 PM' }}
              </p>
            </div>

            <div class="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-[11px] md:text-xs text-indigo-800">
              <i class="fas fa-circle-info mr-1"></i>
              Time rules are enforced by the server. Changing the timezone can move what counts as “today”, so set it once for your school.
            </div>
          </div>
        </div>
      </fieldset>

      <!-- RIGHT COLUMN -->
      <div class="space-y-4 md:space-y-6">
        <!-- NOTIFICATIONS -->
        <div class="card card-shadow p-4 md:p-6">
          <h3 class="text-sm font-bold text-gray-800 pb-3 mb-4 border-b border-gray-100">
            Notifications
          </h3>

          <div class="divide-y divide-gray-50">
            <div
              v-for="n in notifications"
              :key="n.key"
              class="flex flex-col xs:flex-row xs:items-center justify-between py-3 md:py-3.5 gap-2 xs:gap-3"
            >
              <div class="flex-1">
                <p class="text-sm font-semibold text-gray-700">{{ n.label }}</p>
                <p class="text-[11px] md:text-xs text-gray-400 mt-0.5">{{ n.desc }}</p>
              </div>

              <!-- TOGGLE SWITCH -->
              <button
                class="relative w-11 h-6 rounded-full transition flex-shrink-0"
                :class="n.on ? 'bg-indigo-600' : 'bg-gray-200'"
                @click="n.on = !n.on"
              >
                <span
                  class="absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all"
                  :class="n.on ? 'left-6' : 'left-1'"
                />
              </button>
            </div>
          </div>
        </div>

        <!-- SYSTEM PREFERENCES -->
        <div class="card card-shadow p-4 md:p-6">
          <h3 class="text-sm font-bold text-gray-800 pb-3 mb-4 border-b border-gray-100">
            System Preferences
          </h3>

          <div class="divide-y divide-gray-50">
            <div
              v-for="p in preferences"
              :key="p.key"
              class="flex flex-col xs:flex-row xs:items-center justify-between py-3 md:py-3.5 gap-2 xs:gap-3"
            >
              <div class="flex-1">
                <p class="text-sm font-semibold text-gray-700">{{ p.label }}</p>
                <p class="text-[11px] md:text-xs text-gray-400 mt-0.5">{{ p.desc }}</p>
              </div>

              <!-- TOGGLE SWITCH -->
              <button
                class="relative w-11 h-6 rounded-full transition flex-shrink-0"
                :class="p.on ? 'bg-indigo-600' : 'bg-gray-200'"
                @click="p.on = !p.on"
              >
                <span
                  class="absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all"
                  :class="p.on ? 'left-6' : 'left-1'"
                />
              </button>
            </div>
          </div>
        </div>

        <!-- ADMINISTRATOR PROFILE -->
        <div class="card card-shadow p-4 md:p-6">
          <h3 class="text-sm font-bold text-gray-800 pb-3 mb-4 border-b border-gray-100">
            Administrator Profile
          </h3>

          <div class="flex flex-col xs:flex-row xs:items-center gap-3 md:gap-4 mb-4">
            <div
              class="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center text-white text-base md:text-lg font-bold flex-shrink-0"
              style="background:linear-gradient(135deg,#3b82f6,#6366f1)"
            >
              {{ adminInitials }}
            </div>
            <div>
              <p class="font-bold text-gray-900 text-sm md:text-base">{{ admin.display_name }}</p>
              <p class="text-xs md:text-sm text-gray-500 break-all">{{ admin.email }}</p>
            </div>
          </div>

          <div class="space-y-3 md:space-y-4">
            <div>
              <label class="form-label">Display Name</label>
              <input
                v-model="admin.display_name"
                class="form-input text-sm md:text-base"
                placeholder="Display name"
              />
            </div>
            <div>
              <label class="form-label">Current Password</label>
              <div class="relative">
                <input
                  v-model="admin.current_password"
                  :type="showCurrentPassword ? 'text' : 'password'"
                  class="form-input text-sm md:text-base pr-10"
                  placeholder="Required to set a new password"
                />
                <button
                  type="button"
                  class="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
                  :aria-label="showCurrentPassword ? 'Hide password' : 'Show password'"
                  @click="showCurrentPassword = !showCurrentPassword"
                >
                  <svg v-if="!showCurrentPassword" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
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
            <div>
              <label class="form-label">New Password</label>
              <div class="relative">
                <input
                  v-model="admin.password"
                  :type="showNewPassword ? 'text' : 'password'"
                  class="form-input text-sm md:text-base pr-10"
                  placeholder="Leave blank to keep current"
                />
                <button
                  type="button"
                  class="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
                  :aria-label="showNewPassword ? 'Hide password' : 'Show password'"
                  @click="showNewPassword = !showNewPassword"
                >
                  <svg v-if="!showNewPassword" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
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
          </div>
        </div>
      </div>
    </div>

    <!-- SCHOOL ANNOUNCEMENTS (admin only) -->
    <div v-if="isAdmin" id="announcements" class="card card-shadow p-4 md:p-6">
      <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-3 mb-4 border-b border-gray-100">
        <div>
          <h3 class="text-sm font-bold text-gray-800 flex items-center gap-2">
            <MegaphoneIcon class="w-4 h-4 text-indigo-600" />
            School Announcements
          </h3>
          <p class="text-[11px] md:text-xs text-gray-400 mt-0.5">
            Published items appear in the landing page banner and in the “Latest from our school” section.
          </p>
        </div>
        <button
          type="button"
          class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 md:text-sm"
          @click="startNewAnnouncement"
        >
          <PlusIcon class="w-4 h-4" />
          New announcement
        </button>
      </div>

      <div
        v-if="announcementError"
        class="mb-4 flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700"
      >
        <i class="fas fa-triangle-exclamation mt-0.5"></i>
        <span class="flex-1">{{ announcementError }}</span>
        <button type="button" class="text-rose-500 hover:text-rose-700" @click="announcementError = ''">
          <XMarkIcon class="w-4 h-4" />
        </button>
      </div>

      <!-- FORM -->
      <form
        v-if="announcementFormOpen"
        class="mb-5 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3 md:p-4"
        @submit.prevent="submitAnnouncement"
      >
        <div class="flex items-center justify-between gap-3 mb-3">
          <p class="text-xs md:text-sm font-bold text-gray-800">
            {{ editingAnnouncementId ? 'Edit announcement' : 'New announcement' }}
          </p>
          <button
            type="button"
            class="rounded-lg p-1.5 text-gray-400 transition hover:bg-white hover:text-gray-700"
            @click="cancelAnnouncementForm"
          >
            <XMarkIcon class="w-4 h-4" />
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
          <div class="md:col-span-2">
            <label class="form-label">Title</label>
            <input
              v-model="announcementForm.title"
              type="text"
              class="form-input text-sm md:text-base"
              placeholder="e.g. Parent-teacher meeting on Friday"
              maxlength="200"
            />
          </div>

          <div class="md:col-span-2">
            <label class="form-label">Message</label>
            <textarea
              v-model="announcementForm.message"
              rows="3"
              class="form-input text-sm md:text-base resize-none"
              placeholder="Add the details families need to know."
            />
          </div>

          <div>
            <label class="form-label">Type</label>
            <select v-model="announcementForm.type" class="form-input text-sm md:text-base">
              <option v-for="option in announcementTypes" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </div>

          <div>
            <label class="form-label">Link label (optional)</label>
            <input
              v-model="announcementForm.link_label"
              type="text"
              class="form-input text-sm md:text-base"
              placeholder="Read more"
              maxlength="120"
            />
          </div>

          <div>
            <label class="form-label">Start showing (optional)</label>
            <input
              v-model="announcementForm.starts_at"
              type="datetime-local"
              class="form-input text-sm md:text-base"
            />
          </div>

          <div>
            <label class="form-label">Stop showing (optional)</label>
            <input
              v-model="announcementForm.ends_at"
              type="datetime-local"
              class="form-input text-sm md:text-base"
            />
          </div>

          <div class="md:col-span-2">
            <label class="form-label">Link URL (optional)</label>
            <input
              v-model="announcementForm.link_url"
              type="text"
              class="form-input text-sm md:text-base"
              placeholder="https://example.com or /#admissions"
              maxlength="500"
            />
          </div>

          <div class="md:col-span-2 flex flex-wrap items-center gap-4">
            <label class="inline-flex items-center gap-2 text-xs md:text-sm font-semibold text-gray-700">
              <input v-model="announcementForm.is_published" type="checkbox" class="h-4 w-4 rounded accent-indigo-600" />
              Published
            </label>
            <label class="inline-flex items-center gap-2 text-xs md:text-sm font-semibold text-gray-700">
              <input v-model="announcementForm.is_pinned" type="checkbox" class="h-4 w-4 rounded accent-indigo-600" />
              Pin to top
            </label>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            class="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-gray-600 ring-1 ring-inset ring-gray-200 transition hover:bg-gray-50 md:text-sm"
            @click="cancelAnnouncementForm"
          >
            Cancel
          </button>
          <button
            type="submit"
            class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60 md:text-sm"
            :disabled="announcementSaving"
          >
            <span v-if="announcementSaving" class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            <CheckIcon v-else class="w-4 h-4" />
            {{ announcementSaving ? 'Saving...' : editingAnnouncementId ? 'Save changes' : 'Publish announcement' }}
          </button>
        </div>
      </form>

      <!-- LOADING -->
      <div v-if="announcementLoading" class="flex items-center gap-2 py-6 justify-center text-sm text-gray-500">
        <div class="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        Loading announcements...
      </div>

      <!-- EMPTY -->
      <div
        v-else-if="!announcements.length"
        class="rounded-2xl border border-dashed border-gray-200 p-6 text-center"
      >
        <MegaphoneIcon class="w-8 h-8 text-gray-300 mx-auto" />
        <p class="mt-2 text-sm font-semibold text-gray-700">No announcements yet</p>
        <p class="text-xs text-gray-400 mt-0.5">Create one to show it on the landing page.</p>
      </div>

      <!-- LIST -->
      <div v-else class="space-y-2.5">
        <div
          v-for="item in announcements"
          :key="item.id"
          class="rounded-2xl border border-gray-100 p-3 md:p-4 transition hover:border-indigo-100 hover:bg-indigo-50/30"
        >
          <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <span
                  class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                  :class="announcementStatus(item).classes"
                >
                  {{ announcementStatus(item).label }}
                </span>
                <span
                  v-if="item.is_pinned"
                  class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700"
                >
                  <i class="fas fa-thumbtack"></i>
                  Pinned
                </span>
                <span class="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  {{ typeLabel(item.type) }}
                </span>
              </div>
              <p class="mt-1.5 text-sm font-bold text-gray-900 break-words">{{ item.title }}</p>
              <p v-if="item.message" class="mt-0.5 text-xs text-gray-500 line-clamp-2 break-words">
                {{ item.message }}
              </p>
              <p class="mt-1.5 text-[11px] text-gray-400">
                <span v-if="item.starts_at">Starts {{ formatAnnouncementDate(item.starts_at) }}</span>
                <span v-if="item.starts_at && item.ends_at"> · </span>
                <span v-if="item.ends_at">Ends {{ formatAnnouncementDate(item.ends_at) }}</span>
                <span v-if="!item.starts_at && !item.ends_at">No schedule</span>
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 sm:flex-shrink-0">
              <button
                type="button"
                class="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition"
                :class="item.is_published
                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'"
                @click="toggleAnnouncement(item, 'is_published')"
              >
                {{ item.is_published ? 'Unpublish' : 'Publish' }}
              </button>
              <button
                type="button"
                class="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition"
                :class="item.is_pinned
                  ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'"
                @click="toggleAnnouncement(item, 'is_pinned')"
              >
                {{ item.is_pinned ? 'Unpin' : 'Pin' }}
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
                @click="editAnnouncement(item)"
              >
                <PencilSquareIcon class="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-100"
                @click="deleteAnnouncement(item)"
              >
                <TrashIcon class="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MAINTENANCE MODE (admin only) -->
    <div v-if="isAdmin" id="maintenance" class="card card-shadow p-4 md:p-6">
      <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-3 mb-4 border-b border-gray-100">
        <div>
          <h3 class="text-sm font-bold text-gray-800 flex items-center gap-2">
            <WrenchIcon class="w-4 h-4 text-amber-600" />
            {{ t('maintenance.cardTitle') }}
          </h3>
          <p class="text-[11px] md:text-xs text-gray-400 mt-0.5">
            {{ t('maintenance.cardDesc') }}
          </p>
        </div>
        <span
          class="self-start px-2.5 py-1 rounded-full text-[11px] font-bold"
          :class="maintenance.enabled
            ? 'bg-amber-100 text-amber-700'
            : 'bg-emerald-100 text-emerald-700'"
        >
          {{ maintenance.enabled ? t('maintenance.statusOn') : t('maintenance.statusOff') }}
        </span>
      </div>

      <div class="space-y-4">
        <div
          v-if="maintenance.envForced"
          class="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] md:text-xs text-amber-800 leading-relaxed"
        >
          {{ t('maintenance.envForced') }}
        </div>

        <label class="flex items-start gap-3 cursor-pointer">
          <input
            v-model="maintenance.enabled"
            type="checkbox"
            class="mt-0.5 w-4 h-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
          />
          <span class="text-sm font-semibold text-gray-700">
            {{ t('maintenance.enableLabel') }}
          </span>
        </label>

        <div>
          <label class="block text-xs font-semibold text-gray-600 mb-1.5">
            {{ t('maintenance.messageLabel') }}
          </label>
          <textarea
            v-model="maintenance.message"
            rows="2"
            class="form-input text-sm w-full"
            :placeholder="t('maintenance.message')"
          ></textarea>
        </div>

        <div>
          <label class="block text-xs font-semibold text-gray-600 mb-1.5">
            {{ t('maintenance.untilLabel') }}
          </label>
          <input
            v-model="maintenance.until"
            type="datetime-local"
            class="form-input text-sm w-full"
          />
        </div>

        <div class="flex justify-end pt-1">
          <button
            type="button"
            class="btn-primary btn gap-2 text-sm"
            :disabled="maintenanceSaving"
            @click="saveMaintenance"
          >
            <CheckIcon class="w-4 h-4" />
            {{ maintenanceSaving ? t('maintenance.saving') : t('maintenance.save') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Floating Save Button (optional, appears when scrolling) -->
    <div
      v-if="!saving && !loading"
      class="fixed bottom-4 right-4 z-40 md:hidden"
    >
      <button
        @click="saveSettings"
        class="bg-indigo-600 text-white p-3 rounded-full shadow-lg hover:bg-indigo-700 transition"
      >
        <CheckIcon class="w-5 h-5" />
      </button>
    </div>

    <ActionDialog
      v-bind="actionDialog"
      @confirm="confirmAction"
      @cancel="closeActionDialog"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import {
  CheckIcon,
  MegaphoneIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  WrenchIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

import ActionDialog from '../components/ActionDialog.vue'
import { useActionDialog } from '../composables/useActionDialog'
import api, { getApiErrorMessage } from '../services/api'
import { changePassword } from '../services/authService'
import attendanceAPI from '../services/attendanceService'
import {
  createAnnouncement,
  getAdminAnnouncements,
  removeAnnouncement,
  updateAnnouncement,
} from '../services/announcementService'
import {
  getMaintenanceStatus,
  updateMaintenanceStatus,
} from '../services/maintenanceService'
import {
  getToken,
  getUser,
  getUserDisplayName,
  getUserInitials,
  setAuth,
} from '../utils/auth'
import { isAdmin as hasAdminAccess } from '../utils/permissions'
import { t } from '../i18n'

const {
  actionDialog,
  askAction,
  notifySuccess,
  notifyError,
  confirmAction,
  closeActionDialog,
} = useActionDialog()

// ======================
// STATE
// ======================

const loading = ref(false)
const saving = ref(false)

// ======================
// SCHOOL
// ======================

const school = ref({
  school_name: '',
  school_motto: '',
  principal: '',
  email: '',
  phone: '',
  address: '',
  academic_year: '',
  semester: '',
  grading_scale: '',
  semester_start: '',
  semester_end: '',
  timezone: 'Asia/Phnom_Penh',
  late_after: '09:00',
  attendance_open: '06:00',
  attendance_close: '18:00',
})

// The GET response includes server-managed fields (id, created_at, updated_at)
// that the PATCH DTO does not accept. Only send the editable columns back.
const EDITABLE_SETTING_FIELDS = Object.keys(school.value)

// Common IANA zones offered as suggestions; any valid zone can be typed.
const commonTimezones = [
  'Asia/Phnom_Penh',
  'Asia/Bangkok',
  'Asia/Ho_Chi_Minh',
  'Asia/Singapore',
  'Asia/Kuala_Lumpur',
  'Asia/Jakarta',
  'Asia/Manila',
  'Asia/Yangon',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Australia/Sydney',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'UTC',
]

const formatTime12h = (value) => attendanceAPI.formatTime12h(value)

// ======================
// ADMIN
// ======================

const currentUser = getUser()
const isAdmin = hasAdminAccess(currentUser)

const admin = ref({
  display_name: getUserDisplayName(currentUser),
  email: currentUser?.email || '',
  current_password: '',
  password: '',
})

const adminInitials = computed(() => getUserInitials(currentUser))
const showCurrentPassword = ref(false)
const showNewPassword = ref(false)

// ======================
// MAINTENANCE (admin only)
// ======================

const maintenance = reactive({
  enabled: false,
  message: '',
  until: '',
  envForced: false,
})
const maintenanceSaving = ref(false)

// ======================
// NOTIFICATIONS
// ======================

const notifications = ref([
  {
    key: 'email',
    label: 'Email Notifications',
    desc: 'Send reports and alerts via email',
    on: true,
  },
  {
    key: 'sms',
    label: 'SMS Alerts',
    desc: 'Send critical alerts via SMS',
    on: false,
  },
  {
    key: 'grade',
    label: 'Grade Published Alerts',
    desc: 'Notify students when grades are posted',
    on: true,
  },
])

// ======================
// PREFERENCES
// ======================

const preferences = ref([
  {
    key: '2fa',
    label: 'Two-Factor Authentication',
    desc: 'Require 2FA for admin logins',
    on: true,
  },
  {
    key: 'archive',
    label: 'Auto Archive Students',
    desc: 'Archive graduated students automatically',
    on: false,
  },
])

// ======================
// FETCH SETTINGS
// ======================

const fetchSettings = async () => {
  try {
    loading.value = true
    const response = await api.get('/settings/1')
    school.value = { ...school.value, ...response.data }
  } catch (error) {
    console.error('Settings Error:', error)
    alert(getApiErrorMessage(error, 'Failed to load settings'))
  } finally {
    loading.value = false
  }
}

// ======================
// MAINTENANCE
// ======================

const fetchMaintenanceStatus = async () => {
  try {
    const status = await getMaintenanceStatus()
    maintenance.enabled = Boolean(status.enabled)
    maintenance.message = status.message || ''
    maintenance.until = status.until
      ? new Date(status.until).toISOString().slice(0, 16)
      : ''
    maintenance.envForced = Boolean(status.envForced)
  } catch (error) {
    console.error('Maintenance status error:', error)
  }
}

const saveMaintenance = () => {
  askAction({
    title: t('maintenance.cardTitle'),
    message: t('maintenance.confirmMessage'),
    confirmText: t('common.save'),
    onConfirm: async () => {
      try {
        maintenanceSaving.value = true

        let until = null
        if (maintenance.until) {
          const parsed = new Date(maintenance.until)
          until = Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
        }

        await updateMaintenanceStatus({
          enabled: maintenance.enabled,
          message: maintenance.message,
          until,
        })

        notifySuccess(t('maintenance.updated'), t('common.successTitle'))
        await fetchMaintenanceStatus()
      } catch (error) {
        console.error('Maintenance update error:', error)
        notifyError(
          getApiErrorMessage(error, 'Failed to update maintenance mode'),
          t('common.errorTitle'),
        )
      } finally {
        maintenanceSaving.value = false
      }
    },
  })
}

// ======================
// SAVE SETTINGS
// ======================

const saveSettings = () => {
  if (admin.value.password && !admin.value.current_password) {
    alert('Enter your current password before setting a new one.')
    return
  }

  askAction({
    title: t('common.updateTitle'),
    message: 'Save your settings changes?',
    confirmText: t('common.save'),
    onConfirm: async () => {
      try {
        saving.value = true

        // School settings are admin-only; head teachers can still save their profile.
        if (isAdmin) {
          const settingsPayload = Object.fromEntries(
            Object.entries(school.value).filter(([key]) =>
              EDITABLE_SETTING_FIELDS.includes(key),
            ),
          )
          await api.patch('/settings/1', settingsPayload)
        }

        // Persist an updated display name on the signed-in user.
        if (
          admin.value.display_name &&
          admin.value.display_name !== getUserDisplayName(currentUser) &&
          currentUser?.id
        ) {
          const { data } = await api.patch('/users/me', {
            full_name: admin.value.display_name,
          })

          setAuth({
            token: getToken(),
            user: {
              ...getUser(),
              ...data,
              name: data.full_name || data.username,
            },
          })
        }

        if (admin.value.password) {
          await changePassword({
            current_password: admin.value.current_password,
            new_password: admin.value.password,
          })
          admin.value.current_password = ''
          admin.value.password = ''
        }

        await fetchSettings()
        notifySuccess(t('common.savedMessage'), t('common.successTitle'))
      } catch (error) {
        console.error('Save Error:', error)
        notifyError(getApiErrorMessage(error, 'Failed to save settings'), t('common.errorTitle'))
      } finally {
        saving.value = false
      }
    },
  })
}

// ======================
// ANNOUNCEMENTS
// ======================

const announcementTypes = [
  { value: 'info', label: 'Information' },
  { value: 'vacation', label: 'Vacation' },
  { value: 'rest_day', label: 'Rest Day' },
  { value: 'event', label: 'Joining Event' },
]

const emptyAnnouncementForm = () => ({
  title: '',
  message: '',
  type: 'info',
  is_published: true,
  is_pinned: false,
  starts_at: '',
  ends_at: '',
  link_label: '',
  link_url: '',
})

const announcements = ref([])
const announcementLoading = ref(false)
const announcementSaving = ref(false)
const announcementError = ref('')
const announcementFormOpen = ref(false)
const announcementForm = ref(emptyAnnouncementForm())
const editingAnnouncementId = ref(null)

const pad = (value) => String(value).padStart(2, '0')

// Convert a server ISO timestamp into the local value a datetime-local input
// expects (YYYY-MM-DDTHH:mm).
const toLocalInput = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

// datetime-local values are local time, so convert them to a real ISO instant
// before sending them to the API.
const toIso = (value) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

const formatAnnouncementDate = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

const announcementStatus = (item) => {
  const now = Date.now()
  const starts = item.starts_at ? new Date(item.starts_at).getTime() : null
  const ends = item.ends_at ? new Date(item.ends_at).getTime() : null

  if (!item.is_published) {
    return { label: 'Draft', classes: 'bg-gray-100 text-gray-600' }
  }
  if (ends !== null && !Number.isNaN(ends) && ends < now) {
    return { label: 'Expired', classes: 'bg-gray-100 text-gray-500' }
  }
  if (starts !== null && !Number.isNaN(starts) && starts > now) {
    return { label: 'Scheduled', classes: 'bg-sky-50 text-sky-700' }
  }
  return { label: 'Live', classes: 'bg-emerald-50 text-emerald-700' }
}

const legacyTypeMap = {
  success: 'Information',
  warning: 'Information',
  urgent: 'Information',
}

const typeLabel = (value) =>
  announcementTypes.find((option) => option.value === value)?.label ||
  legacyTypeMap[value] ||
  'Information'

const fetchAnnouncements = async () => {
  announcementLoading.value = true
  announcementError.value = ''

  try {
    const { data } = await getAdminAnnouncements()
    announcements.value = Array.isArray(data) ? data : []
  } catch (error) {
    console.error('Announcements Error:', error)
    announcementError.value = getApiErrorMessage(error, 'Failed to load announcements')
  } finally {
    announcementLoading.value = false
  }
}

const startNewAnnouncement = () => {
  editingAnnouncementId.value = null
  announcementForm.value = emptyAnnouncementForm()
  announcementFormOpen.value = true
  announcementError.value = ''
}

const cancelAnnouncementForm = () => {
  announcementFormOpen.value = false
  editingAnnouncementId.value = null
  announcementForm.value = emptyAnnouncementForm()
}

const editAnnouncement = (item) => {
  editingAnnouncementId.value = item.id
  const normalizedType = announcementTypes.some((option) => option.value === item.type)
    ? item.type
    : 'info'

  announcementForm.value = {
    title: item.title || '',
    message: item.message || '',
    type: normalizedType,
    is_published: !!item.is_published,
    is_pinned: !!item.is_pinned,
    starts_at: toLocalInput(item.starts_at),
    ends_at: toLocalInput(item.ends_at),
    link_label: item.link_label || '',
    link_url: item.link_url || '',
  }
  announcementFormOpen.value = true
  announcementError.value = ''
}

const submitAnnouncement = async () => {
  announcementError.value = ''
  const form = announcementForm.value
  const title = form.title.trim()

  if (!title) {
    announcementError.value = 'An announcement title is required.'
    return
  }

  const startsAt = toIso(form.starts_at)
  const endsAt = toIso(form.ends_at)

  if (form.starts_at && !startsAt) {
    announcementError.value = 'The start time is not a valid date.'
    return
  }
  if (form.ends_at && !endsAt) {
    announcementError.value = 'The end time is not a valid date.'
    return
  }
  if (startsAt && endsAt && new Date(startsAt) > new Date(endsAt)) {
    announcementError.value = 'The end time must be after the start time.'
    return
  }

  const payload = {
    title,
    message: form.message.trim(),
    type: form.type,
    is_published: !!form.is_published,
    is_pinned: !!form.is_pinned,
    starts_at: startsAt,
    ends_at: endsAt,
    link_label: form.link_label.trim(),
    link_url: form.link_url.trim(),
  }

  const isEditing = Boolean(editingAnnouncementId.value)
  const savedId = editingAnnouncementId.value

  const performSave = async () => {
    announcementSaving.value = true

    try {
      if (isEditing) {
        await updateAnnouncement(savedId, payload)
      } else {
        await createAnnouncement(payload)
      }

      cancelAnnouncementForm()
      await fetchAnnouncements()
      notifySuccess(
        isEditing
          ? t('common.updatedMessage', { name: title })
          : t('common.createdMessage', { name: title }),
        t('common.successTitle'),
      )
    } catch (error) {
      console.error('Save Announcement Error:', error)
      announcementError.value = getApiErrorMessage(error, 'Failed to save the announcement')
      notifyError(announcementError.value, t('common.errorTitle'))
    } finally {
      announcementSaving.value = false
    }
  }

  if (isEditing) {
    askAction({
      title: t('common.updateTitle'),
      message: t('common.updateMessage', { name: title }),
      confirmText: t('common.save'),
      onConfirm: performSave,
    })
  } else {
    await performSave()
  }
}

const toggleAnnouncement = (item, field) => {
  announcementError.value = ''

  askAction({
    title: t('common.updateTitle'),
    message: `Update “${item.title}”?`,
    confirmText: t('common.save'),
    onConfirm: async () => {
      try {
        await updateAnnouncement(item.id, { [field]: !item[field] })
        await fetchAnnouncements()
        notifySuccess(
          t('common.updatedMessage', { name: item.title }),
          t('common.successTitle'),
        )
      } catch (error) {
        console.error('Update Announcement Error:', error)
        announcementError.value = getApiErrorMessage(error, 'Failed to update the announcement')
        notifyError(announcementError.value, t('common.errorTitle'))
      }
    },
  })
}

const deleteAnnouncement = (item) => {
  askAction({
    title: 'Delete announcement',
    message: `Delete the announcement “${item.title}”? This cannot be undone.`,
    variant: 'danger',
    confirmText: 'Delete',
    onConfirm: async () => {
      announcementError.value = ''

      try {
        await removeAnnouncement(item.id)
        if (editingAnnouncementId.value === item.id) {
          cancelAnnouncementForm()
        }
        await fetchAnnouncements()
        notifySuccess(
          t('common.deletedMessage', { name: item.title }),
          t('common.successTitle'),
        )
      } catch (error) {
        console.error('Delete Announcement Error:', error)
        announcementError.value = getApiErrorMessage(error, 'Failed to delete the announcement')
        notifyError(announcementError.value, t('common.errorTitle'))
      }
    },
  })
}

// ======================
// MOUNT
// ======================

onMounted(() => {
  fetchSettings()

  // Admin-only lists and controls are also protected on the server.
  if (isAdmin) {
    fetchAnnouncements()
    fetchMaintenanceStatus()
  }
})
</script>

<style scoped>
/* Custom breakpoint for extra small screens (480px) */
@media (min-width: 480px) {
  .xs\:inline {
    display: inline;
  }
  .xs\:hidden {
    display: none;
  }
  .xs\:flex-row {
    flex-direction: row;
  }
  .xs\:items-center {
    align-items: center;
  }
}

.btn-primary {
  background-color: #4f46e5;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 0.75rem;
  font-weight: 600;
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.btn-primary:hover:not(:disabled) {
  background-color: #4338ca;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.form-label {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 0.25rem;
}

.form-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  transition: all 0.2s;
  font-size: 0.875rem;
}

.form-input:focus {
  outline: none;
  border-color: #4f46e5;
  ring: 2px solid #e0e7ff;
}

textarea.form-input {
  resize: vertical;
  min-height: 80px;
}

.card {
  background-color: white;
  border-radius: 1rem;
}

.card-shadow {
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
}

/* Animation for loading spinner */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.animate-spin {
  animation: spin 0.8s linear infinite;
}
</style>
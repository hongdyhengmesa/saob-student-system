import { getUser } from './auth'

/** Keep in sync with `RoleId` in the API's `users/entities/user.entity.ts`. */
export const ROLE_IDS = Object.freeze({
  ADMIN: 1,
  TEACHER: 2,
  STAFF: 3,
  HEAD_TEACHER: 4,
  STUDENT: 5,
})

const ROLE_NAMES = {
  admin: ROLE_IDS.ADMIN,
  teacher: ROLE_IDS.TEACHER,
  staff: ROLE_IDS.STAFF,
  head_teacher: ROLE_IDS.HEAD_TEACHER,
  student: ROLE_IDS.STUDENT,
}

/**
 * Read the role id from the stored user. Older sessions may only carry the
 * role name, so the name is used as a fallback.
 */
export function getRoleId(user = getUser()) {
  if (!user) return null

  if (user.role_id !== undefined && user.role_id !== null) {
    const id = Number(user.role_id)
    return Number.isNaN(id) ? null : id
  }

  return ROLE_NAMES[user.role] ?? null
}

export const isAdmin = (user) => getRoleId(user) === ROLE_IDS.ADMIN

export const isHeadTeacher = (user) =>
  getRoleId(user) === ROLE_IDS.HEAD_TEACHER

export const isStudent = (user) => getRoleId(user) === ROLE_IDS.STUDENT

/** Admins and head teachers may create/update/delete academic records. */
export const canManageAcademic = (user) =>
  [ROLE_IDS.ADMIN, ROLE_IDS.HEAD_TEACHER].includes(getRoleId(user))

/** Only admins may manage accounts and school settings. */
export const canManageUsers = isAdmin

/** Admins, head teachers and teachers can post/manage announcements. */
export const canManageAnnouncements = (user) =>
  [ROLE_IDS.ADMIN, ROLE_IDS.HEAD_TEACHER, ROLE_IDS.TEACHER].includes(
    getRoleId(user),
  )

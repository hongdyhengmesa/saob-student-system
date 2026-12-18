import { t } from '../i18n'

const TOKEN_KEY = 'token'
const USER_KEY = 'user'
const SESSION_KEY = 'educore_auth'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function getUser() {
  const raw = localStorage.getItem(USER_KEY)

  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function setAuth({ token, user }) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  }

  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  }

  // Kept for backwards compatibility with older views/guards.
  sessionStorage.setItem(SESSION_KEY, 'true')
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  sessionStorage.removeItem(SESSION_KEY)
}

function decodeToken(token) {
  try {
    const payload = token.split('.')[1]

    if (!payload) {
      return null
    }

    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      '=',
    )
    const decoded = decodeURIComponent(
      atob(padded)
        .split('')
        .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    )

    return JSON.parse(decoded)
  } catch {
    return null
  }
}

export function isTokenExpired(token = getToken()) {
  if (!token) {
    return true
  }

  const payload = decodeToken(token)

  // Tokens without an `exp` claim are treated as non-expiring.
  if (!payload?.exp) {
    return false
  }

  return payload.exp * 1000 <= Date.now()
}

export function isAuthenticated() {
  const token = getToken()

  if (!token || isTokenExpired(token)) {
    return false
  }

  return Boolean(getUser())
}

export function getUserDisplayName(user = getUser()) {
  if (!user) {
    return 'Administrator'
  }

  return user.name || user.full_name || user.username || user.email || 'Administrator'
}

const ROLE_LABEL_KEYS = {
  admin: 'admin',
  teacher: 'teacher',
  staff: 'staff',
  head_teacher: 'headTeacher',
  student: 'student',
}

const ROLE_IDS_TO_KEYS = {
  1: 'admin',
  2: 'teacher',
  3: 'staff',
  4: 'headTeacher',
  5: 'student',
}

export function getUserRoleLabel(user = getUser()) {
  if (!user) {
    return t('common.administrator')
  }

  const key =
    ROLE_LABEL_KEYS[user.role] || ROLE_IDS_TO_KEYS[Number(user.role_id)]

  if (key) {
    return t(`roles.${key}`)
  }

  return user.role_label || user.role || t('common.administrator')
}

export function getUserInitials(user = getUser()) {
  const name = getUserDisplayName(user)

  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()
}

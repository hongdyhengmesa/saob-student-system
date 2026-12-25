import { ref, watch } from 'vue'
import { issueClassQr } from '../services/attendanceService'
import { getApiErrorMessage } from '../services/api'
import { t } from '../i18n'

// The local gateway advertises only the temporary site origin. Attendance
// tokens never enter the session file. Ignore a stale file after a crash.
async function temporaryOrigin() {
  try {
    const response = await fetch('/qr-session.local', { cache: 'no-store' })
    if (!response.ok) return null
    const { origin, updated } = await response.json()
    if (/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(origin) &&
        Math.abs(Date.now() - updated) < 35000) return origin
  } catch {
    // A tunnel is optional during local development.
  }
  return null
}

export function useClassQr(open, classId, subjectId) {
  const value = ref('')
  const seconds = ref(0)
  const pending = ref(false)
  const error = ref('')
  const origin = new URL(window.location.origin)
  const configured = import.meta.env.VITE_CHECK_IN_ORIGIN
  if (configured) {
    try {
      const target = new URL(configured)
      if (['http:', 'https:'].includes(target.protocol)) origin.href = target.origin
    } catch {
      console.warn('Invalid VITE_CHECK_IN_ORIGIN. Using the current site.')
    }
  }
  const loopback = ['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(origin.hostname)
  const localOnly = ref(loopback)
  let refresh

  watch([open, classId, subjectId], ([visible, lesson, subject], _, cleanup) => {
    value.value = ''
    error.value = ''
    seconds.value = 0
    pending.value = false
    if (!visible || !lesson || !subject) return

    let disposed = false
    let deadline = 0
    refresh = async () => {
      if (disposed || pending.value) return
      pending.value = true
      value.value = ''
      error.value = ''
      seconds.value = 0
      try {
        const temporary = import.meta.env.DEV && !configured ? await temporaryOrigin() : null
        if (disposed) return
        localOnly.value = loopback && !temporary
        const requestedAt = Date.now()
        const { data } = await issueClassQr(lesson, subject)
        if (disposed) return
        const lifetime = Date.parse(data.expiresAt) - Date.parse(data.serverTime)
        if (!data.token || !(lifetime > 0)) throw new Error(t('qr.issueFailed'))
        // Allow for time spent in transit without relying on matching device clocks.
        deadline = requestedAt + lifetime
        seconds.value = Math.ceil((deadline - Date.now()) / 1000)
        // Fragments stay in the browser and out of web server request logs.
        value.value = `${temporary || origin.origin}/c/${lesson}/${subject}#qr=${data.token}`
      } catch (err) {
        if (!disposed) error.value = getApiErrorMessage(err, t('qr.issueFailed'))
      } finally {
        if (!disposed) pending.value = false
      }
    }

    const update = () => {
      if (!value.value) return
      seconds.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      if (!seconds.value) refresh()
    }
    const timer = setInterval(update, 250)
    document.addEventListener('visibilitychange', update)
    cleanup(() => {
      disposed = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    })
    refresh()
  })

  return { value, seconds, pending, error, localOnly, refresh: () => refresh?.() }
}

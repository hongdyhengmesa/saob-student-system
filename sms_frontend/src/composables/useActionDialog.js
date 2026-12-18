import { ref } from 'vue'

/**
 * Shared confirm / result dialog state for admin CRUD actions.
 *
 * Views call `askAction({ ... onConfirm })` before an update or delete. The
 * callback runs only after the user confirms. Callbacks can finish with
 * `notifySuccess(...)` / `notifyError(...)`, which reuses the same dialog to
 * show the result.
 */
export function useActionDialog() {
  const actionDialog = ref({
    show: false,
    variant: 'primary',
    title: '',
    message: '',
    confirmText: '',
    cancelText: '',
    showCancel: true,
    busy: false,
  })

  let pendingAction = null

  const closeActionDialog = () => {
    pendingAction = null
    actionDialog.value = {
      ...actionDialog.value,
      show: false,
      busy: false,
    }
  }

  const askAction = (options) => {
    pendingAction = options.onConfirm || null
    actionDialog.value = {
      show: true,
      variant: options.variant || 'primary',
      title: options.title || '',
      message: options.message || '',
      confirmText: options.confirmText || '',
      cancelText: options.cancelText || '',
      showCancel: true,
      busy: false,
    }
  }

  const notifyResult = (options) => {
    pendingAction = null
    actionDialog.value = {
      show: true,
      variant: options.variant || 'success',
      title: options.title || '',
      message: options.message || '',
      confirmText: options.confirmText || '',
      cancelText: '',
      showCancel: false,
      busy: false,
    }
  }

  const notifySuccess = (message, title = 'Success') => {
    notifyResult({ variant: 'success', title, message })
  }

  const notifyError = (message, title = 'Error') => {
    notifyResult({ variant: 'error', title, message })
  }

  const confirmAction = async () => {
    const action = pendingAction

    // Result dialogs (success / error) have no pending callback. Their single
    // button must still dismiss the dialog instead of doing nothing.
    if (!action) {
      closeActionDialog()
      return
    }

    pendingAction = null
    actionDialog.value = { ...actionDialog.value, busy: true }

    try {
      await action()
    } finally {
      // If the callback did not replace the dialog with a result message,
      // dismiss the confirmation automatically.
      if (actionDialog.value.busy) {
        actionDialog.value = { ...actionDialog.value, show: false, busy: false }
      }
    }
  }

  return {
    actionDialog,
    askAction,
    notifyResult,
    notifySuccess,
    notifyError,
    confirmAction,
    closeActionDialog,
  }
}

const DEFAULT_MESSAGE =
  'The system is temporarily unavailable while we perform maintenance. Please try again shortly.'

export function isMaintenanceEnabled(): boolean {
  return process.env.MAINTENANCE_MODE?.trim().toLowerCase() === 'true'
}

export function getMaintenanceMessage(): string {
  return process.env.MAINTENANCE_MESSAGE?.trim() || DEFAULT_MESSAGE
}

export function getMaintenanceUntil(): string | null {
  return process.env.MAINTENANCE_UNTIL?.trim() || null
}

export function getMaintenanceRetrySeconds(): number {
  const value = Number(process.env.MAINTENANCE_RETRY_SECONDS)
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 300
}

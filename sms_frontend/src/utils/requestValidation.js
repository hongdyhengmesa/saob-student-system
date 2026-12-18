/**
 * Helpers that keep invalid numeric values out of API requests.
 *
 * A `NaN` id in a URL is turned into the string "NaN" by axios. Controllers
 * that use `+id` (classes, subjects, scores) then send that string to Postgres,
 * which fails with: invalid input syntax for type integer: "NaN".
 */

export const toFiniteNumber = (value) => {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

export const toPositiveInteger = (value) => {
  const number = toFiniteNumber(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

export const isValidId = (value) => toPositiveInteger(value) !== null

/**
 * Returns a safe numeric id or throws before the request is built.
 */
export const requireId = (value, label = 'Record') => {
  const id = toPositiveInteger(value)
  if (id === null) {
    console.warn('[requestValidation] rejected invalid id', { label, value })
    throw new Error(`${label} has an invalid id. Please reopen the form and try again.`)
  }
  return id
}

/**
 * Optional numeric fields should become null (not NaN / 0) when left blank.
 */
export const optionalInteger = (value) => {
  const number = toFiniteNumber(value)
  return number === null ? null : Math.trunc(number)
}

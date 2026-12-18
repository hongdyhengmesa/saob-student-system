/**
 * Escape LIKE / ILIKE metacharacters so user input is matched literally.
 *
 * Values are already bound as query parameters (so this is not SQL
 * injection); escaping stops `%` and `_` in a search box from changing the
 * meaning of the pattern or forcing an expensive full-table match.
 */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

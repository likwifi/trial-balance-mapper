/**
 * The selection after clicking an account. With `from`, the account clicked
 * before, everything between the two is added.
 */
export function toggle(
  selected: string[],
  id: string,
  shown: string[],
  from: string | null,
): string[] {
  const start = from === null ? -1 : shown.indexOf(from)
  if (start >= 0) {
    const end = shown.indexOf(id)
    const range = shown.slice(Math.min(start, end), Math.max(start, end) + 1)
    return [...new Set([...selected, ...range])]
  }
  return selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]
}

/**
 * Keeps a leading "IV." or "12." on the same line as the word after it, and
 * lets long pairs like "Gewinnvortrag/Verlustvortrag" break after the slash.
 */
export function breakNicely(label: string): string {
  return label.replace(/^(\w+\.) /, '$1\u00a0').replaceAll('/', '/\u200b')
}

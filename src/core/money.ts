/** Money is held as whole cents, so sums are exact. */
export type Cents = number

/** The decimal sign: `1.234,56` is "comma", `1,234.56` is "point". */
export type NumberFormat = 'comma' | 'point'

/** A cell as it comes out of a CSV or Excel file. */
export type Cell = string | number | null

const PATTERNS: Record<NumberFormat, RegExp> = {
  comma: /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/,
  point: /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/,
}

/** Returns null when the cell is not an amount in the given format. */
export function parseAmount(cell: Cell, format: NumberFormat): Cents | null {
  if (cell === null) return null
  if (typeof cell === 'number') return centsFromNumber(cell)

  let text = cell.replace(/[\s\u00a0\u202f'’]|€|EUR/g, '').replace(/[−–]/g, '-')
  let negative = false
  const wrapped = /^\((.+)\)$/.exec(text)
  if (wrapped?.[1]) {
    negative = true
    text = wrapped[1]
  } else if (text.startsWith('-')) {
    negative = true
    text = text.slice(1)
  } else if (text.endsWith('-')) {
    negative = true
    text = text.slice(0, -1)
  }

  const match = PATTERNS[format].exec(text)
  if (!match?.[1]) return null
  const whole = Number(match[1].replace(/[.,]/g, ''))
  const cents = whole * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  if (!Number.isSafeInteger(cents)) return null
  return negative && cents !== 0 ? -cents : cents
}

function centsFromNumber(value: number): Cents | null {
  const cents = Math.round(value * 100)
  if (!Number.isSafeInteger(cents) || Math.abs(value * 100 - cents) > 0.001) return null
  return cents === 0 ? 0 : cents
}

const formatter = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatCents(cents: Cents): string {
  return formatter.format(cents / 100)
}

/**
 * Decides the format from all amounts together. With at most two decimals, a
 * cell either fits one format only or means the same in both.
 */
export function detectNumberFormat(cells: Cell[]): NumberFormat {
  let comma = 0
  let point = 0
  for (const cell of cells) {
    if (typeof cell !== 'string') continue
    const fitsComma = parseAmount(cell, 'comma') !== null
    const fitsPoint = parseAmount(cell, 'point') !== null
    if (fitsComma && !fitsPoint) comma++
    if (fitsPoint && !fitsComma) point++
  }
  return point > comma ? 'point' : 'comma'
}

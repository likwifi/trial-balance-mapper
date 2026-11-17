import { describe, expect, test } from 'vitest'
import { formatCents, parseAmount } from '../src/core/money'

describe('parseAmount', () => {
  test.each([
    ['1.234,56', 'comma', 123456],
    ['1,234.56', 'point', 123456],
    ['1234,5', 'comma', 123450],
    ['12.000', 'comma', 1200000],
    ['-15,00', 'comma', -1500],
    ['15,00-', 'comma', -1500],
    ['(15.00)', 'point', -1500],
    ['−15,00', 'comma', -1500],
    ['€ 1.000,00', 'comma', 100000],
    ['1 234,56 EUR', 'comma', 123456],
    ["1'234.56", 'point', 123456],
  ] as const)('reads %s with a decimal %s', (text, format, cents) => {
    expect(parseAmount(text, format)).toBe(cents)
  })

  test.each(['', 'abc', '1,234.56', '1.23,45', '1,234', '--5', '(5', '12.34.567'])(
    'refuses %j instead of guessing',
    (text) => {
      expect(parseAmount(text, 'comma')).toBeNull()
    },
  )

  test('reads numbers from Excel despite floating-point noise', () => {
    expect(parseAmount(0.1 + 0.2, 'comma')).toBe(30)
    expect(parseAmount(1190.0000000002, 'point')).toBe(119000)
  })

  test('refuses numbers with fractions of a cent', () => {
    expect(parseAmount(1.234, 'comma')).toBeNull()
  })

  test('never returns negative zero', () => {
    expect(Object.is(parseAmount('-0,00', 'comma'), 0)).toBe(true)
  })
})

test('formats cents with grouping and a minus sign', () => {
  expect(formatCents(123456789)).toBe('1,234,567.89')
  expect(formatCents(-5)).toBe('-0.05')
  expect(formatCents(0)).toBe('0.00')
})

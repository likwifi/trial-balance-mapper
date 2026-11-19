import { expect, test } from 'vitest'
import { detectNumberFormat } from '../src/core/money'

test('one decisive cell settles the whole column', () => {
  expect(detectNumberFormat(['100', '20', '1.234,56'])).toBe('comma')
  expect(detectNumberFormat(['100', '20', '1,234.56'])).toBe('point')
})

test('a thousands separator on its own is enough', () => {
  expect(detectNumberFormat(['12.000'])).toBe('comma')
  expect(detectNumberFormat(['12,000'])).toBe('point')
})

test('a stray cell does not outvote the rest', () => {
  expect(detectNumberFormat(['1,50', '2,50', '3.50'])).toBe('comma')
})

test('text and numeric cells say nothing about the format', () => {
  expect(detectNumberFormat(['Total', 1.5, null, '7.25'])).toBe('point')
})

test('without evidence the choice makes no difference', () => {
  expect(detectNumberFormat(['100', null])).toBe('comma')
})

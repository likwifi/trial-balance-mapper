import { expect, test } from 'vitest'
import { formatBalance } from '../src/renderer/src/format'

test('balances name their side instead of using a sign', () => {
  expect(formatBalance(123456)).toBe('1,234.56 Dr')
  expect(formatBalance(-123456)).toBe('1,234.56 Cr')
  expect(formatBalance(0)).toBe('0.00')
})

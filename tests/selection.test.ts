import { expect, test } from 'vitest'
import { toggle } from '../src/renderer/src/selection'

const shown = ['a', 'b', 'c', 'd']

test('a click adds an account or takes it away', () => {
  expect(toggle([], 'b', shown, null)).toEqual(['b'])
  expect(toggle(['b', 'c'], 'b', shown, null)).toEqual(['c'])
})

test('with shift, everything since the last click is added', () => {
  expect(toggle(['b'], 'd', shown, 'b')).toEqual(['b', 'c', 'd'])
  expect(toggle(['d'], 'b', shown, 'd')).toEqual(['d', 'b', 'c'])
})

test('shift works like a plain click when the last account is no longer shown', () => {
  expect(toggle([], 'c', shown, 'gone')).toEqual(['c'])
})

import { describe, expect, test } from 'vitest'
import { allLines, templates } from '../src/core/templates'

describe.each(templates)('$name', (template) => {
  test('has a unique id for every line', () => {
    const ids = allLines(template).map((line) => line.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test('carries the profit into one of its equity groups', () => {
    expect(template.funding.map((group) => group.id)).toContain(template.profitGroup)
  })

  test('ends the profit and loss statement with a total', () => {
    expect(template.income.at(-1)?.kind).toBe('total')
  })
})

test('offers a German and an international layout', () => {
  expect(templates.map((template) => template.id)).toEqual(['hgb', 'general'])
})

import { readFile } from 'node:fs/promises'
import { expect, test } from 'vitest'
import { describeChecks } from '../src/core/checks'
import { guessColumns } from '../src/core/columns'
import { applyMapping } from '../src/core/savedMapping'
import { buildStatements, type Mapping } from '../src/core/statements'
import { detectChart, suggestLines } from '../src/core/suggest'
import { findTemplate, type Template } from '../src/core/templates'
import { readTrialBalance } from '../src/core/trialBalance'
import { loadFile } from '../src/main/load'
import { parseMapping } from '../src/main/mappingFile'

const sample = (name: string) => readFile(new URL(`../samples/${name}`, import.meta.url))

async function open(name: string) {
  const [sheet] = await loadFile(name, await sample(name))
  const rows = sheet?.rows ?? []
  return readTrialBalance(rows, guessColumns(rows))
}

test.each([
  ['susa_2025.csv', 'hgb', 'skr04', { '8100': 'receivables' }],
  ['trial_balance.xlsx', 'general', null, { '1999': 'otherAssets' }],
])('%s needs one decision and then balances', async (name, templateId, chart, decision) => {
  const template = findTemplate(templateId) as Template
  const { accounts, skipped } = await open(name)
  expect(detectChart(template, accounts)).toBe(chart)

  const suggested = suggestLines(template, chart, accounts)
  const before = buildStatements(template, accounts, suggested)
  expect(before.unassigned.map((account) => account.id)).toEqual(Object.keys(decision))
  expect(before.difference.trialBalance).toBe(0)

  const mapping: Mapping = { ...suggested, ...(decision as Mapping) }
  const after = buildStatements(template, accounts, mapping)
  expect(describeChecks(after, skipped).done).toBe(true)
  expect(after.unusual).toEqual([])
})

test('the mapping of the year before fits, apart from what changed', async () => {
  const saved = parseMapping((await sample('susa_2024_mapping.json')).toString('utf8'))
  const { mapping, renamed, gone } = applyMapping(saved, (await open('susa_2025.csv')).accounts)
  expect(Object.keys(mapping).length).toBeGreaterThan(30)
  expect(renamed).toHaveLength(1)
  expect(gone).toHaveLength(1)
})

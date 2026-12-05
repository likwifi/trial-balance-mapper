import { z } from 'zod'
import type { SavedMapping } from '../core/savedMapping'
import { allLines, findTemplate } from '../core/templates'
import { FileProblem } from './problem'

const header = z.object({ format: z.literal('trial-balance-mapping'), version: z.number() })

const schema = header.extend({
  version: z.literal(1),
  template: z.string(),
  accounts: z.array(z.object({ number: z.string(), name: z.string(), line: z.string() })),
})

export function serialiseMapping(mapping: SavedMapping): string {
  return `${JSON.stringify(mapping, null, 2)}\n`
}

export function parseMapping(text: string): SavedMapping {
  const content = parseJson(text)
  const start = header.safeParse(content)
  if (!start.success) throw new FileProblem('This file is not a mapping saved by this program.')
  if (start.data.version > 1) {
    throw new FileProblem('This mapping was saved by a newer version of the program.')
  }
  const result = schema.safeParse(content)
  if (!result.success) throw new FileProblem('This mapping file is damaged.')

  const template = findTemplate(result.data.template)
  if (!template) throw new FileProblem('This mapping uses a statement layout that does not exist.')
  const lines = new Set(allLines(template).map((line) => line.id))
  const unknown = result.data.accounts.find((account) => !lines.has(account.line))
  if (unknown) {
    throw new FileProblem(`This mapping uses a line "${unknown.line}" that does not exist.`)
  }
  return result.data
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

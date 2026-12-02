import { general } from './general'
import { hgb } from './hgb'
import type { Line, Template } from './types'

export type * from './types'

export const templates: Template[] = [hgb, general]

export function findTemplate(id: string): Template | undefined {
  return templates.find((template) => template.id === id)
}

/** All lines an account can be assigned to. */
export function allLines(template: Template): Line[] {
  return [
    ...template.assets.flatMap((group) => group.lines),
    ...template.funding.flatMap((group) => group.lines),
    ...template.income.flatMap((item) => (item.kind === 'line' ? [item.line] : [])),
  ]
}

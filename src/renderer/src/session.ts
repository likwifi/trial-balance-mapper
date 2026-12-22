import { create } from 'zustand'
import type { Sheet } from '../../core/bridge'
import { type ColumnChoice, detectFormat, guessColumns } from '../../core/columns'
import { applyMapping, type RenamedAccount, type SavedMapping } from '../../core/savedMapping'
import type { Mapping } from '../../core/statements'
import { detectChart } from '../../core/suggest'
import { findTemplate, templates } from '../../core/templates'
import { readTrialBalance, type TrialBalance } from '../../core/trialBalance'

/** One mapping per statement layout, so switching back and forth loses nothing. */
type Mappings = Record<string, Mapping>

/** The mappings before or after a change, and the layout it was made in. */
interface Step {
  template: string
  mappings: Mappings
}

interface SessionData {
  file: { name: string; sheets: Sheet[] } | null
  sheet: number
  columns: ColumnChoice | null
  /** Null until the columns are confirmed. */
  trialBalance: TrialBalance | null
  template: string
  chart: string | null
  mappings: Mappings
  past: Step[]
  future: Step[]
  saved: Mappings
  selected: string[]
  renamed: RenamedAccount[]
  notice: { kind: 'info' | 'error'; text: string } | null
}

interface Session extends SessionData {
  openFile(name: string, sheets: Sheet[]): void
  chooseSheet(sheet: number): void
  changeColumns(change: Partial<ColumnChoice>): void
  confirmImport(): void
  closeFile(): void
  chooseTemplate(template: string): void
  chooseChart(chart: string | null): void
  select(ids: string[]): void
  assign(ids: string[], line: string | null): void
  accept(suggestions: Mapping): void
  undo(): void
  redo(): void
  applySaved(saved: SavedMapping): void
  markSaved(template: string, mapping: Mapping): void
  tell(kind: 'info' | 'error', text: string): void
  dismissNotice(): void
}

const DEFAULT_TEMPLATE = templates[0]?.id ?? ''

const empty: SessionData = {
  file: null,
  sheet: 0,
  columns: null,
  trialBalance: null,
  template: DEFAULT_TEMPLATE,
  chart: null,
  mappings: {},
  past: [],
  future: [],
  saved: {},
  selected: [],
  renamed: [],
  notice: null,
}

const NOTHING: Mapping = {}

export const currentMapping = (state: SessionData): Mapping =>
  state.mappings[state.template] ?? NOTHING

export const hasUnsavedWork = (state: SessionData): boolean =>
  Object.entries(state.mappings).some(
    ([template, mapping]) => Object.keys(mapping).length > 0 && mapping !== state.saved[template],
  )

export const useSession = create<Session>((set, get) => {
  /** Replaces the current mapping as one step that can be undone. */
  const change = (mapping: Mapping, extra: Partial<SessionData> = {}) =>
    set((state) => {
      const template = extra.template ?? state.template
      return {
        mappings: { ...state.mappings, [template]: mapping },
        past: [...state.past, { template, mappings: state.mappings }],
        future: [],
        selected: [],
        ...extra,
      }
    })

  /** Shows the layout in which the step was made, so the effect is visible. */
  const goTo = (state: Session, step: Step): Partial<SessionData> => ({
    mappings: step.mappings,
    template: step.template,
    chart:
      step.template === state.template ? state.chart : chartFor(step.template, state.trialBalance),
    selected: [],
  })

  return {
    ...empty,

    openFile: (name, sheets) => {
      set({ ...empty, template: get().template, file: { name, sheets } })
      get().chooseSheet(0)
    },

    chooseSheet: (sheet) =>
      set((state) => ({ sheet, columns: guessColumns(state.file?.sheets[sheet]?.rows ?? []) })),

    changeColumns: (change) =>
      set((state) => {
        if (!state.columns) return state
        const columns = { ...state.columns, ...change }
        if (!change.format) {
          columns.format = detectFormat(state.file?.sheets[state.sheet]?.rows ?? [], columns)
        }
        return { columns }
      }),

    confirmImport: () =>
      set((state) => {
        const rows = state.file?.sheets[state.sheet]?.rows
        if (!rows || !state.columns) return state
        const trialBalance = readTrialBalance(rows, state.columns)
        return { trialBalance, chart: chartFor(state.template, trialBalance) }
      }),

    closeFile: () => set({ ...empty, template: get().template }),

    chooseTemplate: (template) =>
      set((state) => ({
        template,
        chart: chartFor(template, state.trialBalance),
        selected: [],
        renamed: [],
      })),

    chooseChart: (chart) => set({ chart }),
    select: (selected) => set({ selected }),

    assign: (ids, line) => {
      const mapping = { ...currentMapping(get()) }
      for (const id of ids) {
        if (line === null) delete mapping[id]
        else mapping[id] = line
      }
      change(mapping, { renamed: get().renamed.filter((entry) => !ids.includes(entry.id)) })
    },

    accept: (suggestions) => change({ ...suggestions, ...currentMapping(get()) }),

    undo: () =>
      set((state) => {
        const step = state.past.at(-1)
        if (!step) return state
        const undone = { template: step.template, mappings: state.mappings }
        return {
          ...goTo(state, step),
          past: state.past.slice(0, -1),
          future: [undone, ...state.future],
        }
      }),

    redo: () =>
      set((state) => {
        const [step, ...future] = state.future
        if (!step) return state
        const redone = { template: step.template, mappings: state.mappings }
        return { ...goTo(state, step), past: [...state.past, redone], future }
      }),

    applySaved: (saved) => {
      const { trialBalance, mappings } = get()
      const { mapping, renamed, gone } = applyMapping(saved, trialBalance?.accounts ?? [])
      change(
        { ...mappings[saved.template], ...mapping },
        {
          template: saved.template,
          chart: chartFor(saved.template, trialBalance),
          renamed,
          notice: {
            kind: 'info',
            text: summary(Object.keys(mapping).length, renamed.length, gone.length),
          },
        },
      )
    },

    markSaved: (template, mapping) =>
      set((state) => ({ saved: { ...state.saved, [template]: mapping } })),
    tell: (kind, text) => set({ notice: { kind, text } }),
    dismissNotice: () => set({ notice: null }),
  }
})

function chartFor(templateId: string, trialBalance: TrialBalance | null): string | null {
  const template = findTemplate(templateId)
  return template && trialBalance ? detectChart(template, trialBalance.accounts) : null
}

function summary(assigned: number, renamed: number, gone: number): string {
  const parts = [`${assigned} ${assigned === 1 ? 'account' : 'accounts'} assigned.`]
  if (renamed > 0) {
    parts.push(
      renamed === 1
        ? '1 has a new name and needs a look.'
        : `${renamed} have a new name and need a look.`,
    )
  }
  if (gone > 0) {
    parts.push(
      gone === 1
        ? '1 saved account is not in this file.'
        : `${gone} saved accounts are not in this file.`,
    )
  }
  return parts.join(' ')
}

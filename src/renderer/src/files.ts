import type { Reply } from '../../core/bridge'
import { createSavedMapping } from '../../core/savedMapping'
import { currentMapping, useSession } from './session'

/** Reads a chosen or dropped trial balance and shows it, or says what is wrong. */
export async function openTrialBalance(file: File): Promise<void> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const reply = await window.bridge.readTrialBalance(file.name, bytes)
  const { openFile, tell } = useSession.getState()
  if (reply.ok) openFile(file.name, reply.value)
  else tell('error', reply.message)
}

export async function openMapping(file: File): Promise<void> {
  const reply = await window.bridge.readMapping(await file.text())
  const { applySaved, tell } = useSession.getState()
  if (reply.ok) applySaved(reply.value)
  else tell('error', reply.message)
}

export async function saveMapping(): Promise<void> {
  const state = useSession.getState()
  if (!state.file || !state.trialBalance) return
  const mapping = currentMapping(state)
  const saved = createSavedMapping(state.template, state.trialBalance.accounts, mapping)
  if (report(await window.bridge.saveMapping(saved, state.file.name))) {
    state.markSaved(state.template, mapping)
  }
}

export async function saveReport(): Promise<void> {
  const state = useSession.getState()
  if (!state.file || !state.trialBalance) return
  const { accounts, skipped } = state.trialBalance
  report(
    await window.bridge.saveReport({
      template: state.template,
      source: state.file.name,
      accounts,
      mapping: currentMapping(state),
      skipped,
    }),
  )
}

/** Tells the user how saving went. Returns true if a file was written. */
function report(reply: Reply<string | null>): boolean {
  const { tell } = useSession.getState()
  if (!reply.ok) tell('error', reply.message)
  else if (reply.value !== null) tell('info', `Saved ${reply.value}.`)
  return reply.ok && reply.value !== null
}

import { useSession } from './session'

/** Reads a chosen or dropped trial balance and shows it, or says what is wrong. */
export async function openTrialBalance(file: File): Promise<void> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const reply = await window.bridge.readTrialBalance(file.name, bytes)
  const { openFile, tell } = useSession.getState()
  if (reply.ok) openFile(file.name, reply.value)
  else tell('error', reply.message)
}

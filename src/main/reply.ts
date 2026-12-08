import type { Reply } from '../core/bridge'
import { FileProblem } from './problem'

/** Errors do not travel well between processes, so they become messages here. */
export async function toReply<T>(work: () => Promise<T>): Promise<Reply<T>> {
  try {
    return { ok: true, value: await work() }
  } catch (error) {
    return { ok: false, message: describe(error) }
  }
}

function describe(error: unknown): string {
  if (error instanceof FileProblem) return error.message
  const code = (error as NodeJS.ErrnoException | null)?.code
  if (code === 'EBUSY' || code === 'EPERM' || code === 'EACCES') {
    return 'The file cannot be written. It may be open in Excel, or the folder may be protected.'
  }
  if (code === 'ENOSPC') return 'The disk is full.'
  console.error(error)
  return 'Something unexpected went wrong. Nothing was saved.'
}

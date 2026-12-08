import { basename } from 'node:path'
import { BrowserWindow, dialog, type IpcMainInvokeEvent, ipcMain } from 'electron'
import type { Bridge, Reply } from '../core/bridge'
import { loadFile } from './load'
import { parseMapping, serialiseMapping } from './mappingFile'
import { FileProblem } from './problem'
import { replaceFile } from './replaceFile'
import { toReply } from './reply'
import { buildReport } from './report'

const MAX_BYTES = 50 * 1024 * 1024

export function registerFiles(): void {
  handle('readTrialBalance', async (_event, name, bytes) => {
    if (bytes.byteLength > MAX_BYTES) throw new FileProblem(`${name} is larger than 50 MB.`)
    return loadFile(name, bytes)
  })
  handle('readMapping', async (_event, text) => parseMapping(text))
  handle('saveReport', async (event, input) => {
    const content = await buildReport(input)
    return save(event, `${stem(input.source)} statements.xlsx`, 'Excel workbook', content)
  })
  handle('saveMapping', async (event, mapping, source) =>
    save(event, `${stem(source)} mapping.json`, 'Mapping', serialiseMapping(mapping)),
  )
}

type Value<K extends keyof Bridge> =
  Awaited<ReturnType<Bridge[K]>> extends Reply<infer T> ? T : never

function handle<K extends keyof Bridge>(
  channel: K,
  work: (event: IpcMainInvokeEvent, ...args: Parameters<Bridge[K]>) => Promise<Value<K>>,
): void {
  ipcMain.handle(channel, (event, ...args) =>
    toReply(() => work(event, ...(args as Parameters<Bridge[K]>))),
  )
}

async function save(
  event: IpcMainInvokeEvent,
  suggestion: string,
  type: string,
  content: string | Uint8Array,
): Promise<string | null> {
  const window = BrowserWindow.fromWebContents(event.sender)
  if (!window) return null
  const extension = suggestion.split('.').pop() ?? ''
  const { canceled, filePath } = await dialog.showSaveDialog(window, {
    defaultPath: suggestion,
    filters: [{ name: type, extensions: [extension] }],
  })
  if (canceled || !filePath) return null
  await replaceFile(filePath, content)
  return basename(filePath)
}

function stem(name: string): string {
  return name.replace(/\.[^.]+$/, '')
}

import { contextBridge, ipcRenderer } from 'electron'
import type { Bridge } from '../core/bridge'

const bridge: Bridge = {
  readTrialBalance: (name, bytes) => ipcRenderer.invoke('readTrialBalance', name, bytes),
  readMapping: (text) => ipcRenderer.invoke('readMapping', text),
  saveReport: (input) => ipcRenderer.invoke('saveReport', input),
  saveMapping: (mapping, source) => ipcRenderer.invoke('saveMapping', mapping, source),
}

contextBridge.exposeInMainWorld('bridge', bridge)

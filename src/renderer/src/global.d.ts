import type { Bridge } from '../../core/bridge'

declare global {
  interface Window {
    bridge: Bridge
  }
}

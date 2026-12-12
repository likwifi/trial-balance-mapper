import { openTrialBalance } from '../openFile'
import { FileButton } from './FileButton'

export function StartScreen() {
  return (
    <main className="start">
      <h1>Open a trial balance</h1>
      <p className="muted">
        Drop a CSV or Excel file here. It stays on this computer and is never changed.
      </p>
      <FileButton
        label="Choose file…"
        accept=".csv,.txt,.xlsx,.xlsm"
        className="primary"
        onFile={openTrialBalance}
      />
    </main>
  )
}

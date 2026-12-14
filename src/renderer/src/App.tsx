import { type DragEvent, useState } from 'react'
import { ImportScreen } from './components/ImportScreen'
import { Notice } from './components/Notice'
import { StartScreen } from './components/StartScreen'
import { Workspace } from './components/Workspace'
import { openTrialBalance } from './openFile'
import { useSession } from './session'

export function App() {
  const file = useSession((state) => state.file)
  const trialBalance = useSession((state) => state.trialBalance)
  const [dropping, setDropping] = useState(false)

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDropping(false)
    const [dropped] = event.dataTransfer.files
    if (dropped && !file) openTrialBalance(dropped)
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: dropping is an extra, there is also a button
    <div
      className={dropping && !file ? 'app dropping' : 'app'}
      onDragOver={(event) => {
        event.preventDefault()
        setDropping(true)
      }}
      onDragLeave={() => setDropping(false)}
      onDrop={onDrop}
    >
      <Notice />
      {!file && <StartScreen />}
      {file && !trialBalance && <ImportScreen />}
      {trialBalance && <Workspace />}
    </div>
  )
}

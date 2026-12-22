import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { useEffect, useMemo, useState } from 'react'
import { describeChecks } from '../../../core/checks'
import { buildStatements } from '../../../core/statements'
import { findTemplate, templates } from '../../../core/templates'
import { openMapping, saveMapping, saveReport } from '../files'
import { currentMapping, hasUnsavedWork, useSession } from '../session'
import { AccountList } from './AccountList'
import { ChecksBar } from './ChecksBar'
import { FileButton } from './FileButton'
import { StatementPanel } from './StatementPanel'

export function Workspace() {
  const file = useSession((state) => state.file)
  const trialBalance = useSession((state) => state.trialBalance)
  const templateId = useSession((state) => state.template)
  const chooseTemplate = useSession((state) => state.chooseTemplate)
  const assign = useSession((state) => state.assign)
  const undo = useSession((state) => state.undo)
  const redo = useSession((state) => state.redo)
  const canUndo = useSession((state) => state.past.length > 0)
  const canRedo = useSession((state) => state.future.length > 0)
  const selected = useSession((state) => state.selected)
  const mapping = useSession(currentMapping)
  const [dragged, setDragged] = useState<string | null>(null)
  // A short distance before dragging starts, so that clicks stay clicks.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const template = findTemplate(templateId)
  const statements = useMemo(
    () =>
      template && trialBalance ? buildStatements(template, trialBalance.accounts, mapping) : null,
    [template, trialBalance, mapping],
  )
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || isTextField(event.target)) return
      const key = event.key.toLowerCase()
      if (key === 'y' || (key === 'z' && event.shiftKey)) redo()
      else if (key === 'z') undo()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [undo, redo])

  if (!file || !trialBalance || !template || !statements) return null

  const draggedAccount = trialBalance.accounts.find(({ id }) => id === dragged)
  // Dragging one of the selected accounts takes the others along.
  const draggedIds = (id: string) => (selected.includes(id) ? selected : [id])
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={({ active }) => setDragged(String(active.id))}
      onDragCancel={() => setDragged(null)}
      onDragEnd={({ active, over }) => {
        setDragged(null)
        if (over) assign(draggedIds(String(active.id)), String(over.id))
      }}
    >
      <header className="toolbar">
        <h1>{file.name}</h1>
        <label>
          Layout{' '}
          <select value={templateId} onChange={({ target }) => chooseTemplate(target.value)}>
            {templates.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={undo} disabled={!canUndo}>
          Undo
        </button>
        <button type="button" onClick={redo} disabled={!canRedo}>
          Redo
        </button>
        <span className="divider" />
        <FileButton label="Load mapping…" accept=".json" onFile={openMapping} />
        <button type="button" onClick={saveMapping} disabled={Object.keys(mapping).length === 0}>
          Save mapping…
        </button>
        <button type="button" className="primary" onClick={saveReport}>
          Export to Excel…
        </button>
        <button type="button" onClick={closeUnlessUnsaved}>
          Close
        </button>
      </header>
      <ChecksBar checks={describeChecks(statements, trialBalance.skipped)} />
      <main className="workspace">
        <AccountList accounts={trialBalance.accounts} template={template} mapping={mapping} />
        <StatementPanel template={template} statements={statements} />
      </main>
      <DragOverlay dropAnimation={null}>
        {draggedAccount && (
          <div className="drag-label">
            {draggedAccount.number} {draggedAccount.name}
            {draggedIds(draggedAccount.id).length > 1 &&
              ` and ${draggedIds(draggedAccount.id).length - 1} more`}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

/** In a text field, undo belongs to the text. */
function isTextField(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.type !== 'checkbox'
}

function closeUnlessUnsaved(): void {
  const state = useSession.getState()
  const question = 'The mapping is not saved. Close this trial balance anyway?'
  if (!hasUnsavedWork(state) || window.confirm(question)) state.closeFile()
}

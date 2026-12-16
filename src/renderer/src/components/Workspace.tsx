import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { useMemo, useState } from 'react'
import { buildStatements } from '../../../core/statements'
import { findTemplate, templates } from '../../../core/templates'
import { currentMapping, useSession } from '../session'
import { AccountList } from './AccountList'
import { StatementPanel } from './StatementPanel'

export function Workspace() {
  const file = useSession((state) => state.file)
  const trialBalance = useSession((state) => state.trialBalance)
  const templateId = useSession((state) => state.template)
  const chooseTemplate = useSession((state) => state.chooseTemplate)
  const assign = useSession((state) => state.assign)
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
  if (!file || !trialBalance || !template || !statements) return null

  const draggedAccount = trialBalance.accounts.find(({ id }) => id === dragged)
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={({ active }) => setDragged(String(active.id))}
      onDragCancel={() => setDragged(null)}
      onDragEnd={({ active, over }) => {
        setDragged(null)
        if (over) assign([String(active.id)], String(over.id))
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
      </header>
      <main className="workspace">
        <AccountList accounts={trialBalance.accounts} template={template} mapping={mapping} />
        <StatementPanel template={template} statements={statements} />
      </main>
      <DragOverlay dropAnimation={null}>
        {draggedAccount && (
          <div className="drag-label">
            {draggedAccount.number} {draggedAccount.name}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

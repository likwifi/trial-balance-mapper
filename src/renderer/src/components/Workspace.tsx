import { useMemo } from 'react'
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
  const mapping = useSession(currentMapping)

  const template = findTemplate(templateId)
  const statements = useMemo(
    () =>
      template && trialBalance ? buildStatements(template, trialBalance.accounts, mapping) : null,
    [template, trialBalance, mapping],
  )
  if (!file || !trialBalance || !template || !statements) return null

  return (
    <>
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
    </>
  )
}

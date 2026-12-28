import type { Cents } from '../../../core/money'
import { formatCents } from '../../../core/money'
import type { Statements } from '../../../core/statements'
import type { Group, Template } from '../../../core/templates'
import { breakNicely } from '../label'
import { StatementLine } from './StatementLine'

interface Props {
  template: Template
  statements: Statements
}

export function StatementPanel({ template, statements }: Props) {
  const { titles } = template
  const side = (title: string, groups: Group[], total: Cents) => (
    <>
      <h3>{title}</h3>
      {groups.map((group) => (
        <GroupRows key={group.id} group={group} template={template} statements={statements} />
      ))}
      <Total label={`${titles.total} ${title}`} amount={total} />
    </>
  )
  return (
    <div className="statements">
      <section aria-label={titles.balance}>
        <h2>{titles.balance}</h2>
        {side(titles.assets, template.assets, statements.totalAssets)}
        {side(titles.funding, template.funding, statements.totalFunding)}
      </section>
      <section aria-label={titles.income}>
        <h2>{titles.income}</h2>
        {template.income.map((item) =>
          item.kind === 'line' ? (
            <StatementLine key={item.line.id} line={item.line} statements={statements} />
          ) : (
            <Total
              key={item.id}
              label={item.label}
              amount={statements.totals[item.id] ?? 0}
              final={item === template.income.at(-1)}
            />
          ),
        )}
      </section>
    </div>
  )
}

interface GroupProps {
  group: Group
  template: Template
  statements: Statements
}

function GroupRows({ group, template, statements }: GroupProps) {
  const [only] = group.lines
  if (only && group.lines.length === 1) {
    return <StatementLine line={only} statements={statements} strong />
  }
  return (
    <>
      <div className="row group">
        <span>{breakNicely(group.label)}</span>
        <span className="amount">{formatCents(statements.groups[group.id] ?? 0)}</span>
      </div>
      {group.lines.map((line) => (
        <StatementLine key={line.id} line={line} statements={statements} />
      ))}
      {group.id === template.profitGroup && (
        <div className="row calculated" title={`Taken from: ${template.titles.income}`}>
          <span>{breakNicely(template.profitLabel)}</span>
          <span className="amount">{formatCents(statements.profit)}</span>
        </div>
      )}
    </>
  )
}

function Total({ label, amount, final = true }: { label: string; amount: Cents; final?: boolean }) {
  return (
    <div className={final ? 'row total final' : 'row total'}>
      <span>{breakNicely(label)}</span>
      <span className="amount">{formatCents(amount)}</span>
    </div>
  )
}

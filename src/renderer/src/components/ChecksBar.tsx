import type { Checks } from '../../../core/checks'

export function ChecksBar({ checks }: { checks: Checks }) {
  return (
    <section className={checks.done ? 'checks done' : 'checks'} aria-label="Checks">
      <strong role="status">
        {checks.done ? '✓ ' : ''}
        {checks.headline}
      </strong>
      {checks.reasons.length > 0 && (
        <ul>
          {checks.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

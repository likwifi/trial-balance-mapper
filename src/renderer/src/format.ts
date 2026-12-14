import { type Cents, formatCents } from '../../core/money'

export function formatBalance(balance: Cents): string {
  if (balance === 0) return formatCents(0)
  return `${formatCents(Math.abs(balance))} ${balance > 0 ? 'Dr' : 'Cr'}`
}

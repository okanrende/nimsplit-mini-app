import type { BalanceEdge, Expense, Participant, Settlement, SplitGroup } from '@/types'
import { createId } from '@/lib/utils'

const PARTICIPANT_COLORS = [
  '#0582CA',
  '#E9B213',
  '#21BCA5',
  '#FF6B9D',
  '#8B7CFF',
  '#FF8A4C',
  '#4CC9F0',
]

export function nextParticipantColor(index: number): string {
  return PARTICIPANT_COLORS[index % PARTICIPANT_COLORS.length]!
}

export function calculateEqualShares(
  amount: number,
  participantIds: string[],
): Record<string, number> {
  if (participantIds.length === 0) return {}
  const base = Math.floor((amount * 100) / participantIds.length) / 100
  const shares: Record<string, number> = {}
  let allocated = 0
  participantIds.forEach((id, index) => {
    if (index === participantIds.length - 1) {
      shares[id] = Math.round((amount - allocated) * 100) / 100
    } else {
      shares[id] = base
      allocated += base
    }
  })
  return shares
}

export function getExpenseShares(expense: Expense, participantIds: string[]): Record<string, number> {
  if (expense.splitMode === 'custom' && expense.shares) {
    return expense.shares
  }
  return calculateEqualShares(expense.amount, participantIds)
}

/** Net balance per participant: positive = owed money, negative = owes money */
export function calculateNetBalances(group: SplitGroup): Record<string, number> {
  const balances: Record<string, number> = {}
  for (const p of group.participants) {
    balances[p.id] = 0
  }

  const participantIds = group.participants.map((p) => p.id)

  for (const expense of group.expenses) {
    const shares = getExpenseShares(expense, participantIds)
    balances[expense.paidById] = (balances[expense.paidById] ?? 0) + expense.amount
    for (const [pid, share] of Object.entries(shares)) {
      balances[pid] = (balances[pid] ?? 0) - share
    }
  }

  for (const settlement of group.settlements) {
    if (settlement.status !== 'paid') continue
    balances[settlement.fromId] = (balances[settlement.fromId] ?? 0) + settlement.amount
    balances[settlement.toId] = (balances[settlement.toId] ?? 0) - settlement.amount
  }

  return balances
}

/** Greedy settle-up: who pays whom */
export function calculateSettlements(group: SplitGroup): BalanceEdge[] {
  const nets = calculateNetBalances(group)
  const debtors: { id: string; amount: number }[] = []
  const creditors: { id: string; amount: number }[] = []

  for (const [id, net] of Object.entries(nets)) {
    const rounded = Math.round(net * 100) / 100
    if (rounded < -0.009) debtors.push({ id, amount: -rounded })
    else if (rounded > 0.009) creditors.push({ id, amount: rounded })
  }

  debtors.sort((a, b) => b.amount - a.amount)
  creditors.sort((a, b) => b.amount - a.amount)

  const edges: BalanceEdge[] = []
  let i = 0
  let j = 0

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i]!
    const creditor = creditors[j]!
    const amount = Math.round(Math.min(debtor.amount, creditor.amount) * 100) / 100
    if (amount > 0) {
      edges.push({ fromId: debtor.id, toId: creditor.id, amount })
    }
    debtor.amount = Math.round((debtor.amount - amount) * 100) / 100
    creditor.amount = Math.round((creditor.amount - amount) * 100) / 100
    if (debtor.amount <= 0.009) i += 1
    if (creditor.amount <= 0.009) j += 1
  }

  return edges
}

export function syncPendingSettlements(group: SplitGroup): Settlement[] {
  const edges = calculateSettlements(group)
  const paid = group.settlements.filter((s) => s.status === 'paid')
  const pending: Settlement[] = edges.map((edge) => {
    const existing = group.settlements.find(
      (s) =>
        s.status === 'pending' &&
        s.fromId === edge.fromId &&
        s.toId === edge.toId &&
        Math.abs(s.amount - edge.amount) < 0.01,
    )
    return (
      existing ?? {
        id: createId('settle'),
        fromId: edge.fromId,
        toId: edge.toId,
        amount: edge.amount,
        currency: group.currency,
        status: 'pending' as const,
      }
    )
  })
  return [...paid, ...pending]
}

export function groupTotal(group: SplitGroup): number {
  return group.expenses.reduce((sum, e) => sum + e.amount, 0)
}

export function findParticipant(group: SplitGroup, id: string): Participant | undefined {
  return group.participants.find((p) => p.id === id)
}

export function shareUrl(groupId: string): string {
  const base = typeof window !== 'undefined' ? window.location.origin : ''
  return `${base}/#/split/${groupId}`
}

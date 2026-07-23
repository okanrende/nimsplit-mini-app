export type Currency = 'NIM' | 'USDC'
export type SplitMode = 'equal' | 'custom'
export type SplitStatus = 'active' | 'settled' | 'archived'

export interface Participant {
  id: string
  name: string
  address: string
  addressType: 'nimiq' | 'evm'
  color: string
}

export interface Expense {
  id: string
  description: string
  amount: number
  currency: Currency
  paidById: string
  splitMode: SplitMode
  /** participantId -> share amount (for custom) or weight (equal uses auto) */
  shares?: Record<string, number>
  receiptDataUrl?: string
  aiDescription?: string
  createdAt: string
}

export interface Settlement {
  id: string
  fromId: string
  toId: string
  amount: number
  currency: Currency
  status: 'pending' | 'paid'
  txHash?: string
  paidAt?: string
}

export interface SplitGroup {
  id: string
  title: string
  emoji: string
  currency: Currency
  participants: Participant[]
  expenses: Expense[]
  settlements: Settlement[]
  recurring: boolean
  recurringLabel?: string
  status: SplitStatus
  createdAt: string
  updatedAt: string
}

export interface BalanceEdge {
  fromId: string
  toId: string
  amount: number
}

export interface WalletState {
  status: 'connecting' | 'ready' | 'demo' | 'error'
  accounts: string[]
  consensus: boolean | null
  blockNumber: number | null
  error: string | null
  demoMode: boolean
}

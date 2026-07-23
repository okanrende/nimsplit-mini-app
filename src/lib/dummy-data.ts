import type { SplitGroup } from '@/types'
import { nextParticipantColor } from '@/lib/splits'
import { createId } from '@/lib/utils'

const STORAGE_KEY = 'nimsplit.v1'
const SEEDED_KEY = 'nimsplit.seeded'

export function loadSplits(): SplitGroup[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as SplitGroup[]
  } catch {
    return []
  }
}

export function saveSplits(splits: SplitGroup[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(splits))
}

export function hasSeeded(): boolean {
  return localStorage.getItem(SEEDED_KEY) === '1'
}

export function markSeeded(): void {
  localStorage.setItem(SEEDED_KEY, '1')
}

export function createDummySplits(): SplitGroup[] {
  const now = Date.now()
  const alice = {
    id: createId('p'),
    name: 'You',
    address: 'NQ05 AAAA BBBB CCCC DDDD EEEE FFFF GGGG HHHH',
    addressType: 'nimiq' as const,
    color: nextParticipantColor(0),
  }
  const bob = {
    id: createId('p'),
    name: 'Bob',
    address: 'NQ12 BBBB CCCC DDDD EEEE FFFF GGGG HHHH IIII',
    addressType: 'nimiq' as const,
    color: nextParticipantColor(1),
  }
  const cara = {
    id: createId('p'),
    name: 'Cara',
    address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    addressType: 'evm' as const,
    color: nextParticipantColor(2),
  }
  const dan = {
    id: createId('p'),
    name: 'Dan',
    address: 'NQ85 CCCC DDDD EEEE FFFF GGGG HHHH IIII JJJJ',
    addressType: 'nimiq' as const,
    color: nextParticipantColor(3),
  }

  const berlin: SplitGroup = {
    id: createId('split'),
    title: 'Berlin Weekend',
    emoji: '✈️',
    currency: 'NIM',
    participants: [alice, bob, cara],
    expenses: [
      {
        id: createId('exp'),
        description: 'Airbnb loft',
        amount: 240,
        currency: 'NIM',
        paidById: alice.id,
        splitMode: 'equal',
        createdAt: new Date(now - 1000 * 60 * 60 * 48).toISOString(),
      },
      {
        id: createId('exp'),
        description: 'Dinner at Markthalle',
        amount: 86.5,
        currency: 'NIM',
        paidById: bob.id,
        splitMode: 'equal',
        createdAt: new Date(now - 1000 * 60 * 60 * 30).toISOString(),
      },
      {
        id: createId('exp'),
        description: 'U-Bahn day passes',
        amount: 27,
        currency: 'NIM',
        paidById: cara.id,
        splitMode: 'equal',
        createdAt: new Date(now - 1000 * 60 * 60 * 20).toISOString(),
      },
    ],
    settlements: [],
    recurring: false,
    status: 'active',
    createdAt: new Date(now - 1000 * 60 * 60 * 50).toISOString(),
    updatedAt: new Date(now - 1000 * 60 * 60 * 20).toISOString(),
  }

  const rent: SplitGroup = {
    id: createId('split'),
    title: 'Apartment Rent',
    emoji: '🏠',
    currency: 'USDC',
    participants: [alice, bob, dan],
    expenses: [
      {
        id: createId('exp'),
        description: 'March rent',
        amount: 1800,
        currency: 'USDC',
        paidById: alice.id,
        splitMode: 'custom',
        shares: {
          [alice.id]: 700,
          [bob.id]: 550,
          [dan.id]: 550,
        },
        createdAt: new Date(now - 1000 * 60 * 60 * 24 * 5).toISOString(),
      },
    ],
    settlements: [],
    recurring: true,
    recurringLabel: 'Monthly · 1st',
    status: 'active',
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 6).toISOString(),
    updatedAt: new Date(now - 1000 * 60 * 60 * 24 * 5).toISOString(),
  }

  const groceries: SplitGroup = {
    id: createId('split'),
    title: 'Weekly Groceries',
    emoji: '🛒',
    currency: 'NIM',
    participants: [alice, bob],
    expenses: [
      {
        id: createId('exp'),
        description: 'REWE haul',
        amount: 64.2,
        currency: 'NIM',
        paidById: bob.id,
        splitMode: 'equal',
        aiDescription: 'Mixed groceries: produce, dairy, snacks (~64 NIM)',
        createdAt: new Date(now - 1000 * 60 * 60 * 24 * 12).toISOString(),
      },
      {
        id: createId('exp'),
        description: 'Coffee beans',
        amount: 18,
        currency: 'NIM',
        paidById: alice.id,
        splitMode: 'equal',
        createdAt: new Date(now - 1000 * 60 * 60 * 24 * 10).toISOString(),
      },
    ],
    settlements: [
      {
        id: createId('settle'),
        fromId: alice.id,
        toId: bob.id,
        amount: 23.1,
        currency: 'NIM',
        status: 'paid',
        txHash: 'demo_tx_settled_001',
        paidAt: new Date(now - 1000 * 60 * 60 * 24 * 9).toISOString(),
      },
    ],
    recurring: true,
    recurringLabel: 'Weekly · Sundays',
    status: 'settled',
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 14).toISOString(),
    updatedAt: new Date(now - 1000 * 60 * 60 * 24 * 9).toISOString(),
  }

  return [berlin, rent, groceries]
}

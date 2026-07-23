import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Expense, Participant, SplitGroup, SplitStatus } from '@/types'
import { createDummySplits, hasSeeded, loadSplits, markSeeded, saveSplits } from '@/lib/dummy-data'
import { syncPendingSettlements } from '@/lib/splits'
import { createId } from '@/lib/utils'

interface SplitsContextValue {
  splits: SplitGroup[]
  activeSplits: SplitGroup[]
  historySplits: SplitGroup[]
  getSplit: (id: string) => SplitGroup | undefined
  createSplit: (input: Omit<SplitGroup, 'id' | 'createdAt' | 'updatedAt' | 'settlements' | 'status'> & {
    status?: SplitStatus
  }) => SplitGroup
  updateSplit: (id: string, patch: Partial<SplitGroup>) => void
  deleteSplit: (id: string) => void
  addExpense: (splitId: string, expense: Omit<Expense, 'id' | 'createdAt'>) => void
  addParticipant: (splitId: string, participant: Omit<Participant, 'id'>) => void
  markSettlementPaid: (splitId: string, settlementId: string, txHash: string) => void
  refreshSettlements: (splitId: string) => void
  resetDemoData: () => void
}

const SplitsContext = createContext<SplitsContextValue | null>(null)

function withSyncedSettlements(group: SplitGroup): SplitGroup {
  return { ...group, settlements: syncPendingSettlements(group) }
}

export function SplitsProvider({ children }: { children: ReactNode }) {
  const [splits, setSplits] = useState<SplitGroup[]>([])

  useEffect(() => {
    const existing = loadSplits()
    if (existing.length > 0) {
      setSplits(existing.map(withSyncedSettlements))
      return
    }
    if (!hasSeeded()) {
      const seeded = createDummySplits().map(withSyncedSettlements)
      setSplits(seeded)
      saveSplits(seeded)
      markSeeded()
    }
  }, [])

  useEffect(() => {
    if (splits.length === 0 && !hasSeeded()) return
    saveSplits(splits)
  }, [splits])

  const persist = useCallback((updater: (prev: SplitGroup[]) => SplitGroup[]) => {
    setSplits((prev) => updater(prev).map(withSyncedSettlements))
  }, [])

  const getSplit = useCallback((id: string) => splits.find((s) => s.id === id), [splits])

  const createSplit = useCallback(
    (
      input: Omit<SplitGroup, 'id' | 'createdAt' | 'updatedAt' | 'settlements' | 'status'> & {
        status?: SplitStatus
      },
    ) => {
      const now = new Date().toISOString()
      const group: SplitGroup = withSyncedSettlements({
        ...input,
        id: createId('split'),
        settlements: [],
        status: input.status ?? 'active',
        createdAt: now,
        updatedAt: now,
      })
      persist((prev) => [group, ...prev])
      return group
    },
    [persist],
  )

  const updateSplit = useCallback(
    (id: string, patch: Partial<SplitGroup>) => {
      persist((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s,
        ),
      )
    },
    [persist],
  )

  const deleteSplit = useCallback(
    (id: string) => {
      persist((prev) => prev.filter((s) => s.id !== id))
    },
    [persist],
  )

  const addExpense = useCallback(
    (splitId: string, expense: Omit<Expense, 'id' | 'createdAt'>) => {
      persist((prev) =>
        prev.map((s) => {
          if (s.id !== splitId) return s
          return {
            ...s,
            expenses: [
              ...s.expenses,
              { ...expense, id: createId('exp'), createdAt: new Date().toISOString() },
            ],
            status: 'active' as const,
            updatedAt: new Date().toISOString(),
          }
        }),
      )
    },
    [persist],
  )

  const addParticipant = useCallback(
    (splitId: string, participant: Omit<Participant, 'id'>) => {
      persist((prev) =>
        prev.map((s) => {
          if (s.id !== splitId) return s
          return {
            ...s,
            participants: [...s.participants, { ...participant, id: createId('p') }],
            updatedAt: new Date().toISOString(),
          }
        }),
      )
    },
    [persist],
  )

  const markSettlementPaid = useCallback(
    (splitId: string, settlementId: string, txHash: string) => {
      persist((prev) =>
        prev.map((s) => {
          if (s.id !== splitId) return s
          const settlements = s.settlements.map((st) =>
            st.id === settlementId
              ? {
                  ...st,
                  status: 'paid' as const,
                  txHash,
                  paidAt: new Date().toISOString(),
                }
              : st,
          )
          const pendingLeft = settlements.some((st) => st.status === 'pending')
          return {
            ...s,
            settlements,
            status: pendingLeft ? ('active' as const) : ('settled' as const),
            updatedAt: new Date().toISOString(),
          }
        }),
      )
    },
    [persist],
  )

  const refreshSettlements = useCallback(
    (splitId: string) => {
      persist((prev) =>
        prev.map((s) =>
          s.id === splitId ? { ...s, updatedAt: new Date().toISOString() } : s,
        ),
      )
    },
    [persist],
  )

  const resetDemoData = useCallback(() => {
    const seeded = createDummySplits().map(withSyncedSettlements)
    setSplits(seeded)
    saveSplits(seeded)
    markSeeded()
  }, [])

  const value = useMemo<SplitsContextValue>(() => {
    const activeSplits = splits.filter((s) => s.status === 'active')
    const historySplits = splits.filter((s) => s.status !== 'active')
    return {
      splits,
      activeSplits,
      historySplits,
      getSplit,
      createSplit,
      updateSplit,
      deleteSplit,
      addExpense,
      addParticipant,
      markSettlementPaid,
      refreshSettlements,
      resetDemoData,
    }
  }, [
    splits,
    getSplit,
    createSplit,
    updateSplit,
    deleteSplit,
    addExpense,
    addParticipant,
    markSettlementPaid,
    refreshSettlements,
    resetDemoData,
  ])

  return <SplitsContext.Provider value={value}>{children}</SplitsContext.Provider>
}

export function useSplits() {
  const ctx = useContext(SplitsContext)
  if (!ctx) throw new Error('useSplits must be used within SplitsProvider')
  return ctx
}

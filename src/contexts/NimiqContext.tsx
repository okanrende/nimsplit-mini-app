import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { init, type NimiqProvider } from '@nimiq/mini-app-sdk'
import { toast } from 'sonner'
import { getProviderErrorMessage, isEvmAddress, nimToLuna } from '@/lib/utils'
import type { Currency, WalletState } from '@/types'

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
}

declare global {
  interface Window {
    ethereum?: EthereumProvider
  }
}

interface SendPaymentArgs {
  recipient: string
  amount: number
  currency: Currency
  memo?: string
}

interface NimiqContextValue extends WalletState {
  provider: NimiqProvider | null
  primaryAccount: string | null
  connect: () => Promise<void>
  disconnect: () => void
  refresh: () => Promise<void>
  sendPayment: (args: SendPaymentArgs) => Promise<string>
  enterDemoMode: () => void
}

const NimiqContext = createContext<NimiqContextValue | null>(null)

const DEMO_ACCOUNT = 'NQ05 DEMO YOURS ADDR 0000 0000 0000 0000'

export function NimiqProviderContext({ children }: { children: ReactNode }) {
  const [provider, setProvider] = useState<NimiqProvider | null>(null)
  const [state, setState] = useState<WalletState>({
    status: 'connecting',
    accounts: [],
    consensus: null,
    blockNumber: null,
    error: null,
    demoMode: false,
  })

  const applyAccounts = useCallback(async (nimiq: NimiqProvider) => {
    const [accountsResult, consensus, blockNumber] = await Promise.all([
      nimiq.listAccounts(),
      nimiq.isConsensusEstablished(),
      nimiq.getBlockNumber(),
    ])

    const accountsError = getProviderErrorMessage(accountsResult)
    if (accountsError) throw new Error(accountsError)

    const accounts = accountsResult as string[]
    setState({
      status: 'ready',
      accounts,
      consensus,
      blockNumber,
      error: null,
      demoMode: false,
    })
  }, [])

  const connect = useCallback(async () => {
    setState((prev) => ({ ...prev, status: 'connecting', error: null }))
    try {
      const nimiq = await init({ timeout: 12_000 })
      setProvider(nimiq)
      await applyAccounts(nimiq)
      toast.success('Wallet connected')
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setProvider(null)
      setState({
        status: 'error',
        accounts: [],
        consensus: null,
        blockNumber: null,
        error: message,
        demoMode: false,
      })
    }
  }, [applyAccounts])

  const refresh = useCallback(async () => {
    if (!provider || state.demoMode) return
    try {
      await applyAccounts(provider)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      toast.error(message)
    }
  }, [applyAccounts, provider, state.demoMode])

  const disconnect = useCallback(() => {
    try {
      provider?.disconnect()
    } catch {
      // ignore
    }
    setProvider(null)
    setState({
      status: 'error',
      accounts: [],
      consensus: null,
      blockNumber: null,
      error: 'Disconnected. Reconnect or continue in demo mode.',
      demoMode: false,
    })
    toast.message('Wallet disconnected')
  }, [provider])

  const enterDemoMode = useCallback(() => {
    setProvider(null)
    setState({
      status: 'demo',
      accounts: [DEMO_ACCOUNT],
      consensus: true,
      blockNumber: 3_214_567,
      error: null,
      demoMode: true,
    })
    toast.message('Demo mode — settlements are simulated')
  }, [])

  const sendPayment = useCallback(
    async ({ recipient, amount, currency, memo }: SendPaymentArgs): Promise<string> => {
      if (state.demoMode || !provider) {
        await new Promise((r) => setTimeout(r, 900))
        return `demo_tx_${Date.now().toString(36)}`
      }

      if (currency === 'NIM') {
        const result = memo
          ? await provider.sendBasicTransactionWithData({
              recipient,
              value: nimToLuna(amount),
              data: memo.slice(0, 64),
            })
          : await provider.sendBasicTransaction({
              recipient,
              value: nimToLuna(amount),
            })

        const err = getProviderErrorMessage(result)
        if (err) throw new Error(err)
        return result as string
      }

      // Bridged USDC via injected ethereum provider
      if (!window.ethereum) {
        throw new Error('Ethereum provider unavailable for USDC payment')
      }

      const accounts = (await window.ethereum.request({
        method: 'eth_requestAccounts',
      })) as string[]

      const from = accounts[0]
      if (!from) throw new Error('No EVM account available')
      if (!isEvmAddress(recipient)) {
        throw new Error('USDC settlements require an EVM recipient address')
      }

      // Demo-friendly eth_sendTransaction with value=0 + data note.
      // In production this would call the USDC contract transfer ABI.
      const txHash = (await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [
          {
            from,
            to: recipient,
            value: '0x0',
            data: '0x',
          },
        ],
      })) as string

      return txHash
    },
    [provider, state.demoMode],
  )

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        // Fail fast in a normal browser; wait longer inside Nimiq Pay.
        const likelyHosted = Boolean(window.nimiqPay || window.nimiq)
        const nimiq = await init({ timeout: likelyHosted ? 12_000 : 2_500 })
        if (cancelled) return
        setProvider(nimiq)

        const [accountsResult, consensus, blockNumber] = await Promise.all([
          nimiq.listAccounts(),
          nimiq.isConsensusEstablished(),
          nimiq.getBlockNumber(),
        ])

        const accountsError = getProviderErrorMessage(accountsResult)
        if (accountsError) throw new Error(accountsError)

        if (cancelled) return
        setState({
          status: 'ready',
          accounts: accountsResult as string[],
          consensus,
          blockNumber,
          error: null,
          demoMode: false,
        })
      } catch (error) {
        if (cancelled) return
        const message = error instanceof Error ? error.message : String(error)
        setState({
          status: 'error',
          accounts: [],
          consensus: null,
          blockNumber: null,
          error: message,
          demoMode: false,
        })
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const value = useMemo<NimiqContextValue>(
    () => ({
      ...state,
      provider,
      primaryAccount: state.accounts[0] ?? null,
      connect,
      disconnect,
      refresh,
      sendPayment,
      enterDemoMode,
    }),
    [state, provider, connect, disconnect, refresh, sendPayment, enterDemoMode],
  )

  return <NimiqContext.Provider value={value}>{children}</NimiqContext.Provider>
}

export function useNimiq() {
  const ctx = useContext(NimiqContext)
  if (!ctx) throw new Error('useNimiq must be used within NimiqProviderContext')
  return ctx
}

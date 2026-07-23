import { useNimiq } from '@/contexts/NimiqContext'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { shortAddress } from '@/lib/utils'
import { Unplug, Wifi } from 'lucide-react'

export function WalletBanner() {
  const { status, accounts, consensus, blockNumber, demoMode, disconnect } = useNimiq()
  const account = accounts[0]

  if (!account) return null

  return (
    <div className="animate-fade-up glass mb-5 flex items-center gap-3 rounded-2xl border border-border/70 p-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
        <Wifi className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold">{shortAddress(account, 5)}</p>
          {demoMode ? (
            <Badge variant="accent">Demo</Badge>
          ) : (
            <Badge variant={consensus ? 'success' : 'secondary'}>
              {consensus ? 'Synced' : 'Syncing'}
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {status === 'ready' || status === 'demo'
            ? `Block ${blockNumber?.toLocaleString() ?? '—'}`
            : 'Connecting…'}
        </p>
      </div>
      <Button variant="ghost" size="sm" onClick={disconnect} className="shrink-0 gap-1 text-muted-foreground">
        <Unplug className="h-3.5 w-3.5" />
        Disconnect
      </Button>
    </div>
  )
}

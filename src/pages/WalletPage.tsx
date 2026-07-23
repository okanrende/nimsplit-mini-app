import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useNimiq } from '@/contexts/NimiqContext'
import { shortAddress } from '@/lib/utils'
import { CheckCircle2, Link2, RefreshCw, Unplug, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { copyToClipboard } from '@/lib/utils'

export function WalletPage() {
  const {
    status,
    accounts,
    consensus,
    blockNumber,
    demoMode,
    error,
    connect,
    disconnect,
    refresh,
    enterDemoMode,
  } = useNimiq()

  return (
    <div>
      <header className="mb-5 animate-fade-up">
        <h1 className="font-display text-3xl font-bold tracking-tight">Wallet</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Connected accounts from Nimiq Pay.
        </p>
      </header>

      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-primary" />
            Connection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant={status === 'ready' ? 'success' : demoMode ? 'accent' : 'secondary'}>
              {demoMode ? 'Demo mode' : status}
            </Badge>
            {consensus !== null && (
              <Badge variant={consensus ? 'success' : 'outline'}>
                Consensus: {consensus ? 'yes' : 'no'}
              </Badge>
            )}
            {blockNumber !== null && (
              <Badge variant="outline">Block {blockNumber.toLocaleString()}</Badge>
            )}
          </div>

          {error && status === 'error' && (
            <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Accounts
            </p>
            {accounts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No accounts connected.</p>
            ) : (
              accounts.map((account) => (
                <button
                  key={account}
                  type="button"
                  className="flex w-full items-center justify-between rounded-xl border border-border bg-muted/40 px-3 py-3 text-left transition hover:border-primary/40"
                  onClick={async () => {
                    await copyToClipboard(account)
                    toast.success('Address copied')
                  }}
                >
                  <span className="font-mono text-sm">{shortAddress(account, 6)}</span>
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                </button>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            {(status === 'error' || status === 'connecting') && (
              <Button onClick={() => void connect()} className="col-span-2 gap-2">
                <RefreshCw className="h-4 w-4" />
                Connect wallet
              </Button>
            )}
            {status === 'ready' && (
              <>
                <Button variant="secondary" onClick={() => void refresh()} className="gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Refresh
                </Button>
                <Button variant="outline" onClick={disconnect} className="gap-2">
                  <Unplug className="h-4 w-4" />
                  Disconnect
                </Button>
              </>
            )}
            {demoMode && (
              <>
                <Button onClick={() => void connect()} className="gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Connect real wallet
                </Button>
                <Button variant="outline" onClick={disconnect} className="gap-2">
                  <Unplug className="h-4 w-4" />
                  Disconnect
                </Button>
              </>
            )}
            {status === 'error' && (
              <Button variant="secondary" onClick={enterDemoMode} className="col-span-2">
                Continue in demo mode
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

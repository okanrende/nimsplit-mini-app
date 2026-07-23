import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Loader2, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useNimiq } from '@/contexts/NimiqContext'
import { useSplits } from '@/contexts/SplitsContext'
import { fireSettleConfetti } from '@/lib/confetti'
import { findParticipant } from '@/lib/splits'
import { formatAmount, shortAddress } from '@/lib/utils'

export function SettlePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getSplit, markSettlementPaid } = useSplits()
  const { sendPayment, demoMode, primaryAccount } = useNimiq()
  const split = id ? getSplit(id) : undefined
  const [payingId, setPayingId] = useState<string | null>(null)

  if (!split) {
    return (
      <div className="py-16 text-center">
        <p className="font-display text-xl font-semibold">Split not found</p>
        <Button asChild className="mt-4">
          <Link to="/">Go home</Link>
        </Button>
      </div>
    )
  }

  const pending = split.settlements.filter((s) => s.status === 'pending')
  const paid = split.settlements.filter((s) => s.status === 'paid')

  const handlePay = async (settlementId: string) => {
    const settlement = split.settlements.find((s) => s.id === settlementId)
    if (!settlement) return
    const to = findParticipant(split, settlement.toId)
    if (!to) {
      toast.error('Recipient not found')
      return
    }

    setPayingId(settlementId)
    try {
      const txHash = await sendPayment({
        recipient: to.address,
        amount: settlement.amount,
        currency: settlement.currency,
        memo: `NimSplit:${split.title}`.slice(0, 64),
      })
      markSettlementPaid(split.id, settlementId, txHash)
      fireSettleConfetti()
      toast.success(demoMode ? 'Demo payment recorded' : 'Payment sent!')
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      toast.error(message)
    } finally {
      setPayingId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="animate-fade-up flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="font-display text-2xl font-bold">Settle up</h1>
          <p className="text-sm text-muted-foreground">{split.title}</p>
        </div>
      </div>

      <Card className="animate-fade-up overflow-hidden border-primary/30">
        <div className="bg-gradient-to-r from-primary/25 via-transparent to-accent/15 px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Zap className="h-4 w-4" />
            Instant settlement
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {split.currency === 'NIM'
              ? 'Pays via nimiq.sendBasicTransaction() in Luna.'
              : 'Pays via window.ethereum for bridged USDC.'}
            {demoMode ? ' Demo mode simulates approval.' : ''}
          </p>
          {primaryAccount && (
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">
              From {shortAddress(primaryAccount, 5)}
            </p>
          )}
        </div>
      </Card>

      <Card className="animate-fade-up">
        <CardHeader>
          <CardTitle>Open payments</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {pending.length === 0 ? (
            <div className="rounded-xl bg-success/10 px-4 py-8 text-center">
              <Check className="mx-auto mb-2 h-8 w-8 text-success" />
              <p className="font-display text-lg font-semibold text-success">Everyone is square</p>
              <Button asChild variant="secondary" className="mt-4">
                <Link to={`/split/${split.id}`}>Back to split</Link>
              </Button>
            </div>
          ) : (
            pending.map((s) => {
              const from = findParticipant(split, s.fromId)
              const to = findParticipant(split, s.toId)
              const busy = payingId === s.id
              return (
                <div
                  key={s.id}
                  className="rounded-2xl border border-border bg-muted/25 p-4 transition hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-lg font-bold">
                        {formatAmount(s.amount, s.currency)}
                      </p>
                      <p className="mt-1 text-sm">
                        <span className="font-semibold">{from?.name}</span>
                        <span className="text-muted-foreground"> pays </span>
                        <span className="font-semibold">{to?.name}</span>
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                        → {shortAddress(to?.address ?? '', 5)}
                      </p>
                      <div className="mt-2">
                        <Badge variant={s.currency === 'NIM' ? 'default' : 'accent'}>
                          {s.currency}
                        </Badge>
                      </div>
                    </div>
                    <Button
                      variant="success"
                      className="shrink-0 gap-1"
                      disabled={busy || payingId !== null}
                      onClick={() => void handlePay(s.id)}
                    >
                      {busy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Paying…
                        </>
                      ) : (
                        <>
                          <Zap className="h-4 w-4" />
                          Pay share
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      {paid.length > 0 && (
        <Card className="animate-fade-up">
          <CardHeader>
            <CardTitle>Paid</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {paid.map((s) => {
              const from = findParticipant(split, s.fromId)
              const to = findParticipant(split, s.toId)
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-success/20 bg-success/5 px-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium">
                      {from?.name} → {to?.name}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {s.txHash ? shortAddress(s.txHash, 6) : '—'}
                    </p>
                  </div>
                  <span className="font-semibold text-success">
                    {formatAmount(s.amount, s.currency)}
                  </span>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

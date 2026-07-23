import { Link } from 'react-router-dom'
import { ArrowRight, Bell, Repeat2 } from 'lucide-react'
import type { SplitGroup } from '@/types'
import { findParticipant, groupTotal } from '@/lib/splits'
import { formatAmount } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

interface SplitCardProps {
  split: SplitGroup
}

export function SplitCard({ split }: SplitCardProps) {
  const total = groupTotal(split)
  const pending = split.settlements.filter((s) => s.status === 'pending').length
  const payer = findParticipant(split, split.expenses[0]?.paidById ?? '')

  return (
    <Link to={`/split/${split.id}`} className="block animate-fade-up">
      <Card className="overflow-hidden transition hover:border-primary/40 hover:shadow-primary/10">
        <CardContent className="p-0">
          <div className="flex items-stretch">
            <div className="flex w-16 shrink-0 items-center justify-center bg-gradient-to-b from-primary/25 to-transparent text-3xl">
              {split.emoji}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold">{split.title}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {split.participants.length} people
                    {payer ? ` · started by ${payer.name}` : ''}
                  </p>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 text-muted-foreground" />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-lg font-bold text-foreground">
                  {formatAmount(total, split.currency)}
                </span>
                {split.recurring && (
                  <Badge variant="accent" className="gap-1">
                    <Repeat2 className="h-3 w-3" />
                    {split.recurringLabel ?? 'Recurring'}
                  </Badge>
                )}
                {pending > 0 && (
                  <Badge variant="default" className="gap-1">
                    <Bell className="h-3 w-3" />
                    {pending} to settle
                  </Badge>
                )}
                {split.status === 'settled' && <Badge variant="success">Settled</Badge>}
              </div>

              <div className="flex -space-x-2">
                {split.participants.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-card text-[10px] font-bold text-white"
                    style={{ backgroundColor: p.color }}
                    title={p.name}
                  >
                    {p.name.slice(0, 1).toUpperCase()}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

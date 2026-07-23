import { Link } from 'react-router-dom'
import { Plus, Sparkles } from 'lucide-react'
import { WalletBanner } from '@/components/layout/WalletBanner'
import { SplitCard } from '@/components/splits/SplitCard'
import { Button } from '@/components/ui/button'
import { useSplits } from '@/contexts/SplitsContext'

export function HomePage() {
  const { activeSplits } = useSplits()

  return (
    <div>
      <header className="mb-5 animate-fade-up">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Nimiq Mini App</p>
        <h1 className="font-display mt-1 text-3xl font-bold tracking-tight">NimSplit</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Group expenses with instant NIM & USDC settlement.
        </p>
      </header>

      <WalletBanner />

      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Active splits</h2>
        <Button asChild size="sm" className="gap-1">
          <Link to="/new">
            <Plus className="h-4 w-4" />
            New Split
          </Link>
        </Button>
      </div>

      {activeSplits.length === 0 ? (
        <div className="animate-fade-up rounded-2xl border border-dashed border-border bg-card/40 px-6 py-12 text-center">
          <Sparkles className="mx-auto mb-3 h-8 w-8 text-accent" />
          <p className="font-display text-lg font-semibold">No active splits</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a split for dinner, rent, or a trip.
          </p>
          <Button asChild className="mt-5">
            <Link to="/new">Start a split</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {activeSplits.map((split, index) => (
            <div key={split.id} style={{ animationDelay: `${index * 60}ms` }}>
              <SplitCard split={split} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

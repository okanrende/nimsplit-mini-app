import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Archive, RotateCcw } from 'lucide-react'
import { SplitCard } from '@/components/splits/SplitCard'
import { Button } from '@/components/ui/button'
import { useSplits } from '@/contexts/SplitsContext'
import { toast } from 'sonner'

export function HistoryPage() {
  const { historySplits, resetDemoData } = useSplits()

  const sorted = useMemo(
    () => [...historySplits].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [historySplits],
  )

  return (
    <div>
      <header className="mb-5 animate-fade-up">
        <h1 className="font-display text-3xl font-bold tracking-tight">History</h1>
        <p className="mt-1 text-sm text-muted-foreground">Past and fully settled splits.</p>
      </header>

      {sorted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-12 text-center">
          <Archive className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="font-display text-lg font-semibold">Nothing settled yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            When a split is fully paid, it lands here.
          </p>
          <Button asChild variant="secondary" className="mt-5">
            <Link to="/">Back to home</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((split) => (
            <SplitCard key={split.id} split={split} />
          ))}
        </div>
      )}

      <Button
        variant="outline"
        className="mt-8 w-full gap-2"
        onClick={() => {
          resetDemoData()
          toast.success('Demo data reset')
        }}
      >
        <RotateCcw className="h-4 w-4" />
        Reset demo data
      </Button>
    </div>
  )
}

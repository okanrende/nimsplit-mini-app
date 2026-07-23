import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface LoadingScreenProps {
  error?: string | null
  onRetry?: () => void
  onDemo?: () => void
}

export function LoadingScreen({ error, onRetry, onDemo }: LoadingScreenProps) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="animate-fade-up relative mb-8">
        <div className="absolute inset-0 animate-pulse-glow rounded-3xl bg-primary/20" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-[#025a8c] shadow-2xl shadow-primary/40">
          <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden>
            <path d="M10 34 L24 10 L38 34 Z" fill="#E9B213" />
            <path d="M16 34 L24 20 L32 34 Z" fill="white" opacity="0.9" />
          </svg>
        </div>
      </div>

      <h1 className="font-display animate-fade-up text-3xl font-bold tracking-tight" style={{ animationDelay: '80ms' }}>
        NimSplit
      </h1>
      <p
        className="animate-fade-up mt-2 max-w-xs text-sm text-muted-foreground"
        style={{ animationDelay: '140ms' }}
      >
        Split expenses. Settle instantly with Nimiq.
      </p>

      {!error ? (
        <div className="animate-fade-up mt-10 flex items-center gap-2 text-sm text-muted-foreground" style={{ animationDelay: '200ms' }}>
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Connecting to Nimiq Pay wallet…
        </div>
      ) : (
        <div className="animate-fade-up mt-8 w-full max-w-sm space-y-4" style={{ animationDelay: '160ms' }}>
          <div className="rounded-2xl border border-border/80 bg-card/70 p-4 text-left text-sm">
            <p className="font-medium text-destructive">Couldn’t connect</p>
            <p className="mt-1 text-muted-foreground">{error}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              Open this app inside Nimiq Pay, or continue in demo mode to explore the UI.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            {onRetry && (
              <Button onClick={onRetry} className="w-full">
                Try again
              </Button>
            )}
            {onDemo && (
              <Button variant="secondary" onClick={onDemo} className="w-full">
                Continue in demo mode
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

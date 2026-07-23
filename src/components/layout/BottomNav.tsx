import { Link, useLocation } from 'react-router-dom'
import { History, Home, Plus, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'

const tabs = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/new', label: 'New', icon: Plus },
  { to: '/history', label: 'History', icon: History },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
]

export function BottomNav() {
  const location = useLocation()

  return (
    <nav className="glass safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border/60">
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 pt-2">
        {tabs.map(({ to, label, icon: Icon }) => {
          const active =
            to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(to)
          return (
            <Link
              key={to}
              to={to}
              className={cn(
                'flex min-w-[4.5rem] flex-col items-center gap-1 rounded-xl px-3 py-2 text-[11px] font-semibold transition',
                active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-xl transition',
                  active ? 'bg-primary/15 text-primary' : 'bg-transparent',
                )}
              >
                <Icon className="h-5 w-5" />
              </span>
              {label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

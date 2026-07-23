import { Outlet, useLocation } from 'react-router-dom'
import { BottomNav } from '@/components/layout/BottomNav'
import { cn } from '@/lib/utils'

export function AppShell() {
  const location = useLocation()
  const hideNav = location.pathname.startsWith('/split/')

  return (
    <div className="mx-auto min-h-dvh w-full max-w-lg">
      <main className={cn('px-4 pt-5', hideNav ? 'pb-8' : 'pb-28')}>
        <Outlet />
      </main>
      {!hideNav && <BottomNav />}
    </div>
  )
}

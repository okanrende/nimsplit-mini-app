import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { LoadingScreen } from '@/components/LoadingScreen'
import { AppShell } from '@/components/layout/AppShell'
import { NimiqProviderContext, useNimiq } from '@/contexts/NimiqContext'
import { SplitsProvider } from '@/contexts/SplitsContext'
import { HistoryPage } from '@/pages/HistoryPage'
import { HomePage } from '@/pages/HomePage'
import { NewSplitPage } from '@/pages/NewSplitPage'
import { SettlePage } from '@/pages/SettlePage'
import { SplitDetailPage } from '@/pages/SplitDetailPage'
import { WalletPage } from '@/pages/WalletPage'

function Gate() {
  const { status, error, connect, enterDemoMode } = useNimiq()

  if (status === 'connecting') {
    return <LoadingScreen />
  }

  if (status === 'error') {
    return (
      <LoadingScreen
        error={error}
        onRetry={() => void connect()}
        onDemo={enterDemoMode}
      />
    )
  }

  return (
    <SplitsProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="new" element={<NewSplitPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="wallet" element={<WalletPage />} />
          <Route path="split/:id" element={<SplitDetailPage />} />
          <Route path="split/:id/settle" element={<SettlePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </SplitsProvider>
  )
}

export default function App() {
  return (
    <NimiqProviderContext>
      <HashRouter>
        <Gate />
        <Toaster
          theme="dark"
          position="top-center"
          richColors
          closeButton
          toastOptions={{
            className: 'font-sans',
          }}
        />
      </HashRouter>
    </NimiqProviderContext>
  )
}

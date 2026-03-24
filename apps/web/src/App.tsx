import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppLayout } from '@/layouts/AppLayout'

// Domain package page imports
import { DashboardPage, KpisPage } from '@grc/dashboard'
import { AssetsPage, SchutzbedarfPage } from '@grc/assets'
import { BsiBausteinePage } from '@grc/bsi'
import { DoraPage, DienstleisterPage, IncidentsPage } from '@grc/dora'
import { MassnahmenPage, KontrollenPage } from '@grc/measures'
import { RisikenPage } from '@grc/risks'
import { BcmPage } from '@grc/bcm'
import { AuditFindingsPage } from '@grc/audit'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="/assets" element={<AssetsPage />} />
            <Route path="/schutzbedarf" element={<SchutzbedarfPage />} />
            <Route path="/bsi-bausteine" element={<BsiBausteinePage />} />
            <Route path="/dora" element={<DoraPage />} />
            <Route path="/massnahmen" element={<MassnahmenPage />} />
            <Route path="/kontrollen" element={<KontrollenPage />} />
            <Route path="/risiken" element={<RisikenPage />} />
            <Route path="/dienstleister" element={<DienstleisterPage />} />
            <Route path="/incidents" element={<IncidentsPage />} />
            <Route path="/bcm" element={<BcmPage />} />
            <Route path="/audit-findings" element={<AuditFindingsPage />} />
            <Route path="/kpis" element={<KpisPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

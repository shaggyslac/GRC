import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppLayout } from '@/layouts/AppLayout'
import { DashboardPage } from '@/pages/DashboardPage'
import { AssetsPage } from '@/pages/AssetsPage'
import { SchutzbedarfPage } from '@/pages/SchutzbedarfPage'
import { BsiBausteinePage } from '@/pages/BsiBausteinePage'
import DoraPage from '@/pages/DoraPage'
import { MassnahmenPage } from '@/pages/MassnahmenPage'
import { KontrollenPage } from '@/pages/KontrollenPage'
import { RisikenPage } from '@/pages/RisikenPage'
import DienstleisterPage from '@/pages/DienstleisterPage'
import IncidentsPage from '@/pages/IncidentsPage'
import BcmPage from '@/pages/BcmPage'
import AuditFindingsPage from '@/pages/AuditFindingsPage'
import KpisPage from '@/pages/KpisPage'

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

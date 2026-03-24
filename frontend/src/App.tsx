import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppLayout } from '@/layouts/AppLayout'
import { DashboardPage } from '@/pages/DashboardPage'
import { AssetsPage } from '@/pages/AssetsPage'
import { SchutzbedarfPage } from '@/pages/SchutzbedarfPage'
import { HeatmapCifPage } from '@/pages/HeatmapCifPage'
import { BsiBausteinePage } from '@/pages/BsiBausteinePage'
import { DoraAnforderungenPage } from '@/pages/DoraAnforderungenPage'
import { MassnahmenPage } from '@/pages/MassnahmenPage'
import { KontrollenPage } from '@/pages/KontrollenPage'
import { RisikenPage } from '@/pages/RisikenPage'
import IncidentsPage from '@/pages/IncidentsPage'
import { AuditBcmPage } from '@/pages/AuditBcmPage'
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
            {/* Phase 0: Overview */}
            <Route index element={<DashboardPage />} />

            {/* Phase 1: Strukturanalyse */}
            <Route path="/assets" element={<AssetsPage />} />

            {/* Phase 2: Schutzbedarfsfeststellung */}
            <Route path="/schutzbedarf" element={<SchutzbedarfPage />} />
            <Route path="/heatmap" element={<HeatmapCifPage />} />

            {/* Phase 3: Modellierung (two catalogs) */}
            <Route path="/bsi-bausteine" element={<BsiBausteinePage />} />
            <Route path="/dora-anforderungen" element={<DoraAnforderungenPage />} />

            {/* Phase 4: Grundschutz-Check */}
            <Route path="/massnahmen" element={<MassnahmenPage />} />
            <Route path="/kontrollen" element={<KontrollenPage />} />

            {/* Phase 5: Risikoanalyse */}
            <Route path="/risiken" element={<RisikenPage />} />

            {/* Phase 6: Betrieb & Reporting */}
            <Route path="/incidents" element={<IncidentsPage />} />
            <Route path="/audit-bcm" element={<AuditBcmPage />} />
            <Route path="/kpis" element={<KpisPage />} />

            {/* Legacy redirects for old routes */}
            <Route path="/dora" element={<Navigate to="/dora-anforderungen" replace />} />
            <Route path="/dienstleister" element={<Navigate to="/assets" replace />} />
            <Route path="/bcm" element={<Navigate to="/audit-bcm" replace />} />
            <Route path="/audit-findings" element={<Navigate to="/audit-bcm" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

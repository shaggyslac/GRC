import {
  Server,
  ClipboardCheck,
  AlertTriangle,
  Activity,
  FileWarning,
  ShieldAlert,
  TrendingUp,
  CheckCircle,
} from 'lucide-react'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { MeasureStatusChart } from '@/components/dashboard/MeasureStatusChart'
import { RiskMatrix } from '@/components/dashboard/RiskMatrix'
import { ProtectionLevelChart } from '@/components/dashboard/ProtectionLevelChart'
import { DoraComplianceCard } from '@/components/dashboard/DoraComplianceCard'
import { AssetLayerChart } from '@/components/dashboard/AssetLayerChart'
import {
  useAssetStats,
  useMeasureStats,
  useRiskStats,
  useControlStats,
  useProtectionStats,
  useDoraIncidentStats,
  useFindingStats,
} from '@/hooks/useDashboardData'

export function DashboardPage() {
  const assetStats = useAssetStats()
  const measureStats = useMeasureStats()
  const riskStats = useRiskStats()
  const controlStats = useControlStats()
  const protectionStats = useProtectionStats()
  const doraIncidentStats = useDoraIncidentStats()
  const findingStats = useFindingStats()

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          ISMS-Gesamtübersicht nach BSI IT-Grundschutz mit DORA-Overlay
        </p>
      </div>

      {/* KPI Cards Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Assets gesamt"
          value={assetStats.data?.total ?? 0}
          icon={Server}
          subtitle={`${Object.keys(assetStats.data?.byLayer ?? {}).length} Schichten`}
          loading={assetStats.isLoading}
        />
        <KpiCard
          title="Umsetzungsgrad"
          value={`${measureStats.data?.implementationRate ?? 0}%`}
          icon={TrendingUp}
          subtitle={`${measureStats.data?.total ?? 0} Maßnahmen gesamt`}
          variant={
            (measureStats.data?.implementationRate ?? 0) >= 80
              ? 'success'
              : (measureStats.data?.implementationRate ?? 0) >= 50
                ? 'warning'
                : 'danger'
          }
          loading={measureStats.isLoading}
        />
        <KpiCard
          title="Offene Risiken"
          value={
            (riskStats.data?.byLevel.hoch ?? 0) +
            (riskStats.data?.byLevel.sehr_hoch ?? 0)
          }
          icon={AlertTriangle}
          subtitle={`${riskStats.data?.total ?? 0} Risiken gesamt`}
          variant={
            ((riskStats.data?.byLevel.hoch ?? 0) + (riskStats.data?.byLevel.sehr_hoch ?? 0)) > 0
              ? 'danger'
              : 'success'
          }
          loading={riskStats.isLoading}
        />
        <KpiCard
          title="Kontroll-Effektivität"
          value={`${controlStats.data?.effectivenessRate ?? 0}%`}
          icon={CheckCircle}
          subtitle={`${controlStats.data?.total ?? 0} Kontrollen aktiv`}
          variant={
            (controlStats.data?.effectivenessRate ?? 0) >= 80
              ? 'success'
              : (controlStats.data?.effectivenessRate ?? 0) >= 50
                ? 'warning'
                : 'danger'
          }
          loading={controlStats.isLoading}
        />
      </div>

      {/* Secondary KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Überfällige Maßnahmen"
          value={measureStats.data?.overdueCount ?? 0}
          icon={ClipboardCheck}
          variant={
            (measureStats.data?.overdueCount ?? 0) > 0 ? 'danger' : 'success'
          }
          loading={measureStats.isLoading}
        />
        <KpiCard
          title="Überfällige Kontrollen"
          value={controlStats.data?.overdueCount ?? 0}
          icon={Activity}
          variant={
            (controlStats.data?.overdueCount ?? 0) > 0 ? 'warning' : 'success'
          }
          loading={controlStats.isLoading}
        />
        <KpiCard
          title="DORA-Incidents"
          value={doraIncidentStats.data?.reportableCount ?? 0}
          icon={FileWarning}
          subtitle="meldepflichtig"
          variant={
            (doraIncidentStats.data?.pendingReports ?? 0) > 0
              ? 'danger'
              : 'default'
          }
          loading={doraIncidentStats.isLoading}
        />
        <KpiCard
          title="Offene Findings"
          value={findingStats.data?.open ?? 0}
          icon={ShieldAlert}
          subtitle={`${findingStats.data?.total ?? 0} gesamt`}
          variant={
            (findingStats.data?.open ?? 0) > 5
              ? 'danger'
              : (findingStats.data?.open ?? 0) > 0
                ? 'warning'
                : 'success'
          }
          loading={findingStats.isLoading}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <MeasureStatusChart
          data={measureStats.data}
          loading={measureStats.isLoading}
        />
        <RiskMatrix />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ProtectionLevelChart
          data={protectionStats.data}
          loading={protectionStats.isLoading}
        />
        <AssetLayerChart
          data={assetStats.data}
          loading={assetStats.isLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <DoraComplianceCard
          incidentStats={doraIncidentStats.data}
          loading={doraIncidentStats.isLoading}
        />
      </div>
    </div>
  )
}

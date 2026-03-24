import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { DoraIncidentStats } from '@/hooks/useDashboardData'
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react'

interface DoraComplianceCardProps {
  incidentStats: DoraIncidentStats | undefined
  loading: boolean
}

export function DoraComplianceCard({ incidentStats, loading }: DoraComplianceCardProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">DORA-Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded bg-muted" />
          ))}
        </CardContent>
      </Card>
    )
  }

  const items = [
    {
      label: 'Incidents gesamt',
      value: incidentStats?.total ?? 0,
      icon: AlertTriangle,
      color: 'text-foreground',
    },
    {
      label: 'Meldepflichtig',
      value: incidentStats?.reportableCount ?? 0,
      icon: AlertTriangle,
      color: incidentStats?.reportableCount
        ? 'text-risk-high'
        : 'text-muted-foreground',
    },
    {
      label: 'Offene Meldungen',
      value: incidentStats?.pendingReports ?? 0,
      icon: incidentStats?.pendingReports ? Clock : CheckCircle,
      color: incidentStats?.pendingReports
        ? 'text-risk-critical'
        : 'text-status-implemented',
    },
  ]

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">DORA-Status</CardTitle>
        <Badge variant={incidentStats?.pendingReports ? 'warning' : 'success'}>
          {incidentStats?.pendingReports ? 'Handlungsbedarf' : 'Konform'}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.map((item) => (
          <div key={item.label} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <item.icon className={cn('h-4 w-4', item.color)} />
              <span className="text-sm text-muted-foreground">{item.label}</span>
            </div>
            <span className={cn('text-lg font-semibold', item.color)}>
              {item.value}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

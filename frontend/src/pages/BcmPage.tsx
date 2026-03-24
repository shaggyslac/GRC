import { useMemo } from 'react'
import { Clock, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useBusinessImpactAnalyses } from '@/hooks/useBcm'
import { useAssets } from '@/hooks/useAssets'
import type { Database } from '@/types/database'

type BIA = Database['public']['Tables']['business_impact_analyses']['Row']
type Asset = Database['public']['Tables']['assets']['Row']

interface BIAWithProcessName extends BIA {
  processName: string | null
}

/**
 * Format hours to human-readable time string (e.g., "4h", "24h", "7d")
 */
function formatHours(hours: number): string {
  if (hours < 24) {
    return `${hours}h`
  }
  const days = Math.floor(hours / 24)
  const remainingHours = hours % 24
  if (remainingHours === 0) {
    return `${days}d`
  }
  return `${hours}h / ${days}d`
}

/**
 * Get severity color for RTO value
 */
function getRtoSeverityColor(rtoHours: number): 'green' | 'yellow' | 'red' {
  if (rtoHours <= 4) return 'green'
  if (rtoHours <= 24) return 'yellow'
  return 'red'
}

/**
 * Calculate average of values
 */
function calculateAverage(values: number[]): string {
  if (values.length === 0) return '0h'
  const sum = values.reduce((acc, val) => acc + val, 0)
  const avg = Math.round(sum / values.length)
  return formatHours(avg)
}

export default function BcmPage(): JSX.Element {
  const { data: biaData, isLoading: isBiaLoading, error: biaError } = useBusinessImpactAnalyses()
  const { data: assetData, isLoading: isAssetLoading } = useAssets()

  // Merge BIA data with process asset names
  const enrichedBiaData: BIAWithProcessName[] = useMemo(() => {
    if (!biaData || !assetData) return []

    const assetMap = new Map(assetData.map((asset) => [asset.id, asset]))

    return biaData.map((bia) => {
      const processAsset = assetMap.get(bia.process_asset_id)
      return {
        ...bia,
        processName: processAsset?.name ?? null,
      }
    })
  }, [biaData, assetData])

  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    const rtoValues = enrichedBiaData.map((bia) => bia.rto_hours)
    const rpoValues = enrichedBiaData.map((bia) => bia.rpo_hours)

    return {
      totalBias: enrichedBiaData.length,
      averageRto: calculateAverage(rtoValues),
      averageRpo: calculateAverage(rpoValues),
    }
  }, [enrichedBiaData])

  const isLoading = isBiaLoading || isAssetLoading

  if (biaError) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Business Continuity Management</h1>
            <p className="mt-2 text-sm text-gray-600">
              BSI 200-4: Geschäftskontinuität und Notfallmanagement
            </p>
          </div>
        </div>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              <p>Fehler beim Laden der Daten: {biaError.message}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Business Continuity Management</h1>
          <p className="mt-2 text-sm text-gray-600">
            BSI 200-4: Geschäftskontinuität und Notfallmanagement
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700">Gesamt BIAs</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            ) : (
              <div className="text-2xl font-bold">{summaryStats.totalBias}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700">
              Ø RTO (Recovery Time Objective)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            ) : (
              <div className="text-2xl font-bold text-blue-600">{summaryStats.averageRto}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700">
              Ø RPO (Recovery Point Objective)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            ) : (
              <div className="text-2xl font-bold text-blue-600">{summaryStats.averageRpo}</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* BIA Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Business Impact Analysen</CardTitle>
          <CardDescription>Übersicht aller erfassten Geschäftsprozesse mit RTO/RPO</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          ) : enrichedBiaData.length === 0 ? (
            <div className="py-12 text-center">
              <Clock className="mx-auto h-12 w-12 text-gray-300" />
              <p className="mt-4 text-gray-600">Keine Business Impact Analysen erfasst</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-40">Prozess</TableHead>
                    <TableHead className="text-center">RTO (Stunden)</TableHead>
                    <TableHead className="text-center">RPO (Stunden)</TableHead>
                    <TableHead className="text-center">MTPD (Stunden)</TableHead>
                    <TableHead>Auswirkung</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enrichedBiaData.map((bia) => {
                    const rtoSeverity = getRtoSeverityColor(bia.rto_hours)
                    const severityColors = {
                      green: 'bg-green-50 text-green-700 border-green-200',
                      yellow: 'bg-yellow-50 text-yellow-700 border-yellow-200',
                      red: 'bg-red-50 text-red-700 border-red-200',
                    }

                    return (
                      <TableRow key={bia.id}>
                        <TableCell className="font-medium">
                          {bia.processName || 'Unbekannter Prozess'}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant="outline"
                            className={cn('font-mono text-sm', severityColors[rtoSeverity])}
                          >
                            {formatHours(bia.rto_hours)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="font-mono text-sm">
                            {formatHours(bia.rpo_hours)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {bia.mtpd_hours !== null ? (
                            <Badge variant="outline" className="font-mono text-sm">
                              {formatHours(bia.mtpd_hours)}
                            </Badge>
                          ) : (
                            <span className="text-sm text-gray-400">—</span>
                          )}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-sm text-gray-600">
                          {bia.impact_description || '—'}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

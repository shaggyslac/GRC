import { useState, useMemo } from 'react'
import {
  AlertTriangle,
  TrendingUp,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useRiskAssessments } from '@/hooks/useRisks'
import { useAssets } from '@/hooks/useAssets'
import type { RiskLevel, RiskLikelihood, RiskImpact } from '@/types/enums'
import type { Database } from '@/types/database'

type RiskAssessment = Database['public']['Tables']['risk_assessments']['Row']
type Asset = Database['public']['Tables']['assets']['Row']

// Helper functions for labels
const getRiskLevelLabel = (level: RiskLevel): string => {
  const labels: Record<RiskLevel, string> = {
    gering: 'Gering',
    mittel: 'Mittel',
    hoch: 'Hoch',
    sehr_hoch: 'Sehr Hoch',
  }
  return labels[level] ?? level
}

const getRiskLevelColor = (level: RiskLevel): string => {
  const colors: Record<RiskLevel, string> = {
    gering: 'bg-green-100 text-green-800',
    mittel: 'bg-yellow-100 text-yellow-800',
    hoch: 'bg-orange-100 text-orange-800',
    sehr_hoch: 'bg-red-100 text-red-800',
  }
  return colors[level] ?? 'bg-gray-100 text-gray-800'
}

const getLikelihoodLabel = (likelihood: RiskLikelihood): string => {
  const labels: Record<RiskLikelihood, string> = {
    sehr_gering: 'Sehr Gering',
    gering: 'Gering',
    mittel: 'Mittel',
    hoch: 'Hoch',
    sehr_hoch: 'Sehr Hoch',
  }
  return labels[likelihood] ?? likelihood
}

const getImpactLabel = (impact: RiskImpact): string => {
  const labels: Record<RiskImpact, string> = {
    sehr_gering: 'Sehr Gering',
    gering: 'Gering',
    mittel: 'Mittel',
    hoch: 'Hoch',
    sehr_hoch: 'Sehr Hoch',
  }
  return labels[impact] ?? impact
}

const getTreatmentStrategyLabel = (strategy: string): string => {
  const labels: Record<string, string> = {
    vermeiden: 'Vermeiden',
    vermindern: 'Vermindern',
    uebertragen: 'Übertragen',
    akzeptieren: 'Akzeptieren',
  }
  return labels[strategy] ?? strategy
}

// Simple 5x5 Risk Matrix
interface RiskMatrixProps {
  risks: RiskAssessment[]
}

function RiskMatrix({ risks }: RiskMatrixProps) {
  const levels = ['sehr_gering', 'gering', 'mittel', 'hoch', 'sehr_hoch'] as const
  const levelLabels: Record<string, string> = {
    sehr_gering: 'Sehr Gering',
    gering: 'Gering',
    mittel: 'Mittel',
    hoch: 'Hoch',
    sehr_hoch: 'Sehr Hoch',
  }

  // Count risks by likelihood and impact
  const riskCounts = new Map<string, number>()
  risks.forEach((risk) => {
    if (risk.likelihood && risk.impact) {
      const key = `${risk.likelihood}:${risk.impact}`
      riskCounts.set(key, (riskCounts.get(key) ?? 0) + 1)
    }
  })

  // Determine cell color based on position (higher impact * higher likelihood = more red)
  const getCellColor = (
    likelihood: typeof levels[number],
    impact: typeof levels[number]
  ): string => {
    const likelihoodIndex = levels.indexOf(likelihood)
    const impactIndex = levels.indexOf(impact)
    const riskScore = (likelihoodIndex + 1) * (impactIndex + 1)

    if (riskScore >= 20) return 'bg-red-100'
    if (riskScore >= 12) return 'bg-orange-100'
    if (riskScore >= 6) return 'bg-yellow-100'
    return 'bg-green-100'
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            <th className="border border-gray-300 bg-gray-50 p-2 font-medium">
              Eintrittswahrscheinlichkeit / Schadensausmaß
            </th>
            {levels.map((level) => (
              <th
                key={level}
                className="border border-gray-300 bg-gray-50 p-2 font-medium"
              >
                {levelLabels[level]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {levels.map((likelihood) => (
            <tr key={likelihood}>
              <td className="border border-gray-300 bg-gray-50 p-2 font-medium">
                {levelLabels[likelihood]}
              </td>
              {levels.map((impact) => {
                const count = riskCounts.get(`${likelihood}:${impact}`) ?? 0
                return (
                  <td
                    key={`${likelihood}:${impact}`}
                    className={cn(
                      'border border-gray-300 p-2 text-center font-medium',
                      getCellColor(likelihood, impact)
                    )}
                  >
                    {count > 0 && count}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface RiskAssessmentWithAsset extends RiskAssessment {
  asset?: Asset | null
}

export function RisikenPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterLevel, setFilterLevel] = useState<RiskLevel | 'alle'>('alle')

  const risks = useRiskAssessments()
  const assets = useAssets()

  // Create a map of assets for quick lookup
  const assetMap = useMemo(() => {
    const map = new Map<string, Asset>()
    if (assets.data) {
      assets.data.forEach((a) => map.set(a.id, a))
    }
    return map
  }, [assets.data])

  // Enrich risks with asset data
  const enrichedRisks = useMemo(() => {
    if (!risks.data) return []
    return risks.data.map((risk) => ({
      ...risk,
      asset: assetMap.get(risk.asset_id ?? '') ?? null,
    }))
  }, [risks.data, assetMap])

  // Filter and search
  const filteredRisks = useMemo(() => {
    return enrichedRisks.filter((risk) => {
      // Search filter
      const searchLower = searchTerm.toLowerCase()
      const matchesSearch =
        risk.title.toLowerCase().includes(searchLower) ||
        risk.description?.toLowerCase().includes(searchLower) ||
        risk.asset?.name.toLowerCase().includes(searchLower)

      // Risk level filter
      const matchesLevel =
        filterLevel === 'alle' || risk.risk_level === filterLevel

      return matchesSearch && matchesLevel
    })
  }, [enrichedRisks, searchTerm, filterLevel])

  // Calculate summary stats
  const stats = useMemo(() => {
    if (!enrichedRisks) return { total: 0, highAndCritical: 0, averageLevel: 0 }

    const total = enrichedRisks.length
    const highAndCritical = enrichedRisks.filter((r) =>
      ['hoch', 'sehr_hoch'].includes(r.risk_level ?? '')
    ).length

    // Calculate average risk level (0-4 scale: gering=1, mittel=2, hoch=3, sehr_hoch=4)
    const levelScores: Record<RiskLevel, number> = {
      gering: 1,
      mittel: 2,
      hoch: 3,
      sehr_hoch: 4,
    }

    const totalScore = enrichedRisks.reduce((sum, r) => {
      return sum + (levelScores[r.risk_level as RiskLevel] ?? 0)
    }, 0)

    const averageLevel =
      total > 0 ? Math.round((totalScore / total) * 100) / 100 : 0

    return { total, highAndCritical, averageLevel }
  }, [enrichedRisks])

  const isLoading = risks.isLoading || assets.isLoading
  const hasError = risks.error || assets.error

  if (hasError) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Risikomanagement</h1>
          <p className="text-sm text-muted-foreground">
            Risikoidentifikation, -analyse und -bewertung
          </p>
        </div>
        <Card className="border-red-200 bg-red-50 p-6">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <p className="text-red-800">
              Fehler beim Laden der Daten. Bitte versuchen Sie es später erneut.
            </p>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Risikomanagement</h1>
        <p className="text-sm text-muted-foreground">
          Risikoidentifikation, -analyse und -bewertung
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Risiken gesamt</p>
              <p className="mt-2 text-3xl font-bold">{stats.total}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-blue-500" />
          </div>
        </Card>
        <Card
          className={cn(
            'p-6',
            stats.highAndCritical > 0 && 'border-red-200 bg-red-50'
          )}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Hoch / Sehr Hoch
              </p>
              <p
                className={cn(
                  'mt-2 text-3xl font-bold',
                  stats.highAndCritical > 0 && 'text-red-600'
                )}
              >
                {stats.highAndCritical}
              </p>
            </div>
            <AlertTriangle
              className={cn(
                'h-8 w-8',
                stats.highAndCritical > 0 ? 'text-red-500' : 'text-gray-400'
              )}
            />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Ø Risikoniveau
              </p>
              <p className="mt-2 text-3xl font-bold">{stats.averageLevel}</p>
            </div>
            <TrendingUp className="h-8 w-8 text-purple-500" />
          </div>
        </Card>
      </div>

      {/* Risk Matrix */}
      {!isLoading && enrichedRisks.length > 0 && (
        <Card className="p-6">
          <h3 className="mb-4 text-lg font-semibold">Risikoverteilungsmatrix</h3>
          <RiskMatrix risks={enrichedRisks} />
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="block text-sm font-medium mb-2">Suche</label>
          <Input
            placeholder="Nach Titel, Asset oder Beschreibung suchen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-48">
          <label className="block text-sm font-medium mb-2">Risikostufe</label>
          <Select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value as RiskLevel | 'alle')}
            options={[
              { value: 'alle', label: 'Alle Stufen' },
              { value: 'gering', label: 'Gering' },
              { value: 'mittel', label: 'Mittel' },
              { value: 'hoch', label: 'Hoch' },
              { value: 'sehr_hoch', label: 'Sehr Hoch' },
            ]}
          />
        </div>
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titel</TableHead>
                <TableHead>Asset</TableHead>
                <TableHead>Eintrittswahrscheinlichkeit</TableHead>
                <TableHead>Schadensausmaß</TableHead>
                <TableHead>Risikostufe</TableHead>
                <TableHead>Behandlungsstrategie</TableHead>
                <TableHead>Restrisiko</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-muted-foreground">Laden...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredRisks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center">
                    <p className="text-muted-foreground">Keine Risiken gefunden</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredRisks.map((risk) => (
                  <TableRow key={risk.id}>
                    <TableCell className="font-medium">
                      {risk.title}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {risk.asset?.name ?? '—'}
                    </TableCell>
                    <TableCell className="text-sm">
                      {getLikelihoodLabel(
                        risk.likelihood as RiskLikelihood
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {getImpactLabel(risk.impact as RiskImpact)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={cn(
                          'font-medium',
                          getRiskLevelColor(risk.risk_level as RiskLevel)
                        )}
                        variant="outline"
                      >
                        {getRiskLevelLabel(risk.risk_level as RiskLevel)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {risk.treatment_strategy
                        ? getTreatmentStrategyLabel(
                            risk.treatment_strategy
                          )
                        : '—'}
                    </TableCell>
                    <TableCell className="text-sm">
                      {risk.residual_risk_level
                        ? getRiskLevelLabel(
                            risk.residual_risk_level as RiskLevel
                          )
                        : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Results summary */}
      {!isLoading && filteredRisks.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {filteredRisks.length} von {stats.total} Risiken angezeigt
        </p>
      )}
    </div>
  )
}

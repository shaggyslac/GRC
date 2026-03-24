import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { AlertTriangle, Loader2, Star, TrendingUp } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import { useKpiSnapshotsHistory, useLatestKpiSnapshot } from '../hooks/useKpiSnapshots'
import type { Database } from '@grc/shared/types/database'

type KpiSnapshot = Database['public']['Tables']['kpi_snapshots']['Row']

/**
 * Format percentage for display
 */
function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return `${Math.round(value)}%`
}

/**
 * Format maturity level as text and stars
 */
function formatMaturityLevel(level: number | null | undefined): {
  text: string
  stars: number
} {
  if (level === null || level === undefined) {
    return { text: '—', stars: 0 }
  }
  const levelMap: Record<number, string> = {
    1: 'Ad-hoc',
    2: 'Wiederholbar',
    3: 'Standardisiert',
    4: 'Gemessen',
    5: 'Optimiert',
  }
  return {
    text: levelMap[level] || `Level ${level}`,
    stars: level,
  }
}

/**
 * Format date for chart labels
 */
function formatChartDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('de-DE', { month: 'short', day: 'numeric' })
}

export default function KpisPage(): JSX.Element {
  const { data: historyData, isLoading: isHistoryLoading, error: historyError } = useKpiSnapshotsHistory(12)
  const { data: latestKpi, isLoading: isLatestLoading } = useLatestKpiSnapshot()

  // Transform data for charts
  const chartData = useMemo(() => {
    if (!historyData) return []
    return historyData.map((snapshot) => ({
      date: formatChartDate(snapshot.snapshot_date),
      fullDate: snapshot.snapshot_date,
      implementationRate: snapshot.measure_implementation_rate,
      controlEffectiveness: snapshot.control_effectiveness_rate,
      openFindings: snapshot.open_findings_count,
      overdueeMeasures: snapshot.overdue_measures_count,
      riskScore: snapshot.risk_score_avg,
      maturityLevel: snapshot.maturity_level,
    }))
  }, [historyData])

  const isLoading = isHistoryLoading || isLatestLoading

  if (historyError) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">KPI-Dashboard</h1>
            <p className="mt-2 text-sm text-gray-600">
              Überblick über Schlüsselmetriken und Trends
            </p>
          </div>
        </div>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              <p>Fehler beim Laden der KPI-Daten: {historyError.message}</p>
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
          <h1 className="text-3xl font-bold tracking-tight">KPI-Dashboard</h1>
          <p className="mt-2 text-sm text-gray-600">
            Überblick über Schlüsselmetriken und Trends
          </p>
        </div>
      </div>

      {/* Current KPI Cards */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          {/* Umsetzungsgrad */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-700">Umsetzungsgrad</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {formatPercent(latestKpi?.measure_implementation_rate)}
              </div>
              <p className="mt-1 text-xs text-gray-500">der Maßnahmen</p>
            </CardContent>
          </Card>

          {/* Kontroll-Effektivität */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-700">Kontroll-Effektivität</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {formatPercent(latestKpi?.control_effectiveness_rate)}
              </div>
              <p className="mt-1 text-xs text-gray-500">Erfolgsquote</p>
            </CardContent>
          </Card>

          {/* Reifegrad */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-700">Reifegrad</CardTitle>
            </CardHeader>
            <CardContent>
              {latestKpi ? (
                <>
                  <div className="text-2xl font-bold">
                    {formatMaturityLevel(latestKpi.maturity_level).text}
                  </div>
                  <div className="mt-2 flex gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          'h-4 w-4',
                          i < formatMaturityLevel(latestKpi.maturity_level).stars
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-300'
                        )}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-2xl font-bold">—</div>
              )}
            </CardContent>
          </Card>

          {/* Offene Findings */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-700">Offene Findings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {latestKpi?.open_findings_count ?? '—'}
              </div>
              <p className="mt-1 text-xs text-gray-500">noch zu beheben</p>
            </CardContent>
          </Card>

          {/* Überfällige Maßnahmen */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-700">Überfällige Maßnahmen</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {latestKpi?.overdue_measures_count ?? '—'}
              </div>
              <p className="mt-1 text-xs text-gray-500">Maßnahmen</p>
            </CardContent>
          </Card>

          {/* Risikoscore */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-700">Risikoscore (Ø)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">
                {latestKpi?.risk_score_avg ? `${latestKpi.risk_score_avg.toFixed(1)}` : '—'}
              </div>
              <p className="mt-1 text-xs text-gray-500">Durchschnitt</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Trend Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Implementation & Control Effectiveness Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5" />
              Umsetzungs- & Effektivitätstrend
            </CardTitle>
            <CardDescription>Prozentuale Entwicklung über Zeit</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading || chartData.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis
                    domain={[0, 100]}
                    label={{ value: 'Prozent (%)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip
                    formatter={(value: number) => `${Math.round(value)}%`}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc' }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="implementationRate"
                    stroke="#3b82f6"
                    name="Umsetzungsgrad"
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="controlEffectiveness"
                    stroke="#10b981"
                    name="Kontroll-Effektivität"
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Findings & Overdue Measures Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5" />
              Befunde & Überfällige Maßnahmen
            </CardTitle>
            <CardDescription>Absolute Zahlen über Zeit</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading || chartData.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis label={{ value: 'Anzahl', angle: -90, position: 'insideLeft' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc' }}
                  />
                  <Legend />
                  <Bar dataKey="openFindings" fill="#ef4444" name="Offene Findings" />
                  <Bar dataKey="overdueeMeasures" fill="#f97316" name="Überfällige Maßnahmen" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Maturity Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Star className="h-5 w-5" />
            Reifegrad-Entwicklung
          </CardTitle>
          <CardDescription>Maturity Level Progression</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading || chartData.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis
                  domain={[0, 5]}
                  label={{ value: 'Level (1-5)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  formatter={(value: number) => `Level ${value}`}
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc' }}
                />
                <Area
                  type="monotone"
                  dataKey="maturityLevel"
                  fill="#fbbf24"
                  stroke="#f59e0b"
                  name="Reifegrad"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Risk Score Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="h-5 w-5" />
            Durchschnittlicher Risikoscore
          </CardTitle>
          <CardDescription>Risikobewertung über Zeit</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading || chartData.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis label={{ value: 'Risikoscore', angle: -90, position: 'insideLeft' }} />
                <Tooltip
                  formatter={(value: number) => value.toFixed(2)}
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc' }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="riskScore"
                  stroke="#8b5cf6"
                  name="Risikoscore (Ø)"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

import { Card, CardContent, CardHeader, CardTitle } from '@grc/shared/ui'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import type { AssetStats } from '../hooks/useDashboardData'
import type { AssetLayer } from '@grc/shared/types'

interface AssetLayerChartProps {
  data: AssetStats | undefined
  loading: boolean
}

const LAYER_LABELS: Record<AssetLayer, string> = {
  geschaeftsprozess: 'Geschäftsprozesse',
  granularer_prozess: 'Gran. Prozesse',
  informationswert: 'Informationswerte',
  anwendung: 'Anwendungen',
  dienstleister: 'Dienstleister',
  it_system: 'IT-Systeme',
  raeumlichkeit: 'Räumlichkeiten',
}

const LAYER_ORDER: AssetLayer[] = [
  'geschaeftsprozess',
  'granularer_prozess',
  'informationswert',
  'anwendung',
  'dienstleister',
  'it_system',
  'raeumlichkeit',
]

export function AssetLayerChart({ data, loading }: AssetLayerChartProps) {
  const chartData = LAYER_ORDER.map((layer) => ({
    layer: LAYER_LABELS[layer],
    count: data?.byLayer[layer] ?? 0,
  }))

  const hasData = chartData.some((d) => d.count > 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Assets nach Schicht</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex h-[250px] items-center justify-center">
            <div className="h-40 w-full animate-pulse rounded bg-muted" />
          </div>
        ) : !hasData ? (
          <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
            Noch keine Assets erfasst
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData} layout="vertical" barSize={20}>
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
              <YAxis
                type="category"
                dataKey="layer"
                width={120}
                tick={{ fontSize: 11 }}
              />
              <Tooltip
                formatter={(value: number) => [`${value} Assets`, '']}
              />
              <Bar
                dataKey="count"
                fill="oklch(0.37 0.09 285)"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}

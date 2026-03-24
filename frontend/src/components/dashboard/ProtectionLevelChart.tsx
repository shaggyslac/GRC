import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import type { ProtectionStats } from '@/hooks/useDashboardData'

interface ProtectionLevelChartProps {
  data: ProtectionStats | undefined
  loading: boolean
}

const PROTECTION_COLORS = {
  normal: '#22c55e',
  hoch: '#f59e0b',
  sehr_hoch: '#ef4444',
}

export function ProtectionLevelChart({ data, loading }: ProtectionLevelChartProps) {
  const chartData = data
    ? [
        {
          dimension: 'Vertraulichkeit',
          Normal: data.vertraulichkeit.normal,
          Hoch: data.vertraulichkeit.hoch,
          'Sehr hoch': data.vertraulichkeit.sehr_hoch,
        },
        {
          dimension: 'Integrität',
          Normal: data.integritaet.normal,
          Hoch: data.integritaet.hoch,
          'Sehr hoch': data.integritaet.sehr_hoch,
        },
        {
          dimension: 'Verfügbarkeit',
          Normal: data.verfuegbarkeit.normal,
          Hoch: data.verfuegbarkeit.hoch,
          'Sehr hoch': data.verfuegbarkeit.sehr_hoch,
        },
      ]
    : []

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Schutzbedarf-Verteilung</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex h-[250px] items-center justify-center">
            <div className="h-40 w-full animate-pulse rounded bg-muted" />
          </div>
        ) : chartData.length === 0 || chartData.every(d => d.Normal === 0 && d.Hoch === 0 && d['Sehr hoch'] === 0) ? (
          <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
            Noch keine Assets mit Schutzbedarf bewertet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData} barGap={2}>
              <XAxis
                dataKey="dimension"
                tick={{ fontSize: 12 }}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend
                formatter={(value: string) => (
                  <span className="text-xs">{value}</span>
                )}
              />
              <Bar dataKey="Normal" fill={PROTECTION_COLORS.normal} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Hoch" fill={PROTECTION_COLORS.hoch} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Sehr hoch" fill={PROTECTION_COLORS.sehr_hoch} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'
import type { MeasureStats } from '@/hooks/useDashboardData'

interface MeasureStatusChartProps {
  data: MeasureStats | undefined
  loading: boolean
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  geplant: { label: 'Geplant', color: '#6366f1' },
  in_umsetzung: { label: 'In Umsetzung', color: '#f59e0b' },
  umgesetzt: { label: 'Umgesetzt', color: '#22c55e' },
  entbehrlich: { label: 'Entbehrlich', color: '#94a3b8' },
}

export function MeasureStatusChart({ data, loading }: MeasureStatusChartProps) {
  const chartData = data
    ? Object.entries(data.byStatus)
        .filter(([_, count]) => count > 0)
        .map(([status, count]) => ({
          name: STATUS_CONFIG[status]?.label ?? status,
          value: count,
          color: STATUS_CONFIG[status]?.color ?? '#94a3b8',
        }))
    : []

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Maßnahmen-Status</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex h-[250px] items-center justify-center">
            <div className="h-32 w-32 animate-pulse rounded-full bg-muted" />
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
            Noch keine Maßnahmen vorhanden
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={3}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [`${value} Maßnahmen`, '']}
              />
              <Legend
                formatter={(value: string) => (
                  <span className="text-xs text-foreground">{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}

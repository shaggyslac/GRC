import { Card, CardContent, CardHeader, CardTitle } from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { RiskLikelihood, RiskImpact } from '@grc/shared/types'

const LIKELIHOOD_LABELS: Record<RiskLikelihood, string> = {
  sehr_gering: 'Sehr gering',
  gering: 'Gering',
  mittel: 'Mittel',
  hoch: 'Hoch',
  sehr_hoch: 'Sehr hoch',
}

const IMPACT_LABELS: Record<RiskImpact, string> = {
  sehr_gering: 'Sehr gering',
  gering: 'Gering',
  mittel: 'Mittel',
  hoch: 'Hoch',
  sehr_hoch: 'Sehr hoch',
}

const LIKELIHOODS: RiskLikelihood[] = ['sehr_hoch', 'hoch', 'mittel', 'gering', 'sehr_gering']
const IMPACTS: RiskImpact[] = ['sehr_gering', 'gering', 'mittel', 'hoch', 'sehr_hoch']

function getCellColor(li: number, ii: number): string {
  const score = (4 - li) * 4 + ii * 4
  // Simplified risk scoring for visual display
  const riskValue = (4 - li + ii) / 2
  if (riskValue >= 3.5) return 'bg-risk-critical/20 text-risk-critical'
  if (riskValue >= 2.5) return 'bg-risk-high/20 text-risk-high'
  if (riskValue >= 1.5) return 'bg-risk-medium/20 text-risk-medium'
  return 'bg-risk-low/20 text-risk-low'
}

export function RiskMatrix() {
  const { data: risks, isLoading } = useQuery({
    queryKey: ['dashboard', 'risk-matrix'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('risk_assessments')
        .select('likelihood, impact')

      if (error) throw error
      return data ?? []
    },
  })

  // Build matrix counts
  const matrix: Record<string, number> = {}
  for (const risk of risks ?? []) {
    const key = `${risk.likelihood}-${risk.impact}`
    matrix[key] = (matrix[key] ?? 0) + 1
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Risikomatrix</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-[300px] items-center justify-center">
            <div className="h-48 w-48 animate-pulse rounded bg-muted" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[400px]">
              {/* Y-axis label */}
              <div className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Eintrittswahrscheinlichkeit ↑
              </div>
              <div className="flex gap-1">
                {/* Y-axis labels */}
                <div className="flex w-16 shrink-0 flex-col gap-1">
                  {LIKELIHOODS.map((l) => (
                    <div
                      key={l}
                      className="flex h-12 items-center justify-end pr-2 text-[10px] text-muted-foreground"
                    >
                      {LIKELIHOOD_LABELS[l]}
                    </div>
                  ))}
                </div>

                {/* Grid */}
                <div className="flex flex-1 flex-col gap-1">
                  {LIKELIHOODS.map((l, li) => (
                    <div key={l} className="flex gap-1">
                      {IMPACTS.map((imp, ii) => {
                        const count = matrix[`${l}-${imp}`] ?? 0
                        return (
                          <div
                            key={`${l}-${imp}`}
                            className={cn(
                              'flex h-12 flex-1 items-center justify-center rounded-md text-sm font-semibold transition-all',
                              getCellColor(li, ii),
                              count > 0 && 'ring-1 ring-foreground/10'
                            )}
                            title={`${LIKELIHOOD_LABELS[l]} / ${IMPACT_LABELS[imp]}: ${count} Risiken`}
                          >
                            {count > 0 ? count : ''}
                          </div>
                        )
                      })}
                    </div>
                  ))}

                  {/* X-axis labels */}
                  <div className="flex gap-1">
                    {IMPACTS.map((imp) => (
                      <div
                        key={imp}
                        className="flex flex-1 justify-center pt-1 text-[10px] text-muted-foreground"
                      >
                        {IMPACT_LABELS[imp]}
                      </div>
                    ))}
                  </div>
                  <div className="mt-0.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Schadensausmaß →
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

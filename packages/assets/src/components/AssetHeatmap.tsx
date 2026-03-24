import { useMemo } from 'react'
import { cn } from '@grc/shared/lib/utils'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@grc/shared/ui'
import type { Asset } from '@grc/shared/types/domain'
import type { ProtectionLevel, ProtectionGoal } from '@grc/shared/types/enums'
import type { ProtectionAssessment } from '../hooks/useProtectionAssessments'

interface AssetHeatmapProps {
  assets: Asset[]
  assessments: ProtectionAssessment[]
}

const LAYER_ROWS: { layer: string; label: string }[] = [
  { layer: 'grouped_process', label: 'Gruppierte Prozesse' },
  { layer: 'granularer_prozess', label: 'Granulare Prozesse' },
  { layer: 'informationswert', label: 'Informationswerte' },
  { layer: 'anwendung', label: 'Anwendungen' },
  { layer: 'it_system', label: 'IT-Systeme' },
  { layer: 'raeumlichkeit', label: 'Räumlichkeiten' },
]

const GOALS: { key: ProtectionGoal; label: string }[] = [
  { key: 'vertraulichkeit', label: 'C' },
  { key: 'integritaet', label: 'I' },
  { key: 'verfuegbarkeit', label: 'A' },
  { key: 'authentizitaet', label: 'AU' },
]

function getLevelColor(level: ProtectionLevel | null): string {
  switch (level) {
    case 'sehr_hoch': return 'bg-red-200 text-red-900'
    case 'hoch': return 'bg-amber-200 text-amber-900'
    case 'normal': return 'bg-emerald-200 text-emerald-900'
    default: return 'bg-gray-100 text-gray-500'
  }
}

interface CellData {
  assessed: number
  total: number
  dominantLevel: ProtectionLevel | null
}

export function AssetHeatmap({ assets, assessments }: AssetHeatmapProps) {
  const heatmapData = useMemo(() => {
    const result: Record<string, Record<ProtectionGoal, CellData>> = {}

    // Build assessment lookup: asset_id -> goal -> assessment
    const assessmentMap = new Map<string, Map<ProtectionGoal, ProtectionAssessment>>()
    for (const a of assessments) {
      if (!assessmentMap.has(a.asset_id)) {
        assessmentMap.set(a.asset_id, new Map())
      }
      assessmentMap.get(a.asset_id)!.set(a.protection_goal, a)
    }

    for (const row of LAYER_ROWS) {
      const layerAssets = assets.filter((a) => {
        const normalizedLayer = a.layer === 'geschaeftsprozess' ? 'grouped_process' : a.layer
        return normalizedLayer === row.layer
      })

      const goalData: Record<ProtectionGoal, CellData> = {} as Record<ProtectionGoal, CellData>

      for (const goal of GOALS) {
        let assessed = 0
        const levelCounts: Record<ProtectionLevel, number> = { normal: 0, hoch: 0, sehr_hoch: 0 }

        for (const asset of layerAssets) {
          const assetAssessments = assessmentMap.get(asset.id)
          const goalAssessment = assetAssessments?.get(goal.key)
          if (goalAssessment) {
            assessed++
            levelCounts[goalAssessment.level]++
          }
        }

        // Dominant level = highest occurring level
        let dominantLevel: ProtectionLevel | null = null
        if (assessed > 0) {
          if (levelCounts.sehr_hoch > 0) dominantLevel = 'sehr_hoch'
          else if (levelCounts.hoch > 0) dominantLevel = 'hoch'
          else dominantLevel = 'normal'
        }

        goalData[goal.key] = { assessed, total: layerAssets.length, dominantLevel }
      }

      result[row.layer] = goalData
    }

    return result
  }, [assets, assessments])

  return (
    <TooltipProvider delayDuration={200}>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="px-4 py-2.5 text-left font-semibold text-gray-700">Ebene</th>
              {GOALS.map((g) => (
                <th key={g.key} className="px-4 py-2.5 text-center font-semibold text-gray-700">
                  {g.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {LAYER_ROWS.map((row) => {
              const layerCount = assets.filter((a) => {
                const nl = a.layer === 'geschaeftsprozess' ? 'grouped_process' : a.layer
                return nl === row.layer
              }).length

              return (
                <tr key={row.layer} className="border-b last:border-b-0">
                  <td className="px-4 py-2.5 font-medium text-gray-700">
                    {row.label}
                    <span className="ml-1.5 text-xs text-gray-400">({layerCount})</span>
                  </td>
                  {GOALS.map((goal) => {
                    const cellData = heatmapData[row.layer]?.[goal.key]
                    if (!cellData) return <td key={goal.key} className="px-4 py-2.5" />

                    const pct = cellData.total > 0 ? Math.round((cellData.assessed / cellData.total) * 100) : 0

                    return (
                      <td key={goal.key} className="px-4 py-2.5 text-center">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span
                              className={cn(
                                'inline-flex min-w-[80px] items-center justify-center rounded-md px-2 py-1 text-xs font-medium',
                                getLevelColor(cellData.dominantLevel)
                              )}
                            >
                              {cellData.assessed === 0 ? (
                                '—'
                              ) : (
                                `${cellData.assessed}/${cellData.total} (${pct}%)`
                              )}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs">
                              {cellData.assessed} von {cellData.total} bewertet
                              {cellData.dominantLevel && ` — Max: ${cellData.dominantLevel}`}
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </TooltipProvider>
  )
}

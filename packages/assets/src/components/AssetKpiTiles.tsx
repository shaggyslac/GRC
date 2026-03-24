import { useMemo } from 'react'
import { Card } from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import type { Asset } from '@grc/shared/types/domain'
import type { ProtectionAssessment } from '../hooks/useProtectionAssessments'

interface AssetKpiTilesProps {
  assets: Asset[]
  assessments: ProtectionAssessment[]
}

interface KpiTile {
  label: string
  value: number
  sublabel?: string
  color: string
  bgColor: string
}

export function AssetKpiTiles({ assets, assessments }: AssetKpiTilesProps) {
  const tiles = useMemo((): KpiTile[] => {
    const total = assets.length
    const grouped = assets.filter((a) => a.layer === 'grouped_process' || a.layer === 'geschaeftsprozess').length
    const granular = assets.filter((a) => a.layer === 'granularer_prozess').length
    const apps = assets.filter((a) => a.layer === 'anwendung').length
    const itSystems = assets.filter((a) => a.layer === 'it_system').length
    const info = assets.filter((a) => a.layer === 'informationswert').length

    // Assets with at least one assessment
    const assessedAssetIds = new Set(assessments.map((a) => a.asset_id))
    // Fully assessed = has all 4 protection goals assessed
    const assessmentCountByAsset = new Map<string, number>()
    for (const a of assessments) {
      assessmentCountByAsset.set(a.asset_id, (assessmentCountByAsset.get(a.asset_id) ?? 0) + 1)
    }
    const fullyAssessed = [...assessmentCountByAsset.entries()].filter(([, count]) => count >= 4).length
    const unassessed = total - assessedAssetIds.size

    return [
      { label: 'Assets gesamt', value: total, color: 'text-blue-700', bgColor: 'bg-blue-50 border-blue-200' },
      { label: 'Gruppierte Prozesse', value: grouped, color: 'text-indigo-700', bgColor: 'bg-indigo-50 border-indigo-200' },
      { label: 'Granulare Prozesse', value: granular, color: 'text-violet-700', bgColor: 'bg-violet-50 border-violet-200' },
      { label: 'Informationswerte', value: info, color: 'text-cyan-700', bgColor: 'bg-cyan-50 border-cyan-200' },
      { label: 'Vollständig bewertet', value: fullyAssessed, sublabel: `von ${total}`, color: 'text-emerald-700', bgColor: 'bg-emerald-50 border-emerald-200' },
      { label: 'Ohne Bewertung', value: unassessed, sublabel: unassessed > 0 ? 'Aktion erforderlich' : undefined, color: unassessed > 0 ? 'text-red-700' : 'text-gray-700', bgColor: unassessed > 0 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200' },
    ]
  }, [assets, assessments])

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {tiles.map((tile) => (
        <Card key={tile.label} className={cn('border px-4 py-3', tile.bgColor)}>
          <p className="text-xs font-medium text-gray-500">{tile.label}</p>
          <p className={cn('mt-1 text-2xl font-bold', tile.color)}>{tile.value}</p>
          {tile.sublabel && <p className="mt-0.5 text-xs text-gray-500">{tile.sublabel}</p>}
        </Card>
      ))}
    </div>
  )
}

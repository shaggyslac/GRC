import { useMemo } from 'react'
import { cn } from '@grc/shared/lib/utils'
import type { Asset } from '@grc/shared/types/domain'
import type { AssetLayer } from '@grc/shared/types/enums'

interface AssetLayerFilterProps {
  assets: Asset[]
  selectedLayers: AssetLayer[]
  onToggleLayer: (layer: AssetLayer) => void
  onClearFilter: () => void
}

interface LayerTile {
  layer: AssetLayer
  label: string
  shortLabel: string
  count: number
  icon: string
}

const LAYER_CONFIG: { layer: AssetLayer; label: string; shortLabel: string; icon: string }[] = [
  { layer: 'grouped_process', label: 'Gruppierte Prozesse', shortLabel: 'Gruppiert', icon: '📦' },
  { layer: 'granularer_prozess', label: 'Granulare Prozesse', shortLabel: 'Granular', icon: '⚙️' },
  { layer: 'informationswert', label: 'Informationswerte', shortLabel: 'Info', icon: '📄' },
  { layer: 'anwendung', label: 'Anwendungen', shortLabel: 'Apps', icon: '💻' },
  { layer: 'idv', label: 'IDV', shortLabel: 'IDV', icon: '📊' },
  { layer: 'dienstleister', label: 'Dienstleister', shortLabel: 'Supplier', icon: '🏢' },
  { layer: 'it_system', label: 'IT-Systeme', shortLabel: 'IT-Sys', icon: '🖥️' },
  { layer: 'raeumlichkeit', label: 'Räumlichkeiten', shortLabel: 'Räume', icon: '🏗️' },
]

export function AssetLayerFilter({ assets, selectedLayers, onToggleLayer, onClearFilter }: AssetLayerFilterProps) {
  const tiles = useMemo((): LayerTile[] => {
    const countByLayer = new Map<string, number>()
    for (const asset of assets) {
      const layer = asset.layer === 'geschaeftsprozess' ? 'grouped_process' : asset.layer
      countByLayer.set(layer, (countByLayer.get(layer) ?? 0) + 1)
    }
    return LAYER_CONFIG.map((cfg) => ({
      ...cfg,
      count: countByLayer.get(cfg.layer) ?? 0,
    }))
  }, [assets])

  const totalCount = assets.length
  const isAllSelected = selectedLayers.length === 0

  return (
    <div className="flex flex-wrap gap-2">
      {/* "Alle" tile */}
      <button
        onClick={onClearFilter}
        className={cn(
          'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all',
          isAllSelected
            ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
            : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50'
        )}
      >
        <span className="text-base">📋</span>
        <span>Alle</span>
        <span className={cn(
          'ml-1 rounded-full px-1.5 py-0.5 text-xs font-bold',
          isAllSelected ? 'bg-blue-200 text-blue-800' : 'bg-gray-100 text-gray-600'
        )}>
          {totalCount}
        </span>
      </button>

      {/* Layer tiles */}
      {tiles.map((tile) => {
        const isActive = selectedLayers.includes(tile.layer)
        return (
          <button
            key={tile.layer}
            onClick={() => onToggleLayer(tile.layer)}
            className={cn(
              'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all',
              isActive
                ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50',
              tile.count === 0 && 'opacity-50'
            )}
          >
            <span className="text-base">{tile.icon}</span>
            <span className="hidden sm:inline">{tile.shortLabel}</span>
            <span className={cn(
              'ml-1 rounded-full px-1.5 py-0.5 text-xs font-bold',
              isActive ? 'bg-blue-200 text-blue-800' : 'bg-gray-100 text-gray-600'
            )}>
              {tile.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}

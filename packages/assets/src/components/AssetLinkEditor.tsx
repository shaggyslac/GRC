'use client'

import { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import { Search, Link2, X, Check, Trash2, ZoomIn, ZoomOut } from 'lucide-react'
import { Input, Badge, Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import type { Asset } from '@grc/shared/types/domain'
import type { AssetLayer, ProtectionLevel } from '@grc/shared/types/enums'
import type { Database } from '@grc/shared/types/database'

// ─── Types ──────────────────────────────────────────────────────────────

type Dependency = Database['public']['Tables']['asset_dependencies']['Row']

interface AssetLinkEditorProps {
  assets: Asset[]
  dependencies: Dependency[]
  onCreateLink: (sourceId: string, targetId: string, depType: string) => Promise<void>
  onDeleteLink: (dependencyId: string) => Promise<void>
  onSelectAsset: (assetId: string) => void
}

// ─── Column config (Athereon flow order) ────────────────────────────────

interface ColumnConfig {
  id: string
  layer: AssetLayer | AssetLayer[]
  label: string
  shortLabel: string
  color: string
  bgColor: string
  borderColor: string
}

const COLUMNS: ColumnConfig[] = [
  {
    id: 'info',
    layer: 'informationswert',
    label: 'Informationswerte',
    shortLabel: 'Info',
    color: 'text-cyan-800',
    bgColor: 'bg-cyan-50',
    borderColor: 'border-cyan-200',
  },
  {
    id: 'process',
    layer: ['granularer_prozess', 'grouped_process', 'geschaeftsprozess'],
    label: 'Prozesse',
    shortLabel: 'Proz',
    color: 'text-violet-800',
    bgColor: 'bg-violet-50',
    borderColor: 'border-violet-200',
  },
  {
    id: 'app',
    layer: ['anwendung', 'idv'],
    label: 'Anwendungen & IDV',
    shortLabel: 'Apps',
    color: 'text-blue-800',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
  },
  {
    id: 'it',
    layer: 'it_system',
    label: 'IT-Systeme',
    shortLabel: 'IT',
    color: 'text-slate-800',
    bgColor: 'bg-slate-50',
    borderColor: 'border-slate-200',
  },
  {
    id: 'facility',
    layer: 'raeumlichkeit',
    label: 'Räumlichkeiten',
    shortLabel: 'Räume',
    color: 'text-stone-800',
    bgColor: 'bg-stone-50',
    borderColor: 'border-stone-200',
  },
]

// ─── Helpers ────────────────────────────────────────────────────────────

function getLevelBg(level: ProtectionLevel): string {
  switch (level) {
    case 'sehr_hoch': return 'bg-red-500'
    case 'hoch': return 'bg-amber-500'
    case 'normal': return 'bg-emerald-500'
    default: return 'bg-gray-300'
  }
}

function matchesLayer(assetLayer: AssetLayer, columnLayer: AssetLayer | AssetLayer[]): boolean {
  if (Array.isArray(columnLayer)) return columnLayer.includes(assetLayer)
  return assetLayer === columnLayer
}

function getAutoDepType(sourceCol: string, targetCol: string): string {
  if (sourceCol === 'info' && targetCol === 'process') return 'verarbeitet_in'
  if (sourceCol === 'info' && targetCol === 'app') return 'gespeichert_in'
  if (sourceCol === 'process' && targetCol === 'app') return 'genutzt_von'
  if (sourceCol === 'app' && targetCol === 'it') return 'betrieben_auf'
  if (sourceCol === 'it' && targetCol === 'facility') return 'befindet_sich_in'
  return 'abhaengig_von'
}

// ─── Connection line component (SVG) ────────────────────────────────────

interface ConnectionLine {
  id: string
  depId: string
  sourceCardId: string
  targetCardId: string
  sourceCol: number
  targetCol: number
}

function ConnectionLines({
  connections,
  containerRef,
  hoveredConnection,
  onHoverConnection,
  onDeleteConnection,
}: {
  connections: ConnectionLine[]
  containerRef: React.RefObject<HTMLDivElement | null>
  hoveredConnection: string | null
  onHoverConnection: (id: string | null) => void
  onDeleteConnection: (depId: string) => void
}) {
  const [lines, setLines] = useState<
    { id: string; depId: string; x1: number; y1: number; x2: number; y2: number }[]
  >([])

  useEffect(() => {
    const calculate = () => {
      if (!containerRef.current) return
      const containerRect = containerRef.current.getBoundingClientRect()
      const scrollLeft = containerRef.current.scrollLeft
      const scrollTop = containerRef.current.scrollTop

      const newLines = connections
        .map((conn) => {
          const sourceEl = containerRef.current?.querySelector(`[data-card-id="${conn.sourceCardId}"]`)
          const targetEl = containerRef.current?.querySelector(`[data-card-id="${conn.targetCardId}"]`)
          if (!sourceEl || !targetEl) return null

          const sourceRect = sourceEl.getBoundingClientRect()
          const targetRect = targetEl.getBoundingClientRect()

          return {
            id: conn.id,
            depId: conn.depId,
            x1: sourceRect.right - containerRect.left + scrollLeft,
            y1: sourceRect.top + sourceRect.height / 2 - containerRect.top + scrollTop,
            x2: targetRect.left - containerRect.left + scrollLeft,
            y2: targetRect.top + targetRect.height / 2 - containerRect.top + scrollTop,
          }
        })
        .filter(Boolean) as { id: string; depId: string; x1: number; y1: number; x2: number; y2: number }[]

      setLines(newLines)
    }

    calculate()
    // Recalculate on scroll/resize
    const container = containerRef.current
    if (container) {
      container.addEventListener('scroll', calculate)
      window.addEventListener('resize', calculate)
    }
    const timer = setTimeout(calculate, 100) // After render settle

    return () => {
      if (container) container.removeEventListener('scroll', calculate)
      window.removeEventListener('resize', calculate)
      clearTimeout(timer)
    }
  }, [connections, containerRef])

  if (lines.length === 0) return null

  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 5 }}>
      {lines.map((line) => {
        const isHovered = hoveredConnection === line.id
        const dx = line.x2 - line.x1
        const cp = dx * 0.4
        const path = `M ${line.x1} ${line.y1} C ${line.x1 + cp} ${line.y1}, ${line.x2 - cp} ${line.y2}, ${line.x2} ${line.y2}`

        return (
          <g key={line.id}>
            {/* Hit area (wider, invisible) */}
            <path
              d={path}
              fill="none"
              stroke="transparent"
              strokeWidth={16}
              className="pointer-events-auto cursor-pointer"
              onMouseEnter={() => onHoverConnection(line.id)}
              onMouseLeave={() => onHoverConnection(null)}
              onClick={() => onDeleteConnection(line.depId)}
            />
            {/* Visible line */}
            <path
              d={path}
              fill="none"
              stroke={isHovered ? '#ef4444' : '#94a3b8'}
              strokeWidth={isHovered ? 2.5 : 1.5}
              strokeDasharray={isHovered ? '6 3' : 'none'}
              opacity={isHovered ? 1 : 0.5}
              className="transition-all"
            />
            {/* Delete icon on hover */}
            {isHovered && (
              <g
                transform={`translate(${(line.x1 + line.x2) / 2 - 8}, ${(line.y1 + line.y2) / 2 - 8})`}
                className="pointer-events-auto cursor-pointer"
                onClick={() => onDeleteConnection(line.depId)}
              >
                <circle cx="8" cy="8" r="10" fill="white" stroke="#ef4444" strokeWidth="1.5" />
                <line x1="5" y1="5" x2="11" y2="11" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                <line x1="11" y1="5" x2="5" y2="11" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}

// ─── Asset Card ─────────────────────────────────────────────────────────

interface AssetCardProps {
  asset: Asset
  columnId: string
  isSelected: boolean
  isLinkSource: boolean
  isLinkTarget: boolean
  isConnected: boolean
  onClick: () => void
  onOpenDetail: () => void
}

function AssetCard({ asset, columnId, isSelected, isLinkSource, isLinkTarget, isConnected, onClick, onOpenDetail }: AssetCardProps) {
  return (
    <div
      data-card-id={`${columnId}-${asset.id}`}
      onClick={onClick}
      className={cn(
        'group relative cursor-pointer rounded-lg border px-2.5 py-2 transition-all',
        isLinkSource && 'border-blue-500 bg-blue-50 ring-2 ring-blue-200',
        isLinkTarget && 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200',
        isSelected && !isLinkSource && !isLinkTarget && 'border-blue-300 bg-blue-50/50',
        isConnected && !isLinkSource && !isLinkTarget && 'border-gray-300',
        !isSelected && !isLinkSource && !isLinkTarget && !isConnected && 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
      )}
    >
      {/* Name */}
      <p className="line-clamp-1 text-xs font-medium text-gray-800">{asset.name}</p>

      {/* JSM Key + Detail link */}
      <div className="mt-0.5 flex items-center justify-between">
        {asset.jira_object_key ? (
          <span className="font-mono text-[9px] text-blue-500">{asset.jira_object_key}</span>
        ) : (
          <span />
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onOpenDetail() }}
          className="hidden text-[9px] text-blue-500 hover:underline group-hover:block"
        >
          Details
        </button>
      </div>

      {/* C/I/A/AU dots */}
      <div className="mt-1 flex gap-0.5">
        {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((g) => (
          <div key={g} className={cn('h-2.5 w-2.5 rounded-sm', getLevelBg(asset[g]))} />
        ))}
      </div>

      {/* Link indicators */}
      {isLinkSource && (
        <div className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500">
          <Link2 className="h-2.5 w-2.5 text-white" />
        </div>
      )}
      {isLinkTarget && (
        <div className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500">
          <Check className="h-2.5 w-2.5 text-white" />
        </div>
      )}
    </div>
  )
}

// ─── Main Editor Component ──────────────────────────────────────────────

export function AssetLinkEditor({ assets, dependencies, onCreateLink, onDeleteLink, onSelectAsset }: AssetLinkEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [columnSearches, setColumnSearches] = useState<Record<string, string>>({})
  const [linkSource, setLinkSource] = useState<{ assetId: string; columnId: string } | null>(null)
  const [hoveredConnection, setHoveredConnection] = useState<string | null>(null)
  const [isCreatingLink, setIsCreatingLink] = useState(false)

  // Group assets by column
  const columnAssets = useMemo(() => {
    const result: Record<string, Asset[]> = {}
    for (const col of COLUMNS) {
      const search = (columnSearches[col.id] ?? '').toLowerCase()
      result[col.id] = assets
        .filter((a) => matchesLayer(a.layer, col.layer))
        .filter((a) => {
          if (!search) return true
          return (
            a.name.toLowerCase().includes(search) ||
            (a.jira_object_key?.toLowerCase().includes(search) ?? false) ||
            (a.scope?.toLowerCase().includes(search) ?? false)
          )
        })
        .sort((a, b) => a.name.localeCompare(b.name))
    }
    return result
  }, [assets, columnSearches])

  // Build connection lines from dependencies
  const connections = useMemo((): ConnectionLine[] => {
    const assetColumnMap = new Map<string, string>()
    for (const col of COLUMNS) {
      for (const a of columnAssets[col.id] ?? []) {
        assetColumnMap.set(a.id, col.id)
      }
    }

    return dependencies
      .map((dep) => {
        const sourceCol = assetColumnMap.get(dep.source_asset_id)
        const targetCol = assetColumnMap.get(dep.target_asset_id)
        if (!sourceCol || !targetCol) return null

        const sourceColIdx = COLUMNS.findIndex((c) => c.id === sourceCol)
        const targetColIdx = COLUMNS.findIndex((c) => c.id === targetCol)

        return {
          id: dep.id,
          depId: dep.id,
          sourceCardId: `${sourceCol}-${dep.source_asset_id}`,
          targetCardId: `${targetCol}-${dep.target_asset_id}`,
          sourceCol: sourceColIdx,
          targetCol: targetColIdx,
        }
      })
      .filter(Boolean) as ConnectionLine[]
  }, [dependencies, columnAssets])

  // Connected asset IDs (for highlighting)
  const connectedIds = useMemo(() => {
    const ids = new Set<string>()
    for (const dep of dependencies) {
      ids.add(dep.source_asset_id)
      ids.add(dep.target_asset_id)
    }
    return ids
  }, [dependencies])

  // Handle card click
  const handleCardClick = useCallback(async (assetId: string, columnId: string) => {
    if (!linkSource) {
      // Start linking mode
      setLinkSource({ assetId, columnId })
    } else if (linkSource.assetId === assetId) {
      // Cancel linking
      setLinkSource(null)
    } else {
      // Create link
      setIsCreatingLink(true)
      const depType = getAutoDepType(linkSource.columnId, columnId)
      try {
        await onCreateLink(linkSource.assetId, assetId, depType)
      } catch (err) {
        console.error('Error creating link:', err)
      } finally {
        setIsCreatingLink(false)
        setLinkSource(null)
      }
    }
  }, [linkSource, onCreateLink])

  const handleDeleteConnection = useCallback(async (depId: string) => {
    try {
      await onDeleteLink(depId)
    } catch (err) {
      console.error('Error deleting link:', err)
    }
    setHoveredConnection(null)
  }, [onDeleteLink])

  const handleCancelLink = useCallback(() => {
    setLinkSource(null)
  }, [])

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex flex-col">
        {/* Toolbar */}
        <div className="flex items-center justify-between border-b bg-gray-50/80 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-gray-700">Verknüpfungseditor</span>
            <span className="text-xs text-gray-400">
              {dependencies.length} Verknüpfungen
            </span>
          </div>
          <div className="flex items-center gap-2">
            {linkSource && (
              <div className="flex items-center gap-2 rounded-full border border-blue-300 bg-blue-50 px-3 py-1">
                <div className="h-2 w-2 animate-pulse rounded-full bg-blue-500" />
                <span className="text-xs font-medium text-blue-700">
                  Klicke auf ein Ziel-Asset zum Verknüpfen
                </span>
                <button onClick={handleCancelLink} className="text-blue-500 hover:text-blue-700">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <p className="text-[10px] text-gray-400">
              Klick = Quelle wählen → Klick = Ziel verbinden
            </p>
          </div>
        </div>

        {/* Columns */}
        <div ref={containerRef} className="relative flex gap-0 overflow-x-auto" style={{ minHeight: '500px' }}>
          {/* SVG Connection Lines */}
          <ConnectionLines
            connections={connections}
            containerRef={containerRef}
            hoveredConnection={hoveredConnection}
            onHoverConnection={setHoveredConnection}
            onDeleteConnection={handleDeleteConnection}
          />

          {COLUMNS.map((col, colIdx) => {
            const colAssets = columnAssets[col.id] ?? []
            const search = columnSearches[col.id] ?? ''

            return (
              <div
                key={col.id}
                className={cn(
                  'flex min-w-[200px] flex-1 flex-col border-r last:border-r-0',
                  colIdx === 0 && 'border-l-0'
                )}
              >
                {/* Column header */}
                <div className={cn('border-b px-3 py-2', col.bgColor)}>
                  <div className="flex items-center justify-between">
                    <span className={cn('text-xs font-semibold', col.color)}>{col.label}</span>
                    <Badge className={cn('text-[10px]', col.bgColor, col.color, `border ${col.borderColor}`)}>
                      {colAssets.length}
                    </Badge>
                  </div>
                  {/* Column search */}
                  <div className="relative mt-1.5">
                    <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setColumnSearches((prev) => ({ ...prev, [col.id]: e.target.value }))}
                      placeholder="Filtern..."
                      className="w-full rounded-md border border-gray-200 bg-white py-1 pl-7 pr-2 text-[11px] placeholder:text-gray-400 focus:border-blue-300 focus:outline-none focus:ring-1 focus:ring-blue-200"
                    />
                  </div>
                </div>

                {/* Asset cards */}
                <div className="flex-1 space-y-1.5 overflow-y-auto p-2" style={{ maxHeight: '450px', position: 'relative', zIndex: 10 }}>
                  {colAssets.length === 0 ? (
                    <p className="py-4 text-center text-[10px] text-gray-400">
                      {search ? 'Keine Treffer' : 'Keine Assets'}
                    </p>
                  ) : (
                    colAssets.map((asset) => (
                      <AssetCard
                        key={asset.id}
                        asset={asset}
                        columnId={col.id}
                        isSelected={false}
                        isLinkSource={linkSource?.assetId === asset.id}
                        isLinkTarget={linkSource !== null && linkSource.assetId !== asset.id}
                        isConnected={connectedIds.has(asset.id)}
                        onClick={() => handleCardClick(asset.id, col.id)}
                        onOpenDetail={() => onSelectAsset(asset.id)}
                      />
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 border-t bg-gray-50/50 px-4 py-2">
          <span className="text-[10px] font-medium text-gray-400">Legende:</span>
          <div className="flex items-center gap-1.5">
            <div className="h-0.5 w-6 bg-slate-400 opacity-50" />
            <span className="text-[10px] text-gray-500">Bestehende Verknüpfung</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-0.5 w-6 bg-red-400" style={{ strokeDasharray: '4 2' }} />
            <span className="text-[10px] text-gray-500">Hover = Löschen (Klick auf Linie)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-blue-500">
              <Link2 className="h-2 w-2 text-white" />
            </div>
            <span className="text-[10px] text-gray-500">Quelle ausgewählt</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500">
              <Check className="h-2 w-2 text-white" />
            </div>
            <span className="text-[10px] text-gray-500">Klick = Verknüpfen</span>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}

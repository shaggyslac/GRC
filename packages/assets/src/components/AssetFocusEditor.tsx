'use client'

import { useState, useMemo, useCallback, useRef } from 'react'
import {
  Search, Plus, X, Trash2, Star, ChevronRight, ChevronDown, Minus,
  ArrowDownLeft, ArrowUpRight, Info,
} from 'lucide-react'
import { Input, Badge, Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import type { Asset } from '@grc/shared/types/domain'
import type { AssetLayer, ProtectionLevel, ProtectionGoal } from '@grc/shared/types/enums'
import type { Database } from '@grc/shared/types/database'

// ─── Types ──────────────────────────────────────────────────────────────

type Dependency = Database['public']['Tables']['asset_dependencies']['Row']

interface AssetFocusEditorProps {
  assets: Asset[]
  dependencies: Dependency[]
  onCreateLink: (sourceId: string, targetId: string, depType: string) => Promise<void>
  onDeleteLink: (dependencyId: string) => Promise<void>
  onSelectAssetDetail: (assetId: string) => void
}

// ─── Layer config ───────────────────────────────────────────────────────

interface SlotConfig {
  id: string
  label: string
  icon: string
  layers: AssetLayer[]
  direction: 'incoming' | 'outgoing' | 'both'
  defaultDepType: string
  color: string
  bgColor: string
}

// Defines which link slots to show depending on the focused asset's type
function getSlotsForLayer(layer: AssetLayer): SlotConfig[] {
  const normalize = (l: AssetLayer): AssetLayer =>
    l === 'geschaeftsprozess' ? 'grouped_process' : l

  const nl = normalize(layer)

  const allSlots: Record<string, SlotConfig> = {
    info: {
      id: 'info', label: 'Informationswerte', icon: '📄',
      layers: ['informationswert'], direction: 'both', defaultDepType: 'verarbeitet_in',
      color: 'text-cyan-800', bgColor: 'bg-cyan-50 border-cyan-200',
    },
    grouped: {
      id: 'grouped', label: 'Gruppierte Prozesse', icon: '📦',
      layers: ['grouped_process', 'geschaeftsprozess'], direction: 'both', defaultDepType: 'gehoert_zu',
      color: 'text-indigo-800', bgColor: 'bg-indigo-50 border-indigo-200',
    },
    process: {
      id: 'process', label: 'Granulare Prozesse', icon: '⚙️',
      layers: ['granularer_prozess'], direction: 'both', defaultDepType: 'verarbeitet_in',
      color: 'text-violet-800', bgColor: 'bg-violet-50 border-violet-200',
    },
    app: {
      id: 'app', label: 'Anwendungen', icon: '💻',
      layers: ['anwendung'], direction: 'both', defaultDepType: 'genutzt_von',
      color: 'text-blue-800', bgColor: 'bg-blue-50 border-blue-200',
    },
    idv: {
      id: 'idv', label: 'IDV', icon: '📊',
      layers: ['idv'], direction: 'both', defaultDepType: 'genutzt_von',
      color: 'text-teal-800', bgColor: 'bg-teal-50 border-teal-200',
    },
    supplier: {
      id: 'supplier', label: 'Dienstleister', icon: '🏢',
      layers: ['dienstleister'], direction: 'both', defaultDepType: 'bereitgestellt_durch',
      color: 'text-orange-800', bgColor: 'bg-orange-50 border-orange-200',
    },
    it: {
      id: 'it', label: 'IT-Systeme', icon: '🖥️',
      layers: ['it_system'], direction: 'both', defaultDepType: 'betrieben_auf',
      color: 'text-slate-800', bgColor: 'bg-slate-50 border-slate-200',
    },
    facility: {
      id: 'facility', label: 'Räumlichkeiten', icon: '🏗️',
      layers: ['raeumlichkeit'], direction: 'both', defaultDepType: 'befindet_sich_in',
      color: 'text-stone-800', bgColor: 'bg-stone-50 border-stone-200',
    },
  }

  // Return relevant slots (exclude the asset's own layer)
  switch (nl) {
    case 'granularer_prozess':
      return [allSlots.info, allSlots.app, allSlots.idv, allSlots.supplier, allSlots.it, allSlots.facility]
    case 'grouped_process':
      return [allSlots.process, allSlots.info, allSlots.app, allSlots.it, allSlots.facility]
    case 'informationswert':
      return [allSlots.process, allSlots.grouped, allSlots.app, allSlots.idv, allSlots.it, allSlots.facility]
    case 'anwendung':
      return [allSlots.info, allSlots.process, allSlots.app, allSlots.idv, allSlots.supplier, allSlots.it, allSlots.facility]
    case 'idv':
      return [allSlots.info, allSlots.process, allSlots.app, allSlots.it, allSlots.facility]
    case 'it_system':
      return [allSlots.info, allSlots.app, allSlots.idv, allSlots.supplier, allSlots.facility]
    case 'raeumlichkeit':
      return [allSlots.it, allSlots.supplier]
    case 'dienstleister':
      return [allSlots.app, allSlots.it, allSlots.process]
    default:
      return [allSlots.info, allSlots.process, allSlots.app, allSlots.it, allSlots.facility]
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────

function getLevelBg(level: ProtectionLevel): string {
  switch (level) {
    case 'sehr_hoch': return 'bg-red-500'
    case 'hoch': return 'bg-amber-500'
    case 'normal': return 'bg-emerald-500'
    default: return 'bg-gray-300'
  }
}

function getLevelLabel(level: ProtectionLevel): string {
  switch (level) {
    case 'sehr_hoch': return 'Sehr hoch'
    case 'hoch': return 'Hoch'
    case 'normal': return 'Normal'
    default: return level
  }
}

function getLevelValue(level: ProtectionLevel): number {
  switch (level) { case 'sehr_hoch': return 3; case 'hoch': return 2; case 'normal': return 1; default: return 0 }
}

const LAYER_LABELS: Record<string, string> = {
  scope: 'Scope', subscope: 'Subscope',
  grouped_process: 'Grupp. Prozess', geschaeftsprozess: 'Grupp. Prozess',
  granularer_prozess: 'Gran. Prozess', informationswert: 'Informationswert',
  anwendung: 'Anwendung', idv: 'IDV', dienstleister: 'Dienstleister',
  it_system: 'IT-System', raeumlichkeit: 'Räumlichkeit',
}

const LAYER_COLORS: Record<string, string> = {
  grouped_process: 'bg-indigo-100 text-indigo-700', geschaeftsprozess: 'bg-indigo-100 text-indigo-700',
  granularer_prozess: 'bg-violet-100 text-violet-700', informationswert: 'bg-cyan-100 text-cyan-700',
  anwendung: 'bg-blue-100 text-blue-700', idv: 'bg-teal-100 text-teal-700',
  dienstleister: 'bg-orange-100 text-orange-700', it_system: 'bg-slate-100 text-slate-700',
  raeumlichkeit: 'bg-stone-100 text-stone-700',
}

// ─── Link Slot Component ────────────────────────────────────────────────

interface LinkSlotProps {
  slot: SlotConfig
  focusedAssetId: string
  linkedAssets: { asset: Asset; dependency: Dependency; direction: 'out' | 'in' }[]
  allCandidates: Asset[]
  isMaxDriver: (assetId: string, goal: ProtectionGoal) => boolean
  onAdd: (targetId: string, depType: string) => Promise<void>
  onRemove: (depId: string) => void
  onOpenDetail: (assetId: string) => void
}

function LinkSlot({ slot, focusedAssetId, linkedAssets, allCandidates, isMaxDriver, onAdd, onRemove, onOpenDetail }: LinkSlotProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [search, setSearch] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const existingIds = new Set(linkedAssets.map((l) => l.asset.id))

  const candidates = useMemo(() => {
    if (!isAdding) return []
    const q = search.toLowerCase()
    return allCandidates
      .filter((a) => {
        if (existingIds.has(a.id)) return false
        if (a.id === focusedAssetId) return false
        if (!q) return true
        return (
          a.name.toLowerCase().includes(q) ||
          (a.jira_object_key?.toLowerCase().includes(q) ?? false) ||
          (a.scope?.toLowerCase().includes(q) ?? false)
        )
      })
      .slice(0, 8)
  }, [isAdding, search, allCandidates, existingIds, focusedAssetId])

  const handleStartAdd = () => {
    setIsAdding(true)
    setSearch('')
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  const handleAdd = async (targetId: string) => {
    await onAdd(targetId, slot.defaultDepType)
    setIsAdding(false)
    setSearch('')
  }

  return (
    <div className={cn('rounded-lg border', slot.bgColor)}>
      {/* Slot header */}
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-1.5">
          <span className="text-sm">{slot.icon}</span>
          <span className={cn('text-xs font-semibold', slot.color)}>{slot.label}</span>
          <span className="text-[10px] text-gray-400">({linkedAssets.length})</span>
        </div>
        {!isAdding && (
          <button
            onClick={handleStartAdd}
            className={cn('flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium transition-all hover:shadow-sm', slot.color, 'bg-white border border-current/20 hover:bg-white/80')}
          >
            <Plus className="h-3 w-3" />
            Hinzufügen
          </button>
        )}
      </div>

      {/* Inline search for adding */}
      {isAdding && (
        <div className="border-t bg-white px-3 py-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`${slot.label} suchen...`}
              className="w-full rounded-md border border-gray-300 py-1.5 pl-7 pr-8 text-xs focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-200"
              onKeyDown={(e) => e.key === 'Escape' && setIsAdding(false)}
            />
            <button
              onClick={() => setIsAdding(false)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {/* Candidate list */}
          {candidates.length > 0 && (
            <div className="mt-1.5 max-h-40 overflow-y-auto rounded-md border bg-white">
              {candidates.map((a) => (
                <button
                  key={a.id}
                  onClick={() => handleAdd(a.id)}
                  className="flex w-full items-center gap-2 border-b border-gray-100 px-2 py-1.5 text-left transition-colors last:border-b-0 hover:bg-blue-50"
                >
                  <span className="min-w-0 flex-1 truncate text-xs font-medium text-gray-700">{a.name}</span>
                  {a.jira_object_key && (
                    <span className="font-mono text-[9px] text-blue-500">{a.jira_object_key}</span>
                  )}
                  <div className="flex gap-0.5">
                    {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((g) => (
                      <div key={g} className={cn('h-2.5 w-2.5 rounded-sm', getLevelBg(a[g]))} />
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}
          {isAdding && search && candidates.length === 0 && (
            <p className="mt-1.5 text-center text-[10px] text-gray-400">Keine Treffer</p>
          )}
        </div>
      )}

      {/* Linked assets */}
      {linkedAssets.length > 0 && (
        <div className="space-y-0.5 border-t bg-white/50 px-2 py-1.5">
          {linkedAssets.map(({ asset, dependency, direction }) => {
            // Check if this info value is a "driver" for any protection goal
            const isInfoValue = asset.layer === 'informationswert'
            const drives: string[] = []
            if (isInfoValue) {
              for (const g of ['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as ProtectionGoal[]) {
                if (isMaxDriver(asset.id, g)) {
                  const short = g === 'vertraulichkeit' ? 'C' : g === 'integritaet' ? 'I' : g === 'verfuegbarkeit' ? 'A' : 'AU'
                  drives.push(short)
                }
              }
            }

            return (
              <div
                key={dependency.id}
                className="group flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-white"
              >
                {/* Direction indicator */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    {direction === 'out' ? (
                      <ArrowUpRight className="h-3 w-3 flex-shrink-0 text-blue-400" />
                    ) : (
                      <ArrowDownLeft className="h-3 w-3 flex-shrink-0 text-emerald-400" />
                    )}
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-[10px]">{direction === 'out' ? 'Ausgehend' : 'Eingehend'}</p>
                  </TooltipContent>
                </Tooltip>

                {/* Driver star */}
                {drives.length > 0 && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Star className="h-3 w-3 flex-shrink-0 fill-amber-400 text-amber-400" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-[10px]">Treibt Schutzbedarf: {drives.join(', ')} (Maximalprinzip)</p>
                    </TooltipContent>
                  </Tooltip>
                )}

                {/* Asset name */}
                <button
                  onClick={() => onOpenDetail(asset.id)}
                  className="min-w-0 flex-1 truncate text-left text-xs font-medium text-gray-700 hover:text-blue-600"
                >
                  {asset.name}
                </button>

                {/* C/I/A/AU dots */}
                <div className="flex gap-0.5">
                  {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((g) => (
                    <Tooltip key={g}>
                      <TooltipTrigger asChild>
                        <div className={cn('h-2.5 w-2.5 rounded-sm', getLevelBg(asset[g]))} />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-[10px]">
                          {g === 'vertraulichkeit' ? 'C' : g === 'integritaet' ? 'I' : g === 'verfuegbarkeit' ? 'A' : 'AU'}
                          : {getLevelLabel(asset[g])}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>

                {/* Delete */}
                <button
                  onClick={() => onRemove(dependency.id)}
                  className="hidden flex-shrink-0 text-gray-400 hover:text-red-500 group-hover:block"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Left Sidebar: Asset Picker ─────────────────────────────────────────

interface AssetPickerProps {
  assets: Asset[]
  focusedAssetId: string | null
  onFocus: (id: string) => void
}

const PICKER_LAYERS: { layer: AssetLayer | AssetLayer[]; label: string; icon: string }[] = [
  { layer: ['grouped_process', 'geschaeftsprozess'], label: 'Gruppierte Prozesse', icon: '📦' },
  { layer: ['granularer_prozess'], label: 'Granulare Prozesse', icon: '⚙️' },
  { layer: ['informationswert'], label: 'Informationswerte', icon: '📄' },
  { layer: ['anwendung'], label: 'Anwendungen', icon: '💻' },
  { layer: ['idv'], label: 'IDV', icon: '📊' },
  { layer: ['dienstleister'], label: 'Dienstleister', icon: '🏢' },
  { layer: ['it_system'], label: 'IT-Systeme', icon: '🖥️' },
  { layer: ['raeumlichkeit'], label: 'Räumlichkeiten', icon: '🏗️' },
]

function AssetPicker({ assets, focusedAssetId, onFocus }: AssetPickerProps) {
  const [search, setSearch] = useState('')
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(['Granulare Prozesse']))

  const filteredGroups = useMemo(() => {
    const q = search.toLowerCase()
    return PICKER_LAYERS.map((group) => {
      const layers = Array.isArray(group.layer) ? group.layer : [group.layer]
      const groupAssets = assets
        .filter((a) => {
          const nl = a.layer === 'geschaeftsprozess' ? 'grouped_process' : a.layer
          return layers.includes(nl as AssetLayer)
        })
        .filter((a) => {
          if (!q) return true
          return a.name.toLowerCase().includes(q) || (a.jira_object_key?.toLowerCase().includes(q) ?? false)
        })
        .sort((a, b) => a.name.localeCompare(b.name))
      return { ...group, assets: groupAssets }
    }).filter((g) => g.assets.length > 0)
  }, [assets, search])

  const toggleGroup = (label: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })
  }

  return (
    <div className="flex h-full flex-col border-r bg-gray-50/50">
      <div className="border-b p-2">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Asset suchen..."
            className="w-full rounded-md border border-gray-200 bg-white py-1.5 pl-7 pr-2 text-[11px] placeholder:text-gray-400 focus:border-blue-300 focus:outline-none focus:ring-1 focus:ring-blue-200"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {filteredGroups.map((group) => {
          const isExpanded = expandedGroups.has(group.label)
          return (
            <div key={group.label}>
              <button
                onClick={() => toggleGroup(group.label)}
                className="flex w-full items-center gap-1.5 border-b border-gray-100 px-2 py-1.5 text-left hover:bg-gray-100"
              >
                {isExpanded ? (
                  <ChevronDown className="h-3 w-3 text-gray-400" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-gray-400" />
                )}
                <span className="text-xs">{group.icon}</span>
                <span className="flex-1 text-[11px] font-semibold text-gray-600">{group.label}</span>
                <span className="text-[10px] text-gray-400">{group.assets.length}</span>
              </button>
              {isExpanded && group.assets.map((asset) => (
                <button
                  key={asset.id}
                  onClick={() => onFocus(asset.id)}
                  className={cn(
                    'flex w-full items-center gap-1.5 border-b border-gray-100/50 py-1 pl-7 pr-2 text-left transition-colors',
                    focusedAssetId === asset.id
                      ? 'bg-blue-100 text-blue-800'
                      : 'hover:bg-gray-100 text-gray-700'
                  )}
                >
                  <span className="min-w-0 flex-1 truncate text-[11px]">{asset.name}</span>
                  <div className="flex gap-0.5">
                    {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((g) => (
                      <div key={g} className={cn('h-2 w-2 rounded-sm', getLevelBg(asset[g]))} />
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────

export function AssetFocusEditor({ assets, dependencies, onCreateLink, onDeleteLink, onSelectAssetDetail }: AssetFocusEditorProps) {
  const [focusedAssetId, setFocusedAssetId] = useState<string | null>(null)

  const assetMap = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets])
  const focusedAsset = focusedAssetId ? assetMap.get(focusedAssetId) ?? null : null

  // Get dependencies for the focused asset
  const focusedDeps = useMemo(() => {
    if (!focusedAssetId) return []
    return dependencies.filter(
      (d) => d.source_asset_id === focusedAssetId || d.target_asset_id === focusedAssetId
    )
  }, [dependencies, focusedAssetId])

  // Compute slots and linked assets
  const slots = useMemo(() => {
    if (!focusedAsset) return []
    return getSlotsForLayer(focusedAsset.layer)
  }, [focusedAsset])

  const linkedAssetsBySlot = useMemo(() => {
    if (!focusedAsset) return new Map<string, { asset: Asset; dependency: Dependency; direction: 'out' | 'in' }[]>()

    const result = new Map<string, { asset: Asset; dependency: Dependency; direction: 'out' | 'in' }[]>()

    for (const slot of slots) {
      const slotLayers = new Set(slot.layers.map((l) => l === 'geschaeftsprozess' ? 'grouped_process' : l))
      const linked: { asset: Asset; dependency: Dependency; direction: 'out' | 'in' }[] = []

      for (const dep of focusedDeps) {
        const isOutgoing = dep.source_asset_id === focusedAsset.id
        const otherAssetId = isOutgoing ? dep.target_asset_id : dep.source_asset_id
        const otherAsset = assetMap.get(otherAssetId)
        if (!otherAsset) continue

        const otherLayer = otherAsset.layer === 'geschaeftsprozess' ? 'grouped_process' : otherAsset.layer
        if (slotLayers.has(otherLayer)) {
          linked.push({ asset: otherAsset, dependency: dep, direction: isOutgoing ? 'out' : 'in' })
        }
      }

      result.set(slot.id, linked)
    }

    return result
  }, [focusedAsset, focusedDeps, slots, assetMap])

  // Candidates for each slot
  const candidatesBySlot = useMemo(() => {
    const result = new Map<string, Asset[]>()
    for (const slot of slots) {
      const slotLayers = new Set(slot.layers.map((l) => l === 'geschaeftsprozess' ? 'grouped_process' : l))
      result.set(
        slot.id,
        assets.filter((a) => {
          const nl = a.layer === 'geschaeftsprozess' ? 'grouped_process' : a.layer
          return slotLayers.has(nl)
        })
      )
    }
    return result
  }, [assets, slots])

  // Maximalprinzip driver check: is this info value the max for a given goal?
  const isMaxDriver = useCallback((assetId: string, goal: ProtectionGoal): boolean => {
    if (!focusedAsset) return false
    // Collect all linked information values
    const infoLinks = focusedDeps
      .map((d) => {
        const otherId = d.source_asset_id === focusedAsset.id ? d.target_asset_id : d.source_asset_id
        return assetMap.get(otherId)
      })
      .filter((a): a is Asset => !!a && a.layer === 'informationswert')

    if (infoLinks.length === 0) return false

    const asset = assetMap.get(assetId)
    if (!asset || asset.layer !== 'informationswert') return false

    const maxValue = Math.max(...infoLinks.map((a) => getLevelValue(a[goal])))
    return getLevelValue(asset[goal]) === maxValue && maxValue > 0
  }, [focusedAsset, focusedDeps, assetMap])

  // Aggregated protection from linked info values
  const aggregatedProtection = useMemo(() => {
    if (!focusedAsset) return null

    const infoLinks = focusedDeps
      .map((d) => {
        const otherId = d.source_asset_id === focusedAsset.id ? d.target_asset_id : d.source_asset_id
        return assetMap.get(otherId)
      })
      .filter((a): a is Asset => !!a && a.layer === 'informationswert')

    if (infoLinks.length === 0) return null

    const goals: ProtectionGoal[] = ['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet']
    const result: Record<ProtectionGoal, { level: ProtectionLevel; driver: string }> = {} as Record<ProtectionGoal, { level: ProtectionLevel; driver: string }>

    for (const g of goals) {
      let maxLevel: ProtectionLevel = 'normal'
      let maxDriver = ''
      for (const info of infoLinks) {
        if (getLevelValue(info[g]) > getLevelValue(maxLevel)) {
          maxLevel = info[g]
          maxDriver = info.name
        }
      }
      result[g] = { level: maxLevel, driver: maxDriver }
    }

    return result
  }, [focusedAsset, focusedDeps, assetMap])

  const handleCreateLink = useCallback(async (targetId: string, depType: string) => {
    if (!focusedAssetId) return
    await onCreateLink(focusedAssetId, targetId, depType)
  }, [focusedAssetId, onCreateLink])

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex" style={{ minHeight: '560px' }}>
        {/* Left sidebar: Asset picker */}
        <div className="w-64 flex-shrink-0">
          <AssetPicker
            assets={assets}
            focusedAssetId={focusedAssetId}
            onFocus={setFocusedAssetId}
          />
        </div>

        {/* Main area */}
        <div className="flex-1 overflow-y-auto">
          {!focusedAsset ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <Info className="mx-auto mb-2 h-8 w-8 text-gray-300" />
                <p className="text-sm font-medium text-gray-500">Asset auswählen</p>
                <p className="mt-1 text-xs text-gray-400">
                  Wählen Sie links ein Asset um dessen Verknüpfungen zu verwalten
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4">
              {/* Focused asset header */}
              <div className="mb-4 rounded-lg border-2 border-blue-300 bg-blue-50 p-3">
                <div className="flex items-center gap-2">
                  <Badge className={cn('text-xs', LAYER_COLORS[focusedAsset.layer] ?? 'bg-gray-100')}>
                    {LAYER_LABELS[focusedAsset.layer] ?? focusedAsset.layer}
                  </Badge>
                  {focusedAsset.scope && (
                    <Badge className="bg-gray-100 text-[10px] text-gray-600">{focusedAsset.scope}</Badge>
                  )}
                  {focusedAsset.jira_object_key && (
                    <span className="font-mono text-[10px] text-blue-500">{focusedAsset.jira_object_key}</span>
                  )}
                  <button
                    onClick={() => onSelectAssetDetail(focusedAsset.id)}
                    className="ml-auto text-[10px] text-blue-600 hover:underline"
                  >
                    Detail-Panel öffnen →
                  </button>
                </div>
                <h3 className="mt-1 text-sm font-bold text-gray-900">{focusedAsset.name}</h3>
                {focusedAsset.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-gray-600">{focusedAsset.description}</p>
                )}

                {/* Current + aggregated protection levels */}
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-gray-500">Eigener Schutzbedarf:</span>
                    {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((g) => (
                      <Tooltip key={g}>
                        <TooltipTrigger asChild>
                          <div className={cn('h-4 w-4 rounded-sm', getLevelBg(focusedAsset[g]))} />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="text-xs">
                            {g === 'vertraulichkeit' ? 'C' : g === 'integritaet' ? 'I' : g === 'verfuegbarkeit' ? 'A' : 'AU'}
                            : {getLevelLabel(focusedAsset[g])}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </div>
                  {aggregatedProtection && (
                    <div className="flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5">
                      <Star className="h-3 w-3 text-amber-500" />
                      <span className="text-[10px] font-medium text-amber-700">Vererbt (Max):</span>
                      {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((g) => (
                        <Tooltip key={g}>
                          <TooltipTrigger asChild>
                            <div className={cn('h-4 w-4 rounded-sm', getLevelBg(aggregatedProtection[g].level))} />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs">
                              {g === 'vertraulichkeit' ? 'C' : g === 'integritaet' ? 'I' : g === 'verfuegbarkeit' ? 'A' : 'AU'}
                              : {getLevelLabel(aggregatedProtection[g].level)}
                              {aggregatedProtection[g].driver && ` ← ${aggregatedProtection[g].driver}`}
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Link slots in a responsive grid */}
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {slots.map((slot) => (
                  <LinkSlot
                    key={slot.id}
                    slot={slot}
                    focusedAssetId={focusedAsset.id}
                    linkedAssets={linkedAssetsBySlot.get(slot.id) ?? []}
                    allCandidates={candidatesBySlot.get(slot.id) ?? []}
                    isMaxDriver={isMaxDriver}
                    onAdd={handleCreateLink}
                    onRemove={(depId) => onDeleteLink(depId)}
                    onOpenDetail={onSelectAssetDetail}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}

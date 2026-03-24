import { useMemo } from 'react'
import { ArrowRight } from 'lucide-react'
import { Badge } from '@grc/shared/ui'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import type { Asset } from '@grc/shared/types/domain'
import type { AssetLayer, ProtectionLevel } from '@grc/shared/types/enums'

interface InheritanceChainProps {
  asset: Asset
  allAssets: Asset[]
  onSelectAsset: (assetId: string) => void
}

const LAYER_LABELS: Record<string, string> = {
  scope: 'Scope',
  subscope: 'Subscope',
  grouped_process: 'Gruppierter Prozess',
  geschaeftsprozess: 'Gruppierter Prozess',
  granularer_prozess: 'Granularer Prozess',
  informationswert: 'Informationswert',
  anwendung: 'Anwendung',
  idv: 'IDV',
  dienstleister: 'Dienstleister',
  it_system: 'IT-System',
  raeumlichkeit: 'Räumlichkeit',
}

const LAYER_COLORS: Record<string, string> = {
  grouped_process: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  geschaeftsprozess: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  granularer_prozess: 'bg-violet-100 text-violet-700 border-violet-200',
  informationswert: 'bg-cyan-100 text-cyan-700 border-cyan-200',
  anwendung: 'bg-blue-100 text-blue-700 border-blue-200',
  idv: 'bg-teal-100 text-teal-700 border-teal-200',
  dienstleister: 'bg-orange-100 text-orange-700 border-orange-200',
  it_system: 'bg-slate-100 text-slate-700 border-slate-200',
  raeumlichkeit: 'bg-stone-100 text-stone-700 border-stone-200',
}

function getLevelBgColor(level: ProtectionLevel): string {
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

interface ChainNode {
  asset: Asset
  isCurrent: boolean
}

export function InheritanceChain({ asset, allAssets, onSelectAsset }: InheritanceChainProps) {
  const chain = useMemo((): ChainNode[] => {
    const nodes: ChainNode[] = []
    const assetMap = new Map(allAssets.map((a) => [a.id, a]))

    // Walk upward to find parent chain
    const upward: Asset[] = []
    let current: Asset | undefined = asset
    while (current?.parent_asset_id) {
      const parent = assetMap.get(current.parent_asset_id)
      if (!parent) break
      upward.unshift(parent)
      current = parent
    }

    // Walk downward to find children (direct only)
    const children = allAssets.filter((a) => a.parent_asset_id === asset.id)

    // Build chain: parents → current → children
    for (const p of upward) {
      nodes.push({ asset: p, isCurrent: false })
    }
    nodes.push({ asset, isCurrent: true })
    for (const c of children.slice(0, 5)) {
      nodes.push({ asset: c, isCurrent: false })
    }

    return nodes
  }, [asset, allAssets])

  if (chain.length <= 1) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-3">
        <p className="text-sm text-gray-500">
          Keine Vererbungskette verfügbar — Asset hat keine Parent- oder Child-Verknüpfung.
        </p>
      </div>
    )
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="overflow-x-auto">
        <div className="flex items-stretch gap-1 pb-2">
          {chain.map((node, idx) => (
            <div key={node.asset.id} className="flex items-stretch">
              {/* Node */}
              <button
                onClick={() => onSelectAsset(node.asset.id)}
                className={cn(
                  'flex min-w-[140px] flex-col rounded-lg border p-3 text-left transition-all hover:shadow-md',
                  node.isCurrent
                    ? 'border-blue-400 bg-blue-50 ring-2 ring-blue-200'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                )}
              >
                {/* Layer badge */}
                <Badge
                  className={cn(
                    'mb-1.5 w-fit text-[10px] font-medium',
                    LAYER_COLORS[node.asset.layer] ?? 'bg-gray-100 text-gray-700'
                  )}
                >
                  {LAYER_LABELS[node.asset.layer] ?? node.asset.layer}
                </Badge>

                {/* Asset name */}
                <p className={cn(
                  'mb-2 line-clamp-2 text-xs font-medium',
                  node.isCurrent ? 'text-blue-900' : 'text-gray-800'
                )}>
                  {node.asset.name}
                </p>

                {/* Protection levels as small colored squares */}
                <div className="flex gap-1">
                  {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((goal) => {
                    const level = node.asset[goal]
                    return (
                      <Tooltip key={goal}>
                        <TooltipTrigger asChild>
                          <div
                            className={cn(
                              'h-4 w-4 rounded-sm',
                              getLevelBgColor(level)
                            )}
                          />
                        </TooltipTrigger>
                        <TooltipContent side="bottom">
                          <p className="text-xs">
                            {goal === 'vertraulichkeit' ? 'C' : goal === 'integritaet' ? 'I' : goal === 'verfuegbarkeit' ? 'A' : 'AU'}
                            : {getLevelLabel(level)}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    )
                  })}
                </div>
              </button>

              {/* Arrow between nodes */}
              {idx < chain.length - 1 && (
                <div className="flex items-center px-1">
                  <ArrowRight className="h-4 w-4 text-gray-300" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </TooltipProvider>
  )
}

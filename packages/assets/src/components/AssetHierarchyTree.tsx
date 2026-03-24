import { useState, useMemo, useCallback } from 'react'
import { ChevronRight, ChevronDown, Minus } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, Badge } from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import type { Asset } from '@grc/shared/types/domain'
import type { AssetLayer, ProtectionLevel } from '@grc/shared/types/enums'

// ─── Types ──────────────────────────────────────────────────────────────

interface TreeNode {
  asset: Asset
  children: TreeNode[]
  depth: number
}

interface AssetHierarchyTreeProps {
  assets: Asset[]
  onSelectAsset: (assetId: string) => void
  selectedAssetId: string | null
}

// ─── Layer configuration ────────────────────────────────────────────────

interface LayerConfig {
  label: string
  shortLabel: string
  color: string
  bgColor: string
  borderColor: string
  icon: string
}

const LAYER_CONFIG: Record<string, LayerConfig> = {
  scope: { label: 'Scope', shortLabel: 'SC', color: 'text-slate-800', bgColor: 'bg-slate-100', borderColor: 'border-slate-300', icon: '🏛️' },
  subscope: { label: 'Subscope', shortLabel: 'SS', color: 'text-blue-800', bgColor: 'bg-blue-50', borderColor: 'border-blue-200', icon: '🏢' },
  grouped_process: { label: 'Gruppierter Prozess', shortLabel: 'GP', color: 'text-indigo-800', bgColor: 'bg-indigo-50', borderColor: 'border-indigo-200', icon: '📦' },
  geschaeftsprozess: { label: 'Gruppierter Prozess', shortLabel: 'GP', color: 'text-indigo-800', bgColor: 'bg-indigo-50', borderColor: 'border-indigo-200', icon: '📦' },
  granularer_prozess: { label: 'Granularer Prozess', shortLabel: 'PR', color: 'text-violet-800', bgColor: 'bg-violet-50', borderColor: 'border-violet-200', icon: '⚙️' },
  informationswert: { label: 'Informationswert', shortLabel: 'IW', color: 'text-cyan-800', bgColor: 'bg-cyan-50', borderColor: 'border-cyan-200', icon: '📄' },
  anwendung: { label: 'Anwendung', shortLabel: 'AW', color: 'text-blue-800', bgColor: 'bg-blue-50', borderColor: 'border-blue-200', icon: '💻' },
  idv: { label: 'IDV', shortLabel: 'IDV', color: 'text-teal-800', bgColor: 'bg-teal-50', borderColor: 'border-teal-200', icon: '📊' },
  dienstleister: { label: 'Dienstleister', shortLabel: 'DL', color: 'text-orange-800', bgColor: 'bg-orange-50', borderColor: 'border-orange-200', icon: '🏢' },
  it_system: { label: 'IT-System', shortLabel: 'IT', color: 'text-slate-800', bgColor: 'bg-slate-50', borderColor: 'border-slate-200', icon: '🖥️' },
  raeumlichkeit: { label: 'Räumlichkeit', shortLabel: 'RM', color: 'text-stone-800', bgColor: 'bg-stone-50', borderColor: 'border-stone-200', icon: '🏗️' },
}

// ─── Protection level colors ────────────────────────────────────────────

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

// ─── Build virtual scope/subscope structure ─────────────────────────────

function buildTreeFromAssets(assets: Asset[]): TreeNode[] {
  const assetMap = new Map(assets.map((a) => [a.id, a]))

  // Group assets by scope for virtual hierarchy
  const scopeGroups = new Map<string, Asset[]>()
  const noScope: Asset[] = []

  for (const asset of assets) {
    if (asset.scope) {
      const existing = scopeGroups.get(asset.scope) ?? []
      existing.push(asset)
      scopeGroups.set(asset.scope, existing)
    } else {
      noScope.push(asset)
    }
  }

  // Build child map from parent_asset_id
  const childMap = new Map<string, Asset[]>()
  const rootAssets: Asset[] = []

  for (const asset of assets) {
    if (asset.parent_asset_id && assetMap.has(asset.parent_asset_id)) {
      const siblings = childMap.get(asset.parent_asset_id) ?? []
      siblings.push(asset)
      childMap.set(asset.parent_asset_id, siblings)
    } else if (!asset.parent_asset_id) {
      rootAssets.push(asset)
    }
  }

  // Recursive tree builder
  function buildNode(asset: Asset, depth: number): TreeNode {
    const children = (childMap.get(asset.id) ?? [])
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((child) => buildNode(child, depth + 1))

    return { asset, children, depth }
  }

  // If we have scope groupings, create virtual Tangany root → Subscope nodes
  if (scopeGroups.size > 0) {
    // Virtual root: Tangany GmbH
    const tanganyRoot: Asset = {
      id: '__scope_tangany__',
      name: 'Tangany GmbH',
      description: 'Gesamter Informationsverbund',
      layer: 'scope' as AssetLayer,
      parent_asset_id: null,
      jira_asset_id: null,
      jira_object_key: null,
      vertraulichkeit: 'normal',
      integritaet: 'normal',
      verfuegbarkeit: 'normal',
      authentizitaet: 'normal',
      inherited_vertraulichkeit: null,
      inherited_integritaet: null,
      inherited_verfuegbarkeit: null,
      inherited_authentizitaet: null,
      criticality_rating: null,
      scope: null,
      categorization: null,
      classification: null,
      grouped_name: null,
      app_type: null,
      protection_level_label: null,
      created_at: '',
      updated_at: '',
      created_by: '',
      tenant_id: '',
    }

    const subscopyChildren: TreeNode[] = []

    for (const [scopeName, scopeAssets] of [...scopeGroups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      // Virtual subscope node
      const subscopeAsset: Asset = {
        ...tanganyRoot,
        id: `__subscope_${scopeName}__`,
        name: scopeName,
        description: `Bereich ${scopeName}`,
        layer: 'subscope' as AssetLayer,
        scope: scopeName,
      }

      // Find root-level assets in this scope (those without parents or whose parents aren't in the scope)
      const scopeRoots = scopeAssets.filter(
        (a) => !a.parent_asset_id || !assetMap.has(a.parent_asset_id)
      )

      const scopeChildNodes = scopeRoots
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((a) => buildNode(a, 3))

      subscopyChildren.push({
        asset: subscopeAsset,
        children: scopeChildNodes,
        depth: 1,
      })
    }

    // Assets without scope
    const noScopeRoots = noScope.filter(
      (a) => !a.parent_asset_id || !assetMap.has(a.parent_asset_id)
    )
    if (noScopeRoots.length > 0) {
      const unscopedNode: Asset = {
        ...tanganyRoot,
        id: '__subscope_unsorted__',
        name: 'Nicht zugeordnet',
        description: 'Assets ohne Scope-Zuordnung',
        layer: 'subscope' as AssetLayer,
      }
      subscopyChildren.push({
        asset: unscopedNode,
        children: noScopeRoots.sort((a, b) => a.name.localeCompare(b.name)).map((a) => buildNode(a, 3)),
        depth: 1,
      })
    }

    return [{
      asset: tanganyRoot,
      children: subscopyChildren,
      depth: 0,
    }]
  }

  // Fallback: just return root assets as tree
  return rootAssets
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((a) => buildNode(a, 0))
}

// ─── Tree Node Component ────────────────────────────────────────────────

interface TreeNodeRowProps {
  node: TreeNode
  expandedIds: Set<string>
  onToggle: (id: string) => void
  onSelect: (id: string) => void
  selectedId: string | null
  indentLevel: number
}

function TreeNodeRow({ node, expandedIds, onToggle, onSelect, selectedId, indentLevel }: TreeNodeRowProps) {
  const isExpanded = expandedIds.has(node.asset.id)
  const hasChildren = node.children.length > 0
  const isSelected = selectedId === node.asset.id
  const isVirtual = node.asset.id.startsWith('__')
  const config = LAYER_CONFIG[node.asset.layer] ?? LAYER_CONFIG.scope

  return (
    <>
      <div
        className={cn(
          'group flex items-center gap-1.5 border-b border-gray-100 py-1.5 pr-3 transition-colors',
          isSelected ? 'bg-blue-50' : 'hover:bg-gray-50',
          isVirtual && 'bg-gray-50/50'
        )}
        style={{ paddingLeft: `${indentLevel * 20 + 8}px` }}
      >
        {/* Expand/collapse toggle */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onToggle(node.asset.id)
          }}
          className={cn(
            'flex h-5 w-5 flex-shrink-0 items-center justify-center rounded text-gray-400',
            hasChildren && 'hover:bg-gray-200 hover:text-gray-600'
          )}
          disabled={!hasChildren}
        >
          {hasChildren ? (
            isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <Minus className="h-3 w-3 text-gray-300" />
          )}
        </button>

        {/* Layer icon + badge */}
        <span className="text-sm">{config.icon}</span>
        <span className={cn(
          'flex-shrink-0 rounded px-1 py-0.5 text-[10px] font-semibold',
          config.bgColor, config.color, `border ${config.borderColor}`
        )}>
          {config.shortLabel}
        </span>

        {/* Asset name (clickable) */}
        <button
          onClick={() => !isVirtual && onSelect(node.asset.id)}
          className={cn(
            'min-w-0 flex-1 truncate text-left text-sm',
            isVirtual ? 'font-semibold text-gray-700' : 'font-medium text-gray-800 hover:text-blue-600',
            isSelected && 'text-blue-700'
          )}
          disabled={isVirtual}
        >
          {node.asset.name}
        </button>

        {/* Child count */}
        {hasChildren && (
          <span className="flex-shrink-0 text-[10px] text-gray-400">
            {node.children.length}
          </span>
        )}

        {/* Compact Schutzbedarf indicators (C/I/A/AU) */}
        {!isVirtual && (
          <div className="ml-1 flex flex-shrink-0 gap-0.5">
            {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((goal) => {
              const level = node.asset[goal]
              const label = goal === 'vertraulichkeit' ? 'C' : goal === 'integritaet' ? 'I' : goal === 'verfuegbarkeit' ? 'A' : 'AU'
              return (
                <Tooltip key={goal}>
                  <TooltipTrigger asChild>
                    <div className={cn('h-3.5 w-3.5 rounded-sm', getLevelBg(level))} />
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    <p className="text-xs">{label}: {getLevelLabel(level)}</p>
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        )}
      </div>

      {/* Render children if expanded */}
      {isExpanded && node.children.map((child) => (
        <TreeNodeRow
          key={child.asset.id}
          node={child}
          expandedIds={expandedIds}
          onToggle={onToggle}
          onSelect={onSelect}
          selectedId={selectedId}
          indentLevel={indentLevel + 1}
        />
      ))}
    </>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────

export function AssetHierarchyTree({ assets, onSelectAsset, selectedAssetId }: AssetHierarchyTreeProps) {
  const tree = useMemo(() => buildTreeFromAssets(assets), [assets])

  // Start with first two levels expanded (Tangany + Subscopes)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const initial = new Set<string>()
    for (const node of tree) {
      initial.add(node.asset.id)
      for (const child of node.children) {
        initial.add(child.asset.id)
      }
    }
    return initial
  })

  const handleToggle = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const handleExpandAll = useCallback(() => {
    const all = new Set<string>()
    function collect(nodes: TreeNode[]) {
      for (const n of nodes) {
        all.add(n.asset.id)
        collect(n.children)
      }
    }
    collect(tree)
    setExpandedIds(all)
  }, [tree])

  const handleCollapseAll = useCallback(() => {
    // Keep only root expanded
    const root = new Set<string>()
    for (const n of tree) root.add(n.asset.id)
    setExpandedIds(root)
  }, [tree])

  // Count total visible nodes
  const totalNodes = assets.length

  return (
    <div className="flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b bg-gray-50/80 px-3 py-2">
        <span className="text-xs font-medium text-gray-500">
          Hierarchie — {totalNodes} Assets
        </span>
        <div className="flex gap-1">
          <button
            onClick={handleExpandAll}
            className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-200 hover:text-gray-700"
          >
            Alle öffnen
          </button>
          <button
            onClick={handleCollapseAll}
            className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-200 hover:text-gray-700"
          >
            Alle schließen
          </button>
        </div>
      </div>

      {/* Tree */}
      <div className="max-h-[600px] overflow-y-auto">
        {tree.map((node) => (
          <TreeNodeRow
            key={node.asset.id}
            node={node}
            expandedIds={expandedIds}
            onToggle={handleToggle}
            onSelect={onSelectAsset}
            selectedId={selectedAssetId}
            indentLevel={0}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 border-t bg-gray-50/50 px-3 py-2">
        <span className="text-[10px] font-medium text-gray-400">Schutzbedarf:</span>
        <div className="flex items-center gap-1">
          <div className="h-3 w-3 rounded-sm bg-emerald-500" />
          <span className="text-[10px] text-gray-500">Normal</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-3 w-3 rounded-sm bg-amber-500" />
          <span className="text-[10px] text-gray-500">Hoch</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-3 w-3 rounded-sm bg-red-500" />
          <span className="text-[10px] text-gray-500">Sehr hoch</span>
        </div>
      </div>
    </div>
  )
}

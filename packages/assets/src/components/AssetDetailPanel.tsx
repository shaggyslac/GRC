import { useState, useMemo } from 'react'
import { GitBranch, Link2, Star, Trash2, ExternalLink } from 'lucide-react'
import { Badge, Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@grc/shared/ui'
import { Sheet, SheetHeader, SheetContent } from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import type { Asset } from '@grc/shared/types/domain'
import type { AssetLayer, ProtectionLevel, ProtectionGoal } from '@grc/shared/types/enums'
import type { ProtectionAssessment } from '../hooks/useProtectionAssessments'
import { useAssetDependencies, useMutateAssetDependency } from '../hooks/useAssets'
import { ProtectionAssessmentForm } from './ProtectionAssessmentForm'
import { InheritanceChain } from './InheritanceChain'
import { AssetLinkModal } from './AssetLinkModal'

// ─── Constants ──────────────────────────────────────────────────────────

interface AssetDetailPanelProps {
  asset: Asset | null
  allAssets: Asset[]
  assessments: ProtectionAssessment[]
  open: boolean
  onClose: () => void
  onSelectAsset: (assetId: string) => void
}

const LAYER_LABELS: Record<string, string> = {
  scope: 'Scope', subscope: 'Subscope',
  grouped_process: 'Gruppierter Prozess', geschaeftsprozess: 'Gruppierter Prozess',
  granularer_prozess: 'Granularer Prozess', informationswert: 'Informationswert',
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

function getLevelColor(level: ProtectionLevel): string {
  switch (level) {
    case 'sehr_hoch': return 'bg-red-100 text-red-800'
    case 'hoch': return 'bg-amber-100 text-amber-800'
    case 'normal': return 'bg-emerald-100 text-emerald-800'
    default: return 'bg-gray-100 text-gray-800'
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
  switch (level) {
    case 'sehr_hoch': return 3
    case 'hoch': return 2
    case 'normal': return 1
    default: return 0
  }
}

const DEPENDENCY_TYPE_LABELS: Record<string, string> = {
  verarbeitet_in: 'wird verarbeitet in',
  genutzt_von: 'wird genutzt von',
  gespeichert_in: 'wird gespeichert in',
  abhaengig_von: 'ist abhängig von',
  betrieben_auf: 'wird betrieben auf',
  bereitgestellt_durch: 'wird bereitgestellt durch',
  befindet_sich_in: 'befindet sich in',
}

// ─── Component ──────────────────────────────────────────────────────────

export function AssetDetailPanel({ asset, allAssets, assessments, open, onClose, onSelectAsset }: AssetDetailPanelProps) {
  const [linkModalOpen, setLinkModalOpen] = useState(false)
  const { data: dependencies } = useAssetDependencies(asset?.id ?? null)
  const { createDependency, deleteDependency } = useMutateAssetDependency()

  // Build linked assets info
  const linkedAssets = useMemo(() => {
    if (!asset || !dependencies || !allAssets.length) return { outgoing: [], incoming: [] }

    const assetMap = new Map(allAssets.map((a) => [a.id, a]))

    const outgoing = dependencies
      .filter((d) => d.source_asset_id === asset.id)
      .map((d) => ({
        dependency: d,
        linkedAsset: assetMap.get(d.target_asset_id),
        direction: 'outgoing' as const,
      }))
      .filter((d) => d.linkedAsset)

    const incoming = dependencies
      .filter((d) => d.target_asset_id === asset.id)
      .map((d) => ({
        dependency: d,
        linkedAsset: assetMap.get(d.source_asset_id),
        direction: 'incoming' as const,
      }))
      .filter((d) => d.linkedAsset)

    return { outgoing, incoming }
  }, [asset, dependencies, allAssets])

  // Identify which linked Information Values "drive" the protection level (Maximalprinzip)
  const protectionDrivers = useMemo(() => {
    if (!asset) return new Map<ProtectionGoal, { assetId: string; assetName: string; level: ProtectionLevel }>()

    const drivers = new Map<ProtectionGoal, { assetId: string; assetName: string; level: ProtectionLevel }>()
    const allLinked = [...linkedAssets.outgoing, ...linkedAssets.incoming]
      .map((l) => l.linkedAsset)
      .filter((a): a is Asset => !!a && a.layer === 'informationswert')

    const goals: ProtectionGoal[] = ['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet']
    for (const goal of goals) {
      let maxLevel: ProtectionLevel = 'normal'
      let maxAsset: Asset | null = null
      for (const linked of allLinked) {
        if (getLevelValue(linked[goal]) > getLevelValue(maxLevel)) {
          maxLevel = linked[goal]
          maxAsset = linked
        }
      }
      if (maxAsset) {
        drivers.set(goal, { assetId: maxAsset.id, assetName: maxAsset.name, level: maxLevel })
      }
    }
    return drivers
  }, [asset, linkedAssets])

  const existingLinkIds = useMemo(() => {
    if (!dependencies) return []
    return dependencies.map((d) =>
      d.source_asset_id === asset?.id ? d.target_asset_id : d.source_asset_id
    )
  }, [dependencies, asset])

  if (!asset) return null

  const parentAsset = asset.parent_asset_id
    ? allAssets.find((a) => a.id === asset.parent_asset_id)
    : null
  const childAssets = allAssets.filter((a) => a.parent_asset_id === asset.id)

  const handleCreateLink = async (targetAssetId: string, dependencyType: string) => {
    await createDependency.mutateAsync({
      source_asset_id: asset.id,
      target_asset_id: targetAssetId,
      dependency_type: dependencyType,
    })
  }

  const handleDeleteLink = async (dependencyId: string) => {
    await deleteDependency.mutateAsync(dependencyId)
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Sheet open={open} onClose={onClose}>
        <SheetHeader>
          <div className="flex items-start gap-3 pr-8">
            <div className="flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge className={cn('text-xs', LAYER_COLORS[asset.layer] ?? 'bg-gray-100 text-gray-700')}>
                  {LAYER_LABELS[asset.layer] ?? asset.layer}
                </Badge>
                {asset.scope && <Badge className="bg-gray-100 text-xs text-gray-600">{asset.scope}</Badge>}
                {asset.jira_object_key && (
                  <span className="font-mono text-xs text-blue-600">{asset.jira_object_key}</span>
                )}
              </div>
              <h2 className="text-lg font-semibold text-gray-900">{asset.name}</h2>
              {asset.description && <p className="mt-1 text-sm text-gray-600">{asset.description}</p>}
            </div>
          </div>
        </SheetHeader>

        <SheetContent className="space-y-6">
          {/* Current Schutzbedarf with driver info */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-800">Aktueller Schutzbedarf</h3>
            <div className="grid grid-cols-2 gap-2">
              {([
                { key: 'vertraulichkeit' as const, label: 'C', fullLabel: 'Vertraulichkeit' },
                { key: 'integritaet' as const, label: 'I', fullLabel: 'Integrität' },
                { key: 'verfuegbarkeit' as const, label: 'A', fullLabel: 'Verfügbarkeit' },
                { key: 'authentizitaet' as const, label: 'AU', fullLabel: 'Authentizität' },
              ]).map((goal) => {
                const level = asset[goal.key]
                const driver = protectionDrivers.get(goal.key)
                return (
                  <div key={goal.key} className="rounded-lg border bg-gray-50 p-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-medium uppercase text-gray-500">{goal.fullLabel}</p>
                      <Badge className={cn('text-xs', getLevelColor(level))}>
                        {getLevelLabel(level)}
                      </Badge>
                    </div>
                    {driver && (
                      <div className="mt-1 flex items-center gap-1">
                        <Star className="h-3 w-3 text-amber-500" />
                        <button
                          onClick={() => onSelectAsset(driver.assetId)}
                          className="truncate text-[10px] text-blue-600 hover:underline"
                        >
                          {driver.assetName}
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            {protectionDrivers.size > 0 && (
              <p className="mt-1.5 flex items-center gap-1 text-[10px] text-gray-400">
                <Star className="h-3 w-3 text-amber-500" /> = Informationswert der den Schutzbedarf bestimmt (Maximalprinzip)
              </p>
            )}
          </div>

          {/* Vererbungskette */}
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-800">
              <GitBranch className="h-4 w-4" />
              Vererbungskette
            </h3>
            <InheritanceChain
              asset={asset}
              allAssets={allAssets}
              onSelectAsset={(id) => id !== asset.id && onSelectAsset(id)}
            />
          </div>

          {/* Verknüpfungen (Links) */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                <Link2 className="h-4 w-4" />
                Verknüpfungen
                {dependencies && dependencies.length > 0 && (
                  <span className="text-xs font-normal text-gray-400">({dependencies.length})</span>
                )}
              </h3>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setLinkModalOpen(true)}
                className="h-7 gap-1 text-xs"
              >
                <Link2 className="h-3 w-3" />
                Verknüpfen
              </Button>
            </div>

            {/* Outgoing links */}
            {linkedAssets.outgoing.length > 0 && (
              <div className="mb-2">
                <p className="mb-1 text-[10px] font-medium uppercase text-gray-400">Ausgehend</p>
                <div className="space-y-1">
                  {linkedAssets.outgoing.map(({ dependency, linkedAsset }) => linkedAsset && (
                    <div key={dependency.id} className="group flex items-center gap-2 rounded-md border bg-white px-2.5 py-1.5">
                      <Badge className={cn('text-[10px]', LAYER_COLORS[linkedAsset.layer] ?? 'bg-gray-100')}>
                        {LAYER_LABELS[linkedAsset.layer]?.substring(0, 3) ?? '?'}
                      </Badge>
                      <button
                        onClick={() => onSelectAsset(linkedAsset.id)}
                        className="min-w-0 flex-1 truncate text-left text-xs font-medium text-blue-600 hover:underline"
                      >
                        {linkedAsset.name}
                      </button>
                      <span className="text-[10px] text-gray-400">
                        {DEPENDENCY_TYPE_LABELS[dependency.dependency_type] ?? dependency.dependency_type}
                      </span>
                      {/* Protection dots */}
                      <div className="flex gap-0.5">
                        {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((g) => (
                          <div key={g} className={cn('h-2.5 w-2.5 rounded-sm',
                            linkedAsset[g] === 'sehr_hoch' ? 'bg-red-500' :
                            linkedAsset[g] === 'hoch' ? 'bg-amber-500' : 'bg-emerald-500'
                          )} />
                        ))}
                      </div>
                      <button
                        onClick={() => handleDeleteLink(dependency.id)}
                        className="hidden text-gray-400 hover:text-red-500 group-hover:block"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Incoming links */}
            {linkedAssets.incoming.length > 0 && (
              <div className="mb-2">
                <p className="mb-1 text-[10px] font-medium uppercase text-gray-400">Eingehend</p>
                <div className="space-y-1">
                  {linkedAssets.incoming.map(({ dependency, linkedAsset }) => linkedAsset && (
                    <div key={dependency.id} className="group flex items-center gap-2 rounded-md border bg-white px-2.5 py-1.5">
                      {linkedAsset.layer === 'informationswert' && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Star className="h-3 w-3 flex-shrink-0 text-amber-500" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs">Informationswert — bestimmt den Schutzbedarf</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      <Badge className={cn('text-[10px]', LAYER_COLORS[linkedAsset.layer] ?? 'bg-gray-100')}>
                        {LAYER_LABELS[linkedAsset.layer]?.substring(0, 3) ?? '?'}
                      </Badge>
                      <button
                        onClick={() => onSelectAsset(linkedAsset.id)}
                        className="min-w-0 flex-1 truncate text-left text-xs font-medium text-blue-600 hover:underline"
                      >
                        {linkedAsset.name}
                      </button>
                      <div className="flex gap-0.5">
                        {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((g) => (
                          <div key={g} className={cn('h-2.5 w-2.5 rounded-sm',
                            linkedAsset[g] === 'sehr_hoch' ? 'bg-red-500' :
                            linkedAsset[g] === 'hoch' ? 'bg-amber-500' : 'bg-emerald-500'
                          )} />
                        ))}
                      </div>
                      <button
                        onClick={() => handleDeleteLink(dependency.id)}
                        className="hidden text-gray-400 hover:text-red-500 group-hover:block"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(!dependencies || dependencies.length === 0) && (
              <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-3 py-4 text-center text-xs text-gray-500">
                Noch keine Verknüpfungen vorhanden
              </p>
            )}
          </div>

          {/* Parent/Child hierarchy */}
          {(parentAsset || childAssets.length > 0) && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-gray-800">Hierarchie (Parent-Referenz)</h3>
              <div className="space-y-2">
                {parentAsset && (
                  <div className="flex items-center gap-2 rounded-lg border bg-gray-50 px-3 py-2">
                    <span className="text-xs font-medium text-gray-500">Eltern:</span>
                    <button onClick={() => onSelectAsset(parentAsset.id)} className="text-sm font-medium text-blue-600 hover:underline">
                      {parentAsset.name}
                    </button>
                    <Badge className={cn('text-[10px]', LAYER_COLORS[parentAsset.layer] ?? 'bg-gray-100')}>
                      {LAYER_LABELS[parentAsset.layer] ?? parentAsset.layer}
                    </Badge>
                  </div>
                )}
                {childAssets.length > 0 && (
                  <div className="rounded-lg border bg-gray-50 px-3 py-2">
                    <span className="text-xs font-medium text-gray-500">Kinder ({childAssets.length}):</span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {childAssets.slice(0, 10).map((child) => (
                        <button key={child.id} onClick={() => onSelectAsset(child.id)}
                          className="inline-flex items-center gap-1 rounded-md border bg-white px-2 py-1 text-xs text-blue-600 hover:bg-blue-50"
                        >
                          {child.name}
                        </button>
                      ))}
                      {childAssets.length > 10 && (
                        <span className="px-2 py-1 text-xs text-gray-400">+{childAssets.length - 10} weitere</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Metadata */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-800">Metadaten</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {asset.categorization && (
                <div className="rounded-md bg-gray-50 p-2">
                  <span className="text-gray-500">Kategorisierung</span>
                  <p className="font-medium text-gray-700">{asset.categorization}</p>
                </div>
              )}
              {asset.app_type && (
                <div className="rounded-md bg-gray-50 p-2">
                  <span className="text-gray-500">App-Typ</span>
                  <p className="font-medium text-gray-700">{asset.app_type}</p>
                </div>
              )}
              {asset.classification && (
                <div className="rounded-md bg-gray-50 p-2">
                  <span className="text-gray-500">Klassifizierung</span>
                  <p className="font-medium text-gray-700">{asset.classification}</p>
                </div>
              )}
              {asset.criticality_rating && (
                <div className="rounded-md bg-gray-50 p-2">
                  <span className="text-gray-500">DORA Criticality</span>
                  <p className="font-medium text-gray-700">{asset.criticality_rating}</p>
                </div>
              )}
              <div className="rounded-md bg-gray-50 p-2">
                <span className="text-gray-500">Erstellt</span>
                <p className="font-medium text-gray-700">{new Date(asset.created_at).toLocaleDateString('de-DE')}</p>
              </div>
              <div className="rounded-md bg-gray-50 p-2">
                <span className="text-gray-500">Aktualisiert</span>
                <p className="font-medium text-gray-700">{new Date(asset.updated_at).toLocaleDateString('de-DE')}</p>
              </div>
            </div>
          </div>

          {/* Protection Assessment Form */}
          <ProtectionAssessmentForm
            assetId={asset.id}
            assetName={asset.name}
            assessments={assessments}
          />
        </SheetContent>
      </Sheet>

      {/* Asset Link Modal */}
      <AssetLinkModal
        open={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
        sourceAsset={asset}
        allAssets={allAssets}
        existingLinks={existingLinkIds}
        onCreateLink={handleCreateLink}
      />
    </TooltipProvider>
  )
}

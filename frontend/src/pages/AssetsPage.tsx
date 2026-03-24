'use client'

import { useState, useMemo, useCallback } from 'react'
import { Plus, Loader2, Search, ChevronDown, ChevronRight, LayoutList, GitFork, Link2 } from 'lucide-react'
import type { ProtectionLevel, AssetLayer } from '@/types'
import type { Asset } from '@/types/domain'
import { useQueryClient } from '@tanstack/react-query'
import { useAssets, useMutateAsset, useAllAssetDependencies, useMutateAssetDependency } from '@/hooks/useAssets'
import {
  useProtectionAssessments,
  useAllProtectionAssessments,
} from '@/hooks/useProtectionAssessments'
import type { ProtectionAssessment } from '@/hooks/useProtectionAssessments'
import {
  Button,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Badge,
  Card,
  Select,
  Label,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import { AssetKpiTiles } from '@/components/assets/AssetKpiTiles'
import { AssetLayerFilter } from '@/components/assets/AssetLayerFilter'
import { AssetHeatmap } from '@/components/assets/AssetHeatmap'
import { AssetDetailPanel } from '@/components/assets/AssetDetailPanel'
import { AssetHierarchyTree } from '@/components/assets/AssetHierarchyTree'
import { AssetFocusEditor } from '@/components/assets/AssetFocusEditor'
import { AiAssetAssistant } from '@/components/assets/AiAssetAssistant'

// ─── Constants ──────────────────────────────────────────────────────────

const LAYER_NAMES: Record<AssetLayer, string> = {
  scope: 'Scope (Institution)',
  subscope: 'Subscope (Bereich)',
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

const ASSET_LAYERS: AssetLayer[] = [
  'grouped_process',
  'granularer_prozess',
  'informationswert',
  'anwendung',
  'idv',
  'dienstleister',
  'it_system',
  'raeumlichkeit',
]

const SUBSCOPES = ['FIN', 'DAO', 'IT-OPS', 'ECM', 'SLS', 'HR', 'LCM', 'PD', 'OM']

// ─── Protection level helpers ───────────────────────────────────────────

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
    case 'normal': return 'Normal'
    case 'hoch': return 'Hoch'
    case 'sehr_hoch': return 'Sehr hoch'
    default: return level
  }
}

// ─── Assessment status helpers ──────────────────────────────────────────

function getAssessmentStatus(assetId: string, assessmentMap: Map<string, number>): {
  count: number
  color: string
  label: string
} {
  const count = assessmentMap.get(assetId) ?? 0
  if (count >= 4) return { count, color: 'bg-emerald-500', label: 'Vollständig' }
  if (count > 0) return { count, color: 'bg-amber-500', label: `${count}/4` }
  return { count, color: 'bg-red-500', label: 'Offen' }
}

// ─── Create Asset Form ──────────────────────────────────────────────────

interface CreateAssetFormState {
  name: string
  layer: AssetLayer | ''
  description: string
}

// ─── Component ──────────────────────────────────────────────────────────

export function AssetsPage() {
  const queryClient = useQueryClient()
  const { data: assets, isLoading, error } = useAssets()
  const { data: allAssessments } = useAllProtectionAssessments()
  const { createAsset } = useMutateAsset()
  const { data: allDependencies } = useAllAssetDependencies()
  const { createDependency, deleteDependency } = useMutateAssetDependency()

  // Filter state
  const [selectedLayers, setSelectedLayers] = useState<AssetLayer[]>([])
  const [selectedSubscopes, setSelectedSubscopes] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  // Detail panel state
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null)

  // Heatmap collapsed state
  const [heatmapOpen, setHeatmapOpen] = useState(true)

  // Create form state
  const [formState, setFormState] = useState<CreateAssetFormState>({
    name: '',
    layer: '',
    description: '',
  })

  // Selected asset for detail panel
  const selectedAsset = useMemo(
    () => assets?.find((a) => a.id === selectedAssetId) ?? null,
    [assets, selectedAssetId]
  )

  // Assessments for selected asset
  const { data: selectedAssetAssessments } = useProtectionAssessments(selectedAssetId)

  // Assessment count per asset (for status indicator)
  const assessmentCountMap = useMemo(() => {
    const map = new Map<string, number>()
    if (!allAssessments) return map
    for (const a of allAssessments) {
      map.set(a.asset_id, (map.get(a.asset_id) ?? 0) + 1)
    }
    return map
  }, [allAssessments])

  // Filter logic
  const filteredAssets = useMemo(() => {
    if (!assets) return []
    return assets.filter((asset) => {
      // Layer filter
      if (selectedLayers.length > 0) {
        const normalizedLayer = asset.layer === 'geschaeftsprozess' ? 'grouped_process' : asset.layer
        if (!selectedLayers.includes(normalizedLayer as AssetLayer)) return false
      }

      // Subscope filter
      if (selectedSubscopes.length > 0) {
        if (!asset.scope || !selectedSubscopes.some((s) => asset.scope?.includes(s))) return false
      }

      // Search
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        const matchesSearch =
          asset.name.toLowerCase().includes(q) ||
          (asset.description?.toLowerCase().includes(q) ?? false) ||
          (asset.scope?.toLowerCase().includes(q) ?? false) ||
          (asset.categorization?.toLowerCase().includes(q) ?? false) ||
          (asset.jira_object_key?.toLowerCase().includes(q) ?? false)
        if (!matchesSearch) return false
      }

      return true
    })
  }, [assets, selectedLayers, selectedSubscopes, searchQuery])

  // Layer filter handlers
  const handleToggleLayer = useCallback((layer: AssetLayer) => {
    setSelectedLayers((prev) =>
      prev.includes(layer) ? prev.filter((l) => l !== layer) : [...prev, layer]
    )
  }, [])

  const handleClearLayerFilter = useCallback(() => {
    setSelectedLayers([])
  }, [])

  // Subscope filter handler
  const handleToggleSubscope = useCallback((scope: string) => {
    setSelectedSubscopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    )
  }, [])

  // Detail panel handler
  const handleSelectAsset = useCallback((assetId: string) => {
    setSelectedAssetId(assetId)
  }, [])

  // Create asset
  const handleCreateAsset = async () => {
    if (!formState.name.trim() || !formState.layer) return
    try {
      await createAsset.mutateAsync({
        name: formState.name,
        layer: formState.layer as AssetLayer,
        description: formState.description || null,
        jira_asset_id: null,
        parent_asset_id: null,
        vertraulichkeit: 'normal',
        integritaet: 'normal',
        verfuegbarkeit: 'normal',
        authentizitaet: 'normal',
      })
      setFormState({ name: '', layer: '', description: '' })
      setDialogOpen(false)
    } catch (err) {
      console.error('Error creating asset:', err)
    }
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="space-y-5 p-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Strukturanalyse — Assets
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Verwalten Sie die IT-Systemlandschaft und Informationswerte nach BSI 200-2
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Neues Asset
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Neues Asset erstellen</DialogTitle>
                <DialogDescription>
                  Fügen Sie ein neues Asset zur Strukturanalyse hinzu
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="asset-name">Name *</Label>
                  <Input
                    id="asset-name"
                    placeholder="z.B. Kundendatenbank"
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="asset-layer">Ebene *</Label>
                  <Select
                    id="asset-layer"
                    value={formState.layer}
                    onChange={(e) =>
                      setFormState({ ...formState, layer: e.target.value as AssetLayer })
                    }
                    placeholder="Ebene wählen"
                    options={ASSET_LAYERS.map((layer) => ({
                      value: layer,
                      label: LAYER_NAMES[layer],
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="asset-description">Beschreibung</Label>
                  <Textarea
                    id="asset-description"
                    placeholder="Optionale Beschreibung..."
                    value={formState.description}
                    onChange={(e) =>
                      setFormState({ ...formState, description: e.target.value })
                    }
                    rows={3}
                  />
                </div>
                <Button
                  onClick={handleCreateAsset}
                  disabled={createAsset.isPending}
                  className="w-full"
                >
                  {createAsset.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Asset erstellen
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* KPI Tiles */}
        {!isLoading && assets && (
          <AssetKpiTiles
            assets={assets as Asset[]}
            assessments={allAssessments ?? []}
          />
        )}

        {/* Heatmap (collapsible) */}
        {!isLoading && assets && (
          <Card className="overflow-hidden">
            <button
              onClick={() => setHeatmapOpen(!heatmapOpen)}
              className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-gray-50"
            >
              <span className="text-sm font-semibold text-gray-700">
                Schutzbedarfs-Heatmap
              </span>
              {heatmapOpen ? (
                <ChevronDown className="h-4 w-4 text-gray-400" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-400" />
              )}
            </button>
            {heatmapOpen && (
              <div className="px-4 pb-4">
                <AssetHeatmap
                  assets={assets as Asset[]}
                  assessments={allAssessments ?? []}
                />
              </div>
            )}
          </Card>
        )}

        {/* View Tabs: Tabelle / Hierarchie */}
        <Tabs defaultValue="table">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="table" className="gap-1.5">
                <LayoutList className="h-3.5 w-3.5" />
                Tabelle
              </TabsTrigger>
              <TabsTrigger value="hierarchy" className="gap-1.5">
                <GitFork className="h-3.5 w-3.5" />
                Hierarchie
              </TabsTrigger>
              <TabsTrigger value="editor" className="gap-1.5">
                <Link2 className="h-3.5 w-3.5" />
                Verknüpfungen
              </TabsTrigger>
            </TabsList>
          </div>

          {/* ─── TABLE VIEW ─── */}
          <TabsContent value="table">
            {/* Filter Section */}
            <Card className="mb-5 p-4">
              <div className="space-y-3">
                {/* Layer Filter (Kacheln) */}
                {assets && (
                  <AssetLayerFilter
                    assets={assets as Asset[]}
                    selectedLayers={selectedLayers}
                    onToggleLayer={handleToggleLayer}
                    onClearFilter={handleClearLayerFilter}
                  />
                )}

                {/* Subscope Filter Tags */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-500">Scope:</span>
                  {SUBSCOPES.map((scope) => {
                    const isActive = selectedSubscopes.includes(scope)
                    return (
                      <button
                        key={scope}
                        onClick={() => handleToggleSubscope(scope)}
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-xs font-medium transition-all',
                          isActive
                            ? 'border-blue-400 bg-blue-50 text-blue-700'
                            : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
                        )}
                      >
                        {scope}
                      </button>
                    )
                  })}
                  {selectedSubscopes.length > 0 && (
                    <button
                      onClick={() => setSelectedSubscopes([])}
                      className="text-xs text-gray-400 hover:text-gray-600"
                    >
                      Zurücksetzen
                    </button>
                  )}
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    placeholder="Suche nach Name, Scope, Kategorisierung, JSM-Key..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </Card>

            {/* Assets Table */}
            <Card>
          {isLoading ? (
            <div className="flex items-center justify-center p-12">
              <div className="space-y-2 text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-gray-400" />
                <p className="text-sm text-gray-600">Lade Assets...</p>
              </div>
            </div>
          ) : error ? (
            <div className="p-12 text-center">
              <p className="text-red-600">
                Fehler beim Laden der Assets: {error.message}
              </p>
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-600">
                {assets?.length === 0
                  ? 'Noch keine Assets vorhanden. Erstellen Sie ein neues Asset.'
                  : 'Keine Assets gefunden, die den Filterkriterien entsprechen.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b bg-gray-50/50">
                    <TableHead className="w-20 font-semibold">JSM-Key</TableHead>
                    <TableHead className="font-semibold">Name</TableHead>
                    <TableHead className="font-semibold">Ebene</TableHead>
                    <TableHead className="font-semibold">Scope</TableHead>
                    <TableHead className="text-center font-semibold">Schutzbedarf</TableHead>
                    <TableHead className="text-center font-semibold">Bewertung</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAssets.map((asset) => {
                    const status = getAssessmentStatus(asset.id, assessmentCountMap)
                    const isSelected = asset.id === selectedAssetId

                    return (
                      <TableRow
                        key={asset.id}
                        className={cn(
                          'cursor-pointer transition-colors',
                          isSelected
                            ? 'bg-blue-50 hover:bg-blue-50'
                            : 'hover:bg-gray-50'
                        )}
                        onClick={() => handleSelectAsset(asset.id)}
                      >
                        {/* JSM Key */}
                        <TableCell>
                          {asset.jira_object_key ? (
                            <span className="font-mono text-xs text-blue-600">
                              {asset.jira_object_key}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </TableCell>

                        {/* Name */}
                        <TableCell>
                          <span className="text-sm font-medium text-gray-900">
                            {asset.name}
                          </span>
                        </TableCell>

                        {/* Layer */}
                        <TableCell>
                          <span className="text-xs text-gray-600">
                            {LAYER_NAMES[asset.layer as AssetLayer] ?? asset.layer}
                          </span>
                        </TableCell>

                        {/* Scope */}
                        <TableCell>
                          {asset.scope ? (
                            <span className="text-xs text-gray-600">{asset.scope}</span>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </TableCell>

                        {/* Compact Schutzbedarf (4 colored squares) */}
                        <TableCell>
                          <div className="flex items-center justify-center gap-1">
                            {(
                              [
                                { key: 'vertraulichkeit' as const, label: 'C' },
                                { key: 'integritaet' as const, label: 'I' },
                                { key: 'verfuegbarkeit' as const, label: 'A' },
                                { key: 'authentizitaet' as const, label: 'AU' },
                              ] as const
                            ).map((goal) => {
                              const level = asset[goal.key] as ProtectionLevel
                              return (
                                <Tooltip key={goal.key}>
                                  <TooltipTrigger asChild>
                                    <div
                                      className={cn(
                                        'h-5 w-5 rounded-sm',
                                        getLevelBgColor(level)
                                      )}
                                    />
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p className="text-xs">
                                      {goal.label}: {getLevelLabel(level)}
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              )
                            })}
                          </div>
                        </TableCell>

                        {/* Assessment status */}
                        <TableCell>
                          <div className="flex items-center justify-center gap-1.5">
                            <div
                              className={cn('h-2.5 w-2.5 rounded-full', status.color)}
                            />
                            <span className="text-xs text-gray-600">{status.label}</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>

            {/* Summary */}
            {!isLoading && assets && assets.length > 0 && (
              <div className="mt-3 text-center text-xs text-gray-500">
                {filteredAssets.length === assets.length
                  ? `${assets.length} Assets`
                  : `${filteredAssets.length} von ${assets.length} Assets angezeigt`}
              </div>
            )}
          </TabsContent>

          {/* ─── HIERARCHY VIEW ─── */}
          <TabsContent value="hierarchy">
            <Card className="overflow-hidden">
              {isLoading ? (
                <div className="flex items-center justify-center p-12">
                  <Loader2 className="mr-2 h-6 w-6 animate-spin text-gray-400" />
                  <span className="text-sm text-gray-600">Lade Hierarchie...</span>
                </div>
              ) : assets && assets.length > 0 ? (
                <AssetHierarchyTree
                  assets={assets as Asset[]}
                  onSelectAsset={handleSelectAsset}
                  selectedAssetId={selectedAssetId}
                />
              ) : (
                <div className="p-12 text-center text-sm text-gray-500">
                  Keine Assets vorhanden.
                </div>
              )}
            </Card>
          </TabsContent>

          {/* ─── LINK EDITOR VIEW ─── */}
          <TabsContent value="editor">
            <Card className="overflow-hidden">
              {isLoading ? (
                <div className="flex items-center justify-center p-12">
                  <Loader2 className="mr-2 h-6 w-6 animate-spin text-gray-400" />
                  <span className="text-sm text-gray-600">Lade Verknüpfungseditor...</span>
                </div>
              ) : assets && assets.length > 0 ? (
                <AssetFocusEditor
                  assets={assets as Asset[]}
                  dependencies={allDependencies ?? []}
                  onCreateLink={async (sourceId, targetId, depType) => {
                    await createDependency.mutateAsync({
                      source_asset_id: sourceId,
                      target_asset_id: targetId,
                      dependency_type: depType,
                    })
                  }}
                  onDeleteLink={async (depId) => {
                    await deleteDependency.mutateAsync(depId)
                  }}
                  onSelectAssetDetail={handleSelectAsset}
                />
              ) : (
                <div className="p-12 text-center text-sm text-gray-500">
                  Keine Assets vorhanden.
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>

        {/* Detail Panel (Slide-Over) */}
        <AssetDetailPanel
          asset={selectedAsset as Asset | null}
          allAssets={(assets as Asset[]) ?? []}
          assessments={selectedAssetAssessments ?? []}
          open={!!selectedAssetId}
          onClose={() => setSelectedAssetId(null)}
          onSelectAsset={handleSelectAsset}
        />

        {/* AI Assistant (floating chatbot) */}
        <AiAssetAssistant
          assets={(assets as Asset[]) ?? []}
          focusedAssetId={selectedAssetId}
          onAssetCreated={() => {
            queryClient.invalidateQueries({ queryKey: ['assets'] })
          }}
          onLinkCreated={() => {
            queryClient.invalidateQueries({ queryKey: ['asset_dependencies'] })
          }}
        />
      </div>
    </TooltipProvider>
  )
}

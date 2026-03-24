import { useState, useMemo } from 'react'
import { Search, Link2, ArrowRight, Loader2, CheckCircle2, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  Button,
  Input,
  Badge,
} from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import type { Asset } from '@grc/shared/types/domain'
import type { AssetLayer } from '@grc/shared/types/enums'

// ─── Types ──────────────────────────────────────────────────────────────

interface AssetLinkModalProps {
  open: boolean
  onClose: () => void
  sourceAsset: Asset
  allAssets: Asset[]
  existingLinks: string[] // IDs of already-linked assets
  onCreateLink: (targetAssetId: string, dependencyType: string) => Promise<void>
}

interface LayerOption {
  layer: AssetLayer
  label: string
  icon: string
}

const TARGET_LAYERS: LayerOption[] = [
  { layer: 'grouped_process', label: 'Gruppierter Prozess', icon: '📦' },
  { layer: 'granularer_prozess', label: 'Granularer Prozess', icon: '⚙️' },
  { layer: 'informationswert', label: 'Informationswert', icon: '📄' },
  { layer: 'anwendung', label: 'Anwendung', icon: '💻' },
  { layer: 'idv', label: 'IDV', icon: '📊' },
  { layer: 'dienstleister', label: 'Dienstleister', icon: '🏢' },
  { layer: 'it_system', label: 'IT-System', icon: '🖥️' },
  { layer: 'raeumlichkeit', label: 'Räumlichkeit', icon: '🏗️' },
]

const DEPENDENCY_TYPES: { value: string; label: string }[] = [
  { value: 'verarbeitet_in', label: 'wird verarbeitet in' },
  { value: 'genutzt_von', label: 'wird genutzt von' },
  { value: 'gespeichert_in', label: 'wird gespeichert in' },
  { value: 'abhaengig_von', label: 'ist abhängig von' },
  { value: 'betrieben_auf', label: 'wird betrieben auf' },
  { value: 'bereitgestellt_durch', label: 'wird bereitgestellt durch' },
  { value: 'befindet_sich_in', label: 'befindet sich in' },
]

// ─── Steps ──────────────────────────────────────────────────────────────

type Step = 'select_type' | 'select_asset' | 'confirm'

export function AssetLinkModal({ open, onClose, sourceAsset, allAssets, existingLinks, onCreateLink }: AssetLinkModalProps) {
  const [step, setStep] = useState<Step>('select_type')
  const [selectedLayer, setSelectedLayer] = useState<AssetLayer | null>(null)
  const [selectedTarget, setSelectedTarget] = useState<Asset | null>(null)
  const [dependencyType, setDependencyType] = useState('verarbeitet_in')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLinking, setIsLinking] = useState(false)
  const [linkSuccess, setLinkSuccess] = useState(false)

  // Filter available target assets
  const filteredTargets = useMemo(() => {
    if (!selectedLayer) return []
    return allAssets
      .filter((a) => {
        // Match layer (handle legacy alias)
        const normalizedLayer = a.layer === 'geschaeftsprozess' ? 'grouped_process' : a.layer
        if (normalizedLayer !== selectedLayer) return false
        // Exclude self
        if (a.id === sourceAsset.id) return false
        // Exclude already linked
        if (existingLinks.includes(a.id)) return false
        // Search filter
        if (searchQuery) {
          const q = searchQuery.toLowerCase()
          return (
            a.name.toLowerCase().includes(q) ||
            (a.jira_object_key?.toLowerCase().includes(q) ?? false) ||
            (a.scope?.toLowerCase().includes(q) ?? false)
          )
        }
        return true
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [allAssets, selectedLayer, sourceAsset.id, existingLinks, searchQuery])

  // Auto-suggest dependency type based on source/target layers
  const suggestDependencyType = (targetLayer: AssetLayer) => {
    const src = sourceAsset.layer
    if (src === 'informationswert' && (targetLayer === 'granularer_prozess' || targetLayer === 'grouped_process')) {
      return 'verarbeitet_in'
    }
    if (src === 'informationswert' && targetLayer === 'anwendung') {
      return 'gespeichert_in'
    }
    if (src === 'anwendung' && targetLayer === 'it_system') {
      return 'betrieben_auf'
    }
    if (src === 'it_system' && targetLayer === 'raeumlichkeit') {
      return 'befindet_sich_in'
    }
    if (targetLayer === 'dienstleister') {
      return 'bereitgestellt_durch'
    }
    return 'abhaengig_von'
  }

  const handleSelectLayer = (layer: AssetLayer) => {
    setSelectedLayer(layer)
    setDependencyType(suggestDependencyType(layer))
    setSearchQuery('')
    setStep('select_asset')
  }

  const handleSelectTarget = (asset: Asset) => {
    setSelectedTarget(asset)
    setStep('confirm')
  }

  const handleConfirmLink = async () => {
    if (!selectedTarget) return
    setIsLinking(true)
    try {
      await onCreateLink(selectedTarget.id, dependencyType)
      setLinkSuccess(true)
      setTimeout(() => {
        resetAndClose()
      }, 1200)
    } catch (err) {
      console.error('Error creating link:', err)
      setIsLinking(false)
    }
  }

  const resetAndClose = () => {
    setStep('select_type')
    setSelectedLayer(null)
    setSelectedTarget(null)
    setDependencyType('verarbeitet_in')
    setSearchQuery('')
    setIsLinking(false)
    setLinkSuccess(false)
    onClose()
  }

  const goBack = () => {
    if (step === 'confirm') {
      setSelectedTarget(null)
      setStep('select_asset')
    } else if (step === 'select_asset') {
      setSelectedLayer(null)
      setStep('select_type')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && resetAndClose()}>
      <DialogContent className="max-h-[80vh] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-blue-600" />
            Asset verknüpfen
          </DialogTitle>
          <DialogDescription>
            Verknüpfen Sie <strong>{sourceAsset.name}</strong> mit einem anderen Asset
          </DialogDescription>
        </DialogHeader>

        {/* Step indicator */}
        <div className="flex items-center gap-2 text-xs">
          <span className={cn('rounded-full px-2 py-0.5', step === 'select_type' ? 'bg-blue-100 text-blue-700 font-medium' : 'bg-gray-100 text-gray-500')}>
            1. Typ wählen
          </span>
          <ArrowRight className="h-3 w-3 text-gray-300" />
          <span className={cn('rounded-full px-2 py-0.5', step === 'select_asset' ? 'bg-blue-100 text-blue-700 font-medium' : 'bg-gray-100 text-gray-500')}>
            2. Asset wählen
          </span>
          <ArrowRight className="h-3 w-3 text-gray-300" />
          <span className={cn('rounded-full px-2 py-0.5', step === 'confirm' ? 'bg-blue-100 text-blue-700 font-medium' : 'bg-gray-100 text-gray-500')}>
            3. Bestätigen
          </span>
        </div>

        {/* Step 1: Select target type */}
        {step === 'select_type' && (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">Welchen Asset-Typ möchten Sie verknüpfen?</p>
            <div className="grid grid-cols-2 gap-2">
              {TARGET_LAYERS.map((opt) => (
                <button
                  key={opt.layer}
                  onClick={() => handleSelectLayer(opt.layer)}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2.5 text-left text-sm transition-all hover:border-blue-300 hover:bg-blue-50"
                >
                  <span className="text-lg">{opt.icon}</span>
                  <span className="font-medium text-gray-700">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Search and select target asset */}
        {step === 'select_asset' && selectedLayer && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <button onClick={goBack} className="text-xs text-blue-600 hover:underline">
                ← Zurück
              </button>
              <span className="text-sm text-gray-600">
                {TARGET_LAYERS.find((l) => l.layer === selectedLayer)?.label ?? selectedLayer} auswählen
              </span>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Suchen..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                autoFocus
              />
            </div>

            <div className="max-h-64 overflow-y-auto rounded-lg border">
              {filteredTargets.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500">
                  Keine passenden Assets gefunden
                </div>
              ) : (
                filteredTargets.map((asset) => (
                  <button
                    key={asset.id}
                    onClick={() => handleSelectTarget(asset)}
                    className="flex w-full items-center gap-2 border-b border-gray-100 px-3 py-2 text-left transition-colors last:border-b-0 hover:bg-blue-50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-800">{asset.name}</p>
                      <div className="flex items-center gap-2">
                        {asset.jira_object_key && (
                          <span className="font-mono text-[10px] text-blue-500">{asset.jira_object_key}</span>
                        )}
                        {asset.scope && (
                          <span className="text-[10px] text-gray-400">{asset.scope}</span>
                        )}
                      </div>
                    </div>
                    {/* C/I/A/AU dots */}
                    <div className="flex gap-0.5">
                      {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((g) => (
                        <div key={g} className={cn('h-3 w-3 rounded-sm',
                          asset[g] === 'sehr_hoch' ? 'bg-red-500' :
                          asset[g] === 'hoch' ? 'bg-amber-500' : 'bg-emerald-500'
                        )} />
                      ))}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Step 3: Confirm */}
        {step === 'confirm' && selectedTarget && (
          <div className="space-y-4">
            <button onClick={goBack} className="text-xs text-blue-600 hover:underline">
              ← Zurück
            </button>

            {/* Visual link representation */}
            <div className="flex items-center gap-3 rounded-lg border bg-gray-50 p-4">
              <div className="min-w-0 flex-1 rounded-md border bg-white p-2 text-center">
                <p className="truncate text-xs font-medium text-gray-800">{sourceAsset.name}</p>
                <p className="text-[10px] text-gray-500">
                  {TARGET_LAYERS.find((l) => l.layer === sourceAsset.layer || (sourceAsset.layer === 'geschaeftsprozess' && l.layer === 'grouped_process'))?.label ?? sourceAsset.layer}
                </p>
              </div>
              <ArrowRight className="h-5 w-5 flex-shrink-0 text-blue-500" />
              <div className="min-w-0 flex-1 rounded-md border border-blue-200 bg-blue-50 p-2 text-center">
                <p className="truncate text-xs font-medium text-blue-800">{selectedTarget.name}</p>
                <p className="text-[10px] text-blue-500">
                  {TARGET_LAYERS.find((l) => l.layer === selectedTarget.layer || (selectedTarget.layer === 'geschaeftsprozess' && l.layer === 'grouped_process'))?.label ?? selectedTarget.layer}
                </p>
              </div>
            </div>

            {/* Dependency type selector */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600">Beziehungstyp</label>
              <div className="flex flex-wrap gap-1.5">
                {DEPENDENCY_TYPES.map((dt) => (
                  <button
                    key={dt.value}
                    onClick={() => setDependencyType(dt.value)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs transition-all',
                      dependencyType === dt.value
                        ? 'border-blue-400 bg-blue-50 text-blue-700 font-medium'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    )}
                  >
                    {dt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Confirm button */}
            <Button
              onClick={handleConfirmLink}
              disabled={isLinking}
              className={cn('w-full', linkSuccess && 'bg-emerald-600 hover:bg-emerald-700')}
            >
              {isLinking ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verknüpfung erstellen...</>
              ) : linkSuccess ? (
                <><CheckCircle2 className="mr-2 h-4 w-4" /> Verknüpft!</>
              ) : (
                <><Link2 className="mr-2 h-4 w-4" /> Verknüpfung erstellen</>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

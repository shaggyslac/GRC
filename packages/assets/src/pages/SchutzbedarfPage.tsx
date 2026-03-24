'use client'

import { useMemo } from 'react'
import { Loader2, ArrowRight } from 'lucide-react'
import type { ProtectionLevel, AssetLayer } from '@grc/shared/types'
import { useAssets } from '../hooks/useAssets'
import {
  Badge,
  Card,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'

// Layer display names
const LAYER_NAMES: Record<AssetLayer, string> = {
  geschaeftsprozess: 'Geschäftsprozess',
  granularer_prozess: 'Granularer Prozess',
  informationswert: 'Informationswert',
  anwendung: 'Anwendung',
  dienstleister: 'Dienstleister',
  it_system: 'IT-System',
  raeumlichkeit: 'Räumlichkeit',
}

// Protection level badge styles
const getProtectionLevelColor = (level: ProtectionLevel): string => {
  switch (level) {
    case 'normal':
      return 'bg-gray-100 text-gray-800'
    case 'hoch':
      return 'bg-amber-100 text-amber-800'
    case 'sehr_hoch':
      return 'bg-red-100 text-red-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getProtectionLevelLabel = (level: ProtectionLevel): string => {
  switch (level) {
    case 'normal':
      return 'Normal'
    case 'hoch':
      return 'Hoch'
    case 'sehr_hoch':
      return 'Sehr hoch'
    default:
      return level
  }
}

interface ProtectionLevelDisplay {
  direct: ProtectionLevel
  inherited?: ProtectionLevel
}

const getMaxLevel = (...levels: (ProtectionLevel | undefined | null)[]): ProtectionLevel => {
  const levelOrder: Record<ProtectionLevel, number> = {
    normal: 0,
    hoch: 1,
    sehr_hoch: 2,
  }

  const validLevels = levels.filter((l): l is ProtectionLevel => l !== null && l !== undefined)
  if (validLevels.length === 0) return 'normal'

  return validLevels.reduce((max, level) => (levelOrder[level] > levelOrder[max] ? level : max), 'normal')
}

interface ProtectionRow {
  id: string
  name: string
  layer: AssetLayer
  vertraulichkeit: ProtectionLevelDisplay
  integritaet: ProtectionLevelDisplay
  verfuegbarkeit: ProtectionLevelDisplay
}

interface SummaryStat {
  level: ProtectionLevel
  count: number
  label: string
}

interface ProtectionTableProps {
  assets: ProtectionRow[]
  isLoading: boolean
  error: Error | null
}

const ProtectionTable = ({ assets, isLoading, error }: ProtectionTableProps) => {
  if (isLoading) {
    return (
      <Card>
        <div className="flex items-center justify-center p-12">
          <div className="space-y-2 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-gray-400" />
            <p className="text-sm text-gray-600">Lade Schutzbedarfsangaben...</p>
          </div>
        </div>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <div className="p-12 text-center">
          <p className="text-red-600">Fehler beim Laden der Daten: {error.message}</p>
        </div>
      </Card>
    )
  }

  if (assets.length === 0) {
    return (
      <Card>
        <div className="p-12 text-center">
          <p className="text-gray-600">Keine Assets in dieser Kategorie vorhanden</p>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-b">
              <TableHead className="font-semibold">Name</TableHead>
              <TableHead className="font-semibold">Ebene</TableHead>
              <TableHead colSpan={2} className="font-semibold">
                Vertraulichkeit
              </TableHead>
              <TableHead colSpan={2} className="font-semibold">
                Integrität
              </TableHead>
              <TableHead colSpan={2} className="font-semibold">
                Verfügbarkeit
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assets.map((asset) => (
              <TableRow key={asset.id} className="hover:bg-gray-50">
                <TableCell className="font-medium">{asset.name}</TableCell>
                <TableCell>
                  <span className="text-sm text-gray-700">{LAYER_NAMES[asset.layer]}</span>
                </TableCell>

                {/* Vertraulichkeit */}
                <TableCell>
                  <Badge className={cn('font-medium', getProtectionLevelColor(asset.vertraulichkeit.direct))}>
                    {getProtectionLevelLabel(asset.vertraulichkeit.direct)}
                  </Badge>
                </TableCell>
                <TableCell>
                  {asset.vertraulichkeit.inherited && asset.vertraulichkeit.inherited !== asset.vertraulichkeit.direct ? (
                    <div className="flex items-center gap-1">
                      <ArrowRight className="h-4 w-4 text-gray-400" />
                      <Badge variant="outline" className="text-xs">
                        {getProtectionLevelLabel(asset.vertraulichkeit.inherited)}
                      </Badge>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </TableCell>

                {/* Integrität */}
                <TableCell>
                  <Badge className={cn('font-medium', getProtectionLevelColor(asset.integritaet.direct))}>
                    {getProtectionLevelLabel(asset.integritaet.direct)}
                  </Badge>
                </TableCell>
                <TableCell>
                  {asset.integritaet.inherited && asset.integritaet.inherited !== asset.integritaet.direct ? (
                    <div className="flex items-center gap-1">
                      <ArrowRight className="h-4 w-4 text-gray-400" />
                      <Badge variant="outline" className="text-xs">
                        {getProtectionLevelLabel(asset.integritaet.inherited)}
                      </Badge>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </TableCell>

                {/* Verfügbarkeit */}
                <TableCell>
                  <Badge className={cn('font-medium', getProtectionLevelColor(asset.verfuegbarkeit.direct))}>
                    {getProtectionLevelLabel(asset.verfuegbarkeit.direct)}
                  </Badge>
                </TableCell>
                <TableCell>
                  {asset.verfuegbarkeit.inherited && asset.verfuegbarkeit.inherited !== asset.verfuegbarkeit.direct ? (
                    <div className="flex items-center gap-1">
                      <ArrowRight className="h-4 w-4 text-gray-400" />
                      <Badge variant="outline" className="text-xs">
                        {getProtectionLevelLabel(asset.verfuegbarkeit.inherited)}
                      </Badge>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  )
}

export function SchutzbedarfPage() {
  const { data: assets, isLoading, error } = useAssets()

  // Transform assets to display format
  const allAssets: ProtectionRow[] = useMemo(() => {
    if (!assets) return []

    return assets.map((asset) => ({
      id: asset.id,
      name: asset.name,
      layer: asset.layer as AssetLayer,
      vertraulichkeit: {
        direct: asset.vertraulichkeit as ProtectionLevel,
        inherited: asset.inherited_vertraulichkeit as ProtectionLevel | undefined,
      },
      integritaet: {
        direct: asset.integritaet as ProtectionLevel,
        inherited: asset.inherited_integritaet as ProtectionLevel | undefined,
      },
      verfuegbarkeit: {
        direct: asset.verfuegbarkeit as ProtectionLevel,
        inherited: asset.inherited_verfuegbarkeit as ProtectionLevel | undefined,
      },
    }))
  }, [assets])

  // Filter assets by category
  const geschaeftsprozesse = useMemo(
    () => allAssets.filter((a) => a.layer === 'geschaeftsprozess'),
    [allAssets]
  )

  const anwendungen = useMemo(() => allAssets.filter((a) => a.layer === 'anwendung'), [allAssets])

  const itSysteme = useMemo(() => allAssets.filter((a) => a.layer === 'it_system'), [allAssets])

  // Calculate summary statistics
  const calculateStats = (assetList: ProtectionRow[]): SummaryStat[] => {
    const counts = { normal: 0, hoch: 0, sehr_hoch: 0 }

    assetList.forEach((asset) => {
      // Get maximum level across all dimensions for this asset
      const maxLevel = getMaxLevel(
        asset.vertraulichkeit.direct,
        asset.integritaet.direct,
        asset.verfuegbarkeit.direct,
        asset.vertraulichkeit.inherited,
        asset.integritaet.inherited,
        asset.verfuegbarkeit.inherited
      )
      counts[maxLevel]++
    })

    return [
      { level: 'sehr_hoch', count: counts.sehr_hoch, label: 'Sehr hoch' },
      { level: 'hoch', count: counts.hoch, label: 'Hoch' },
      { level: 'normal', count: counts.normal, label: 'Normal' },
    ]
  }

  const allStats = calculateStats(allAssets)
  const geschaeftsprozesseStats = calculateStats(geschaeftsprozesse)
  const anwendungenStats = calculateStats(anwendungen)
  const itSystemeStats = calculateStats(itSysteme)

  const SummaryCards = ({ stats }: { stats: SummaryStat[] }) => (
    <div className="grid gap-4 md:grid-cols-3">
      {stats.map(({ level, count, label }) => (
        <Card key={level} className="p-4">
          <div className="space-y-1">
            <p className="text-sm text-gray-600">Assets mit Schutzbedarf</p>
            <div className="flex items-center gap-2">
              <Badge className={cn('text-base font-bold', getProtectionLevelColor(level))}>
                {label}
              </Badge>
              <span className="text-2xl font-bold">{count}</span>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Schutzbedarfsfeststellung</h1>
        <p className="text-gray-600">
          Bestimmung des Schutzbedarfs nach BSI 200-2 Maximumprinzip. Jedes Asset erhält eine Bewertung für
          Vertraulichkeit, Integrität und Verfügbarkeit.
        </p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="all" className="space-y-6">
        <TabsList>
          <TabsTrigger value="all">Alle Assets</TabsTrigger>
          <TabsTrigger value="prozesse">Geschäftsprozesse</TabsTrigger>
          <TabsTrigger value="anwendungen">Anwendungen</TabsTrigger>
          <TabsTrigger value="systeme">IT-Systeme</TabsTrigger>
        </TabsList>

        {/* All Assets Tab */}
        <TabsContent value="all" className="space-y-6">
          <SummaryCards stats={allStats} />
          <ProtectionTable assets={allAssets} isLoading={isLoading} error={error} />
        </TabsContent>

        {/* Geschäftsprozesse Tab */}
        <TabsContent value="prozesse" className="space-y-6">
          <SummaryCards stats={geschaeftsprozesseStats} />
          <ProtectionTable assets={geschaeftsprozesse} isLoading={isLoading} error={error} />
        </TabsContent>

        {/* Anwendungen Tab */}
        <TabsContent value="anwendungen" className="space-y-6">
          <SummaryCards stats={anwendungenStats} />
          <ProtectionTable assets={anwendungen} isLoading={isLoading} error={error} />
        </TabsContent>

        {/* IT-Systeme Tab */}
        <TabsContent value="systeme" className="space-y-6">
          <SummaryCards stats={itSystemeStats} />
          <ProtectionTable assets={itSysteme} isLoading={isLoading} error={error} />
        </TabsContent>
      </Tabs>

      {/* Info Box */}
      <Card className="border-blue-200 bg-blue-50 p-4">
        <h3 className="mb-2 font-semibold text-blue-900">Hinweis zum Maximumprinzip</h3>
        <p className="text-sm text-blue-800">
          Der Schutzbedarf folgt dem BSI IT-Grundschutz Maximumprinzip: Der höchste Wert in einer Schutzzieldimension
          bestimmt den Gesamtschutzbedarf entlang der Abhängigkeitskette. Geerbt eingespeiste Werte werden mit einem
          Pfeilsymbol (→) angezeigt.
        </p>
      </Card>
    </div>
  )
}

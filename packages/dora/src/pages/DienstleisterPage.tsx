'use client'

import { useMemo } from 'react'
import { AlertCircle, Calendar, Loader2 } from 'lucide-react'
import { useIctProviders } from '../hooks/useIctProviders'
import { Badge } from '@grc/shared/ui'
import { Card } from '@grc/shared/ui'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@grc/shared/ui'
import { cn } from '@grc/shared/lib/utils'
import type { CriticalityRating } from '@grc/shared/types/enums'

function formatDate(dateString: string | null): string {
  if (!dateString) return '—'
  return new Date(dateString).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function truncate(text: string | null | undefined, maxLength: number = 60): string {
  if (!text) return '—'
  return text.length > maxLength ? text.substring(0, maxLength) + '…' : text
}

function daysUntilExpiry(dateString: string | null): number | null {
  if (!dateString) return null
  const contractEnd = new Date(dateString)
  const today = new Date()
  const diffMs = contractEnd.getTime() - today.getTime()
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

function isContractExpiringSoon(dateString: string | null, days: number = 90): boolean {
  const remaining = daysUntilExpiry(dateString)
  return remaining !== null && remaining <= days && remaining > 0
}

function CriticalityBadge({ rating }: { rating: CriticalityRating }) {
  const variants: Record<CriticalityRating, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; label: string }> = {
    niedrig: { variant: 'secondary', label: 'Niedrig' },
    mittel: { variant: 'outline', label: 'Mittel' },
    hoch: { variant: 'default', label: 'Hoch' },
    kritisch: { variant: 'destructive', label: 'Kritisch' },
  }

  const config = variants[rating]
  return <Badge variant={config.variant}>{config.label}</Badge>
}

export default function DienstleisterPage() {
  const { data: providers, isLoading, error } = useIctProviders()

  const stats = useMemo(() => {
    if (!providers) return { total: 0, critical: 0, expiringCount: 0 }

    return {
      total: providers.length,
      critical: providers.filter((p) => p.criticality_rating === 'kritisch').length,
      expiringCount: providers.filter((p) => isContractExpiringSoon(p.contract_end)).length,
    }
  }, [providers])

  if (error) {
    return (
      <div className="space-y-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">ICT-Dienstleister</h1>
          <p className="text-gray-600 mt-2">
            Verwaltung von ICT-Drittanbietern nach DORA Kapitel V mit Kritikalitätsbewerung und Vertragsmanagement
          </p>
        </div>

        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <div>
            <p className="font-medium text-red-900">Fehler beim Laden der Dienstleister</p>
            <p className="text-sm text-red-700">{(error as Error).message}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">ICT-Dienstleister</h1>
        <p className="text-gray-600 mt-2">
          Verwaltung von ICT-Drittanbietern nach DORA Kapitel V mit Kritikalitätsbewerung und Vertragsmanagement
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Insgesamt Dienstleister</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
            </div>
            <div className="text-3xl text-gray-200">📊</div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Kritische Anbieter</p>
              <p className={cn('text-2xl font-bold mt-1', stats.critical > 0 ? 'text-red-600' : 'text-green-600')}>
                {stats.critical}
              </p>
            </div>
            <div className="text-3xl text-red-200">⚠️</div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Verträge ablaufend (90 Tage)</p>
              <p className={cn('text-2xl font-bold mt-1', stats.expiringCount > 0 ? 'text-orange-600' : 'text-green-600')}>
                {stats.expiringCount}
              </p>
            </div>
            <div className="text-3xl text-orange-200">📅</div>
          </div>
        </Card>
      </div>

      {/* Providers Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : (providers?.length ?? 0) === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-gray-600">Keine ICT-Dienstleister erfasst.</p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="flex-1 min-w-[200px]">Name</TableHead>
                  <TableHead className="flex-1 min-w-[250px]">Beschreibung</TableHead>
                  <TableHead className="w-32">Kritikalität</TableHead>
                  <TableHead className="w-40">Vertragsende</TableHead>
                  <TableHead className="flex-1 min-w-[200px]">Exit-Strategie</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {providers?.map((provider) => {
                  const expiringInDays = daysUntilExpiry(provider.contract_end)
                  const isExpiringSoon = isContractExpiringSoon(provider.contract_end)

                  return (
                    <TableRow
                      key={provider.id}
                      className={cn('hover:bg-gray-50', isExpiringSoon && 'bg-yellow-50')}
                    >
                      <TableCell className="text-sm font-medium">{provider.name}</TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {truncate(provider.description, 60)}
                      </TableCell>
                      <TableCell>
                        <CriticalityBadge rating={provider.criticality_rating} />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {isExpiringSoon && (
                            <Calendar className="w-4 h-4 text-orange-500" />
                          )}
                          <div>
                            <p className="text-sm">{formatDate(provider.contract_end)}</p>
                            {expiringInDays !== null && (
                              <p className={cn('text-xs', expiringInDays <= 30 ? 'text-red-600' : 'text-gray-500')}>
                                {expiringInDays > 0 ? `in ${expiringInDays} Tagen` : 'abgelaufen'}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {provider.exit_strategy ? (
                          <div className="flex items-start gap-2">
                            <span className="text-green-600 mt-0.5">✓</span>
                            <span>{truncate(provider.exit_strategy, 50)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">Nicht definiert</span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  )
}

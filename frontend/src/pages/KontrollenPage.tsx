import { useState, useMemo } from 'react'
import {
  CheckCircle2,
  AlertCircle,
  Zap,
  Hand,
  Search,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useControls } from '@/hooks/useControls'
import { useMeasures } from '@/hooks/useMeasures'
import type { ControlType, ControlFrequency } from '@/types/enums'
import type { Database } from '@/types/database'

type Control = Database['public']['Tables']['controls']['Row']
type Measure = Database['public']['Tables']['measures']['Row']

// Helper functions for labels
const getControlTypeLabel = (type: ControlType): string => {
  const labels: Record<ControlType, string> = {
    manuell: 'Manuell',
    automatisiert: 'Automatisiert',
    semi_automatisiert: 'Semi-Automatisiert',
  }
  return labels[type] ?? type
}

const getControlTypeVariant = (type: ControlType): string => {
  const variants: Record<ControlType, string> = {
    manuell: 'default',
    automatisiert: 'secondary',
    semi_automatisiert: 'outline',
  }
  return variants[type]
}

const getFrequencyLabel = (frequency: ControlFrequency): string => {
  const labels: Record<ControlFrequency, string> = {
    taeglich: 'Täglich',
    monatlich: 'Monatlich',
    quartalsweise: 'Quartalsweise',
    jaehrlich: 'Jährlich',
  }
  return labels[frequency] ?? frequency
}

const formatDate = (date: string | null | undefined): string => {
  if (!date) return '—'
  return new Intl.DateTimeFormat('de-DE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(date))
}

const isOverdue = (nextDueAt: string | null | undefined): boolean => {
  if (!nextDueAt) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dueDate = new Date(nextDueAt)
  dueDate.setHours(0, 0, 0, 0)
  return dueDate < today
}

interface ControlWithMeasure extends Control {
  measure?: Measure | null
}

export function KontrollenPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<ControlType | 'all'>('all')
  const [filterFrequency, setFilterFrequency] = useState<ControlFrequency | 'all'>('all')

  const controls = useControls()
  const measures = useMeasures()

  // Create a map of measures for quick lookup
  const measureMap = useMemo(() => {
    const map = new Map<string, Measure>()
    if (measures.data) {
      measures.data.forEach((m) => map.set(m.id, m))
    }
    return map
  }, [measures.data])

  // Enrich controls with measure data
  const enrichedControls = useMemo(() => {
    if (!controls.data) return []
    return controls.data.map((control) => ({
      ...control,
      measure: measureMap.get(control.measure_id ?? '') ?? null,
    }))
  }, [controls.data, measureMap])

  // Filter and search
  const filteredControls = useMemo(() => {
    return enrichedControls.filter((control) => {
      // Search filter
      const searchLower = searchTerm.toLowerCase()
      const matchesSearch =
        control.title.toLowerCase().includes(searchLower) ||
        control.description?.toLowerCase().includes(searchLower) ||
        control.measure?.title.toLowerCase().includes(searchLower)

      // Type filter
      const matchesType = filterType === 'all' || control.control_type === filterType

      // Frequency filter
      const matchesFrequency =
        filterFrequency === 'all' || control.frequency === filterFrequency

      return matchesSearch && matchesType && matchesFrequency
    })
  }, [enrichedControls, searchTerm, filterType, filterFrequency])

  // Calculate summary stats
  const stats = useMemo(() => {
    if (!enrichedControls) return { total: 0, overdue: 0, automated: 0, manual: 0 }

    const total = enrichedControls.length
    const overdue = enrichedControls.filter((c) =>
      isOverdue(c.next_due_at)
    ).length
    const automated = enrichedControls.filter((c) => c.control_type === 'automatisiert')
      .length
    const manual = enrichedControls.filter((c) => c.control_type === 'manuell').length

    return { total, overdue, automated, manual }
  }, [enrichedControls])

  const isLoading = controls.isLoading || measures.isLoading
  const hasError = controls.error || measures.error

  if (hasError) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kontrollen</h1>
          <p className="text-sm text-muted-foreground">
            Verwaltung und Monitoring von Kontrollmaßnahmen
          </p>
        </div>
        <Card className="border-red-200 bg-red-50 p-6">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <p className="text-red-800">
              Fehler beim Laden der Daten. Bitte versuchen Sie es später erneut.
            </p>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Kontrollen</h1>
        <p className="text-sm text-muted-foreground">
          Verwaltung und Monitoring von Kontrollmaßnahmen
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Kontrollen gesamt</p>
              <p className="mt-2 text-3xl font-bold">{stats.total}</p>
            </div>
            <CheckCircle2 className="h-8 w-8 text-blue-500" />
          </div>
        </Card>
        <Card className={cn('p-6', stats.overdue > 0 && 'border-red-200 bg-red-50')}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Überfällig</p>
              <p
                className={cn(
                  'mt-2 text-3xl font-bold',
                  stats.overdue > 0 && 'text-red-600'
                )}
              >
                {stats.overdue}
              </p>
            </div>
            <AlertCircle className={cn('h-8 w-8', stats.overdue > 0 ? 'text-red-500' : 'text-gray-400')} />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Automatisiert</p>
              <p className="mt-2 text-3xl font-bold">{stats.automated}</p>
            </div>
            <Zap className="h-8 w-8 text-yellow-500" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Manuell</p>
              <p className="mt-2 text-3xl font-bold">{stats.manual}</p>
            </div>
            <Hand className="h-8 w-8 text-purple-500" />
          </div>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="block text-sm font-medium mb-2">Suche</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Nach Titel, Beschreibung oder Maßnahme suchen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="w-full sm:w-48">
          <label className="block text-sm font-medium mb-2">Kontrolltyp</label>
          <Select
            value={filterType}
            onChange={(e) =>
              setFilterType(e.target.value as ControlType | 'all')
            }
            options={[
              { value: 'all', label: 'Alle Typen' },
              { value: 'manuell', label: 'Manuell' },
              { value: 'automatisiert', label: 'Automatisiert' },
              { value: 'semi_automatisiert', label: 'Semi-Automatisiert' },
            ]}
          />
        </div>
        <div className="w-full sm:w-48">
          <label className="block text-sm font-medium mb-2">Frequenz</label>
          <Select
            value={filterFrequency}
            onChange={(e) =>
              setFilterFrequency(e.target.value as ControlFrequency | 'all')
            }
            options={[
              { value: 'all', label: 'Alle Frequenzen' },
              { value: 'taeglich', label: 'Täglich' },
              { value: 'monatlich', label: 'Monatlich' },
              { value: 'quartalsweise', label: 'Quartalsweise' },
              { value: 'jaehrlich', label: 'Jährlich' },
            ]}
          />
        </div>
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titel</TableHead>
                <TableHead>Typ</TableHead>
                <TableHead>Frequenz</TableHead>
                <TableHead>Letzte Ausführung</TableHead>
                <TableHead>Nächste Fälligkeit</TableHead>
                <TableHead>Maßnahme</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-muted-foreground">Laden...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredControls.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center">
                    <p className="text-muted-foreground">Keine Kontrollen gefunden</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredControls.map((control) => {
                  const overdue = isOverdue(control.next_due_at)
                  return (
                    <TableRow
                      key={control.id}
                      className={cn(overdue && 'bg-red-50')}
                    >
                      <TableCell className="font-medium">
                        {control.title}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            getControlTypeVariant(control.control_type) as
                              | 'default'
                              | 'secondary'
                              | 'outline'
                          }
                        >
                          {getControlTypeLabel(control.control_type)}
                        </Badge>
                      </TableCell>
                      <TableCell>{getFrequencyLabel(control.frequency)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(control.last_executed_at)}
                      </TableCell>
                      <TableCell className="text-sm">
                        <div
                          className={cn(
                            'font-medium',
                            overdue && 'text-red-600'
                          )}
                        >
                          {formatDate(control.next_due_at)}
                        </div>
                        {overdue && (
                          <p className="text-xs text-red-600">Überfällig</p>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {control.measure?.title ?? '—'}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Results summary */}
      {!isLoading && filteredControls.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {filteredControls.length} von {stats.total} Kontrollen angezeigt
        </p>
      )}
    </div>
  )
}

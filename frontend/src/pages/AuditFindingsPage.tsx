import { useMemo, useState } from 'react'
import { AlertTriangle, Loader2, Filter } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useAuditFindings } from '@/hooks/useAuditFindings'
import { useMeasures } from '@/hooks/useMeasures'
import type { Database } from '@/types/database'
import type { FindingStatus } from '@/types/enums'

type AuditFinding = Database['public']['Tables']['audit_findings']['Row']
type Measure = Database['public']['Tables']['measures']['Row']

interface AuditFindingWithMeasure extends AuditFinding {
  measureTitle: string | null
}

type StatusFilterValue = FindingStatus | 'alle'
type SourceFilterValue = string | 'alle'

const STATUS_LABELS: Record<FindingStatus, string> = {
  offen: 'Offen',
  in_bearbeitung: 'In Bearbeitung',
  geschlossen: 'Geschlossen',
}

const SOURCE_LABELS: Record<string, string> = {
  internal_audit: 'Interne Prüfung',
  external_audit: 'Externe Prüfung',
  control_execution: 'Kontrollausführung',
}

const STATUS_COLORS: Record<
  FindingStatus,
  'default' | 'destructive' | 'secondary' | 'outline'
> = {
  offen: 'destructive',
  in_bearbeitung: 'secondary',
  geschlossen: 'default',
}

/**
 * Format date to DD.MM.YYYY
 */
function formatDate(dateString: string | null): string {
  if (!dateString) return '—'
  const date = new Date(dateString)
  return date.toLocaleDateString('de-DE')
}

/**
 * Check if finding is overdue (due_date < today and status != geschlossen)
 */
function isOverdue(finding: AuditFinding): boolean {
  if (finding.status === 'geschlossen' || !finding.due_date) {
    return false
  }
  const dueDate = new Date(finding.due_date)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return dueDate < today
}

export default function AuditFindingsPage(): JSX.Element {
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('alle')
  const [sourceFilter, setSourceFilter] = useState<SourceFilterValue>('alle')

  // Fetch data based on filters
  const statusForQuery = statusFilter === 'alle' ? undefined : (statusFilter as FindingStatus)
  const sourceForQuery = sourceFilter === 'alle' ? undefined : sourceFilter

  const { data: findingsData, isLoading: isFindingsLoading, error: findingsError } = useAuditFindings(
    {
      status: statusForQuery,
      source: sourceForQuery,
    }
  )
  const { data: measuresData, isLoading: isMeasuresLoading } = useMeasures()

  // Merge findings with measure titles
  const enrichedFindings: AuditFindingWithMeasure[] = useMemo(() => {
    if (!findingsData || !measuresData) return []

    const measureMap = new Map(measuresData.map((m) => [m.id, m]))

    return findingsData.map((finding) => ({
      ...finding,
      measureTitle: finding.related_measure_id ? measureMap.get(finding.related_measure_id)?.title ?? null : null,
    }))
  }, [findingsData, measuresData])

  // Calculate summary stats - always based on all unfiltered data
  const { data: allFindingsData } = useAuditFindings()
  const summaryStats = useMemo(() => {
    if (!allFindingsData) {
      return {
        total: 0,
        offen: 0,
        in_bearbeitung: 0,
        geschlossen: 0,
      }
    }

    return {
      total: allFindingsData.length,
      offen: allFindingsData.filter((f) => f.status === 'offen').length,
      in_bearbeitung: allFindingsData.filter((f) => f.status === 'in_bearbeitung').length,
      geschlossen: allFindingsData.filter((f) => f.status === 'geschlossen').length,
    }
  }, [allFindingsData])

  const isLoading = isFindingsLoading || isMeasuresLoading

  if (findingsError) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Audit-Findings</h1>
            <p className="mt-2 text-sm text-gray-600">
              Verwaltung und Nachverfolgung von Audit-Befunden
            </p>
          </div>
        </div>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              <p>Fehler beim Laden der Daten: {findingsError.message}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Audit-Findings</h1>
          <p className="mt-2 text-sm text-gray-600">
            Verwaltung und Nachverfolgung von Audit-Befunden
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700">Gesamt</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summaryStats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700">Offen</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{summaryStats.offen}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700">In Bearbeitung</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{summaryStats.in_bearbeitung}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-700">Geschlossen</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{summaryStats.geschlossen}</div>
          </CardContent>
        </Card>
      </div>

      {/* Findings Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Findings-Übersicht</CardTitle>
          <CardDescription>Detaillierte Liste aller erfassten Audit-Befunde</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
            </div>
            <div className="flex gap-3">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilterValue)}
                className="w-48"
                options={[
                  { value: 'alle', label: 'Alle Status' },
                  { value: 'offen', label: 'Offen' },
                  { value: 'in_bearbeitung', label: 'In Bearbeitung' },
                  { value: 'geschlossen', label: 'Geschlossen' },
                ]}
                placeholder="Status filtern"
              />

              <Select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value as SourceFilterValue)}
                className="w-48"
                options={[
                  { value: 'alle', label: 'Alle Quellen' },
                  { value: 'internal_audit', label: 'Interne Prüfung' },
                  { value: 'external_audit', label: 'Externe Prüfung' },
                  { value: 'control_execution', label: 'Kontrollausführung' },
                ]}
                placeholder="Quelle filtern"
              />
            </div>
          </div>

          {/* Table */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          ) : enrichedFindings.length === 0 ? (
            <div className="py-12 text-center">
              <AlertTriangle className="mx-auto h-12 w-12 text-gray-300" />
              <p className="mt-4 text-gray-600">Keine Audit-Befunde gefunden</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-56">Titel</TableHead>
                    <TableHead className="w-32">Quelle</TableHead>
                    <TableHead className="w-28 text-center">Status</TableHead>
                    <TableHead className="w-32">Fällig am</TableHead>
                    <TableHead>Maßnahme</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enrichedFindings.map((finding) => {
                    const overdue = isOverdue(finding)
                    const sourceLabel = SOURCE_LABELS[finding.source] || finding.source

                    return (
                      <TableRow
                        key={finding.id}
                        className={cn('', overdue && 'bg-red-50')}
                      >
                        <TableCell className="font-medium">
                          <div className="flex items-start gap-2">
                            <span className="flex-1">{finding.title}</span>
                            {overdue && (
                              <AlertTriangle className="h-4 w-4 flex-shrink-0 text-red-600" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{sourceLabel}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant={STATUS_COLORS[finding.status]}>
                            {STATUS_LABELS[finding.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {formatDate(finding.due_date)}
                        </TableCell>
                        <TableCell className="text-sm">
                          {finding.measureTitle ? (
                            <Badge variant="outline">{finding.measureTitle}</Badge>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

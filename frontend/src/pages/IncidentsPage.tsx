'use client'

import { useState, useMemo } from 'react'
import { AlertCircle, Clock, CheckCircle2, Loader2, Filter } from 'lucide-react'
import { useDoraIncidents } from '@/hooks/useDoraData'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

const DORA_REPORT_DEADLINES = {
  initial: 4 * 60 * 60 * 1000, // 4 hours in ms
  interim: 72 * 60 * 60 * 1000, // 72 hours in ms
  final: 30 * 24 * 60 * 60 * 1000, // 30 days in ms
}

function formatDate(dateString: string | null): string {
  if (!dateString) return '—'
  return new Date(dateString).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function truncate(text: string | null | undefined, maxLength: number = 80): string {
  if (!text) return '—'
  return text.length > maxLength ? text.substring(0, maxLength) + '…' : text
}

function calculateDeadline(
  detectedAt: string,
  offsetMs: number
): { deadline: Date; isOverdue: boolean; isMet: boolean } {
  const detected = new Date(detectedAt)
  const deadline = new Date(detected.getTime() + offsetMs)
  const now = new Date()
  return {
    deadline,
    isOverdue: now > deadline,
    isMet: false,
  }
}

function DeadlineIndicator({
  deadline,
  reportedAt,
}: {
  deadline: Date
  reportedAt: string | null
}) {
  const now = new Date()
  let status: 'met' | 'overdue' | 'pending' = 'pending'

  if (reportedAt) {
    const reported = new Date(reportedAt)
    status = reported <= deadline ? 'met' : 'overdue'
  } else if (now > deadline) {
    status = 'overdue'
  }

  const statusConfig = {
    met: { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50', label: 'Eingehalten' },
    overdue: { icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50', label: 'Überschritten' },
    pending: { icon: Clock, color: 'text-gray-400', bg: 'bg-gray-50', label: 'Ausstehend' },
  }

  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <div className={cn('flex items-center gap-2 p-2 rounded', config.bg)}>
      <Icon className={cn('w-4 h-4', config.color)} />
      <div className="text-sm">
        <p className="font-medium">{formatDate(deadline.toISOString())}</p>
        <p className={cn('text-xs', config.color)}>{config.label}</p>
      </div>
    </div>
  )
}

export default function IncidentsPage() {
  const { data: incidents, isLoading, error } = useDoraIncidents()
  const [filterReportable, setFilterReportable] = useState(false)

  const stats = useMemo(() => {
    if (!incidents) return { total: 0, reportable: 0, pending: 0 }

    const reportable = incidents.filter((i) => i.dora_reportable)
    const pending = reportable.filter((i) => !i.initial_report_at)

    return {
      total: incidents.length,
      reportable: reportable.length,
      pending: pending.length,
    }
  }, [incidents])

  const filteredIncidents = useMemo(() => {
    if (!incidents) return []
    return filterReportable ? incidents.filter((i) => i.dora_reportable) : incidents
  }, [incidents, filterReportable])

  if (error) {
    return (
      <div className="space-y-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">DORA Incidents</h1>
          <p className="text-gray-600 mt-2">
            Verwaltung und Tracking von Incidents nach Digital Operational Resilience Act
          </p>
        </div>

        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <div>
            <p className="font-medium text-red-900">Fehler beim Laden der Incidents</p>
            <p className="text-sm text-red-700">{(error as Error).message}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">DORA Incidents</h1>
        <p className="text-gray-600 mt-2">
          Verwaltung und Tracking von Incidents nach Digital Operational Resilience Act
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Gesamt Incidents</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
            </div>
            <div className="text-3xl text-gray-200">🔴</div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Meldepflichtig</p>
              <p className={cn('text-2xl font-bold mt-1', stats.reportable > 0 ? 'text-orange-600' : 'text-green-600')}>
                {stats.reportable}
              </p>
            </div>
            <div className="text-3xl text-orange-200">⚠️</div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Ausstehende Meldungen</p>
              <p className={cn('text-2xl font-bold mt-1', stats.pending > 0 ? 'text-red-600' : 'text-green-600')}>
                {stats.pending}
              </p>
            </div>
            <div className="text-3xl text-red-200">📋</div>
          </div>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        <Button
          variant={filterReportable ? 'default' : 'outline'}
          onClick={() => setFilterReportable(!filterReportable)}
          className="gap-2"
        >
          <Filter className="w-4 h-4" />
          Nur meldepflichtige Incidents
        </Button>
        {filterReportable && (
          <span className="text-sm text-gray-600">Filter aktiv</span>
        )}
      </div>

      {/* Incidents Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : filteredIncidents.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-gray-600">
            {filterReportable ? 'Keine meldepflichtigen Incidents gefunden.' : 'Keine Incidents erfasst.'}
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="flex-1 min-w-[200px]">Titel</TableHead>
                  <TableHead className="flex-1 min-w-[200px]">Beschreibung</TableHead>
                  <TableHead className="w-40">Erkannt am</TableHead>
                  <TableHead className="w-32">Meldepflichtig</TableHead>
                  <TableHead className="flex-1 min-w-[300px]">Erstmeldung fällig</TableHead>
                  <TableHead className="flex-1 min-w-[300px]">Zwischenbericht fällig</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredIncidents.map((incident) => {
                  const initialDeadline = calculateDeadline(
                    incident.detected_at,
                    DORA_REPORT_DEADLINES.initial
                  )
                  const interimDeadline = calculateDeadline(
                    incident.detected_at,
                    DORA_REPORT_DEADLINES.interim
                  )

                  return (
                    <TableRow key={incident.id} className="hover:bg-gray-50">
                      <TableCell className="text-sm font-medium max-w-xs truncate">
                        {incident.title}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {truncate(incident.description, 50)}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {formatDate(incident.detected_at)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={incident.dora_reportable ? 'destructive' : 'secondary'}
                          className="whitespace-nowrap"
                        >
                          {incident.dora_reportable ? 'Ja' : 'Nein'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DeadlineIndicator
                          deadline={initialDeadline.deadline}
                          reportedAt={incident.initial_report_at}
                        />
                      </TableCell>
                      <TableCell>
                        <DeadlineIndicator
                          deadline={interimDeadline.deadline}
                          reportedAt={incident.interim_report_at}
                        />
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

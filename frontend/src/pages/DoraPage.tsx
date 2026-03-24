'use client'

import { useState, useMemo } from 'react'
import { AlertCircle, Search, Loader2 } from 'lucide-react'
import { useDoraArticles, useDoraIncidents } from '@/hooks/useDoraData'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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

function calculateDeadline(detectedAt: string, offsetMs: number): {
  deadline: Date
  isOverdue: boolean
  isPending: boolean
} {
  const detected = new Date(detectedAt)
  const deadline = new Date(detected.getTime() + offsetMs)
  const now = new Date()
  return {
    deadline,
    isOverdue: now > deadline,
    isPending: false,
  }
}

function DeadlineCell({ detectedAt, deadline }: { detectedAt: string; deadline: { deadline: Date; isOverdue: boolean } }) {
  return (
    <div className="flex items-center gap-2">
      <div className={cn('w-2 h-2 rounded-full', deadline.isOverdue ? 'bg-red-500' : 'bg-green-500')} />
      <span className="text-sm">{formatDate(deadline.deadline.toISOString())}</span>
    </div>
  )
}

function ArticlesTab() {
  const { data: articles, isLoading, error } = useDoraArticles()
  const [searchTerm, setSearchTerm] = useState('')

  const filteredArticles = useMemo(() => {
    if (!articles) return []
    return articles.filter(
      (article) =>
        article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        article.article_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (article.description?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false)
    )
  }, [articles, searchTerm])

  if (error) {
    return (
      <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
        <AlertCircle className="w-5 h-5 text-red-600" />
        <div>
          <p className="font-medium text-red-900">Fehler beim Laden der DORA-Artikel</p>
          <p className="text-sm text-red-700">{(error as Error).message}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Nach Artikel, Kapitel oder Beschreibung suchen…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : filteredArticles.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-gray-600">Keine DORA-Artikel gefunden.</p>
        </Card>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="w-20">Kapitel</TableHead>
                <TableHead className="w-24">Artikel-Nr.</TableHead>
                <TableHead className="flex-1 min-w-[200px]">Titel</TableHead>
                <TableHead className="flex-1 min-w-[250px]">Beschreibung</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredArticles.map((article) => (
                <TableRow key={article.id} className="hover:bg-gray-50">
                  <TableCell className="text-sm font-medium">{article.chapter}</TableCell>
                  <TableCell className="text-sm text-gray-600">{article.article_number}</TableCell>
                  <TableCell className="text-sm font-medium max-w-xs truncate">{article.title}</TableCell>
                  <TableCell className="text-sm text-gray-600">{truncate(article.description, 80)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

function IncidentsTab() {
  const { data: incidents, isLoading, error } = useDoraIncidents()

  const reportStatusLabels: Record<string, string> = {
    initial: 'Erstmeldung',
    zwischenbericht: 'Zwischenbericht',
    abschluss: 'Abschlussbericht',
  }

  if (error) {
    return (
      <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
        <AlertCircle className="w-5 h-5 text-red-600" />
        <div>
          <p className="font-medium text-red-900">Fehler beim Laden der Incidents</p>
          <p className="text-sm text-red-700">{(error as Error).message}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : (incidents?.length ?? 0) === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-gray-600">Keine DORA-Incidents erfasst.</p>
        </Card>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="flex-1 min-w-[200px]">Titel</TableHead>
                <TableHead className="w-40">Erkannt am</TableHead>
                <TableHead className="w-32">Meldepflichtig</TableHead>
                <TableHead className="w-32">Meldestatus</TableHead>
                <TableHead className="w-40">Erstmeldung fällig</TableHead>
                <TableHead className="w-40">Zwischenbericht fällig</TableHead>
                <TableHead className="w-40">Abschlussbericht fällig</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incidents?.map((incident) => {
                const initialDeadline = calculateDeadline(
                  incident.detected_at,
                  DORA_REPORT_DEADLINES.initial
                )
                const interimDeadline = calculateDeadline(
                  incident.detected_at,
                  DORA_REPORT_DEADLINES.interim
                )
                const finalDeadline = calculateDeadline(
                  incident.detected_at,
                  DORA_REPORT_DEADLINES.final
                )

                return (
                  <TableRow key={incident.id} className="hover:bg-gray-50">
                    <TableCell className="text-sm font-medium max-w-xs truncate">
                      {incident.title}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {formatDate(incident.detected_at)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={incident.dora_reportable ? 'destructive' : 'secondary'}
                        className="whitespace-nowrap"
                      >
                        {incident.dora_reportable ? 'Meldepflichtig' : 'Nicht meldepflichtig'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {incident.report_status ? (
                        <Badge variant="outline">{reportStatusLabels[incident.report_status]}</Badge>
                      ) : (
                        <span className="text-sm text-gray-500">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <DeadlineCell
                        detectedAt={incident.detected_at}
                        deadline={initialDeadline}
                      />
                    </TableCell>
                    <TableCell>
                      <DeadlineCell
                        detectedAt={incident.detected_at}
                        deadline={interimDeadline}
                      />
                    </TableCell>
                    <TableCell>
                      <DeadlineCell
                        detectedAt={incident.detected_at}
                        deadline={finalDeadline}
                      />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

export default function DoraPage() {
  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">DORA — Digital Operational Resilience Act</h1>
        <p className="text-gray-600 mt-2">
          EU-Verordnung 2022/2554 – Artikel-Katalog und Incident-Tracking mit Meldefristen
        </p>
      </div>

      <Tabs defaultValue="artikel" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="artikel">Artikel-Katalog</TabsTrigger>
          <TabsTrigger value="incidents">Incidents</TabsTrigger>
        </TabsList>

        <TabsContent value="artikel" className="space-y-4 mt-6">
          <ArticlesTab />
        </TabsContent>

        <TabsContent value="incidents" className="space-y-4 mt-6">
          <IncidentsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}

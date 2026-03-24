'use client'

import { useState, useMemo } from 'react'
import { Search, Plus, AlertCircle, Loader2, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useMeasures, useMutateMeasure } from '@/hooks/useMeasures'
import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'
import type { MeasureStatus } from '@/types/enums'

type Measure = Database['public']['Tables']['measures']['Row']
type MeasureInsert = Database['public']['Tables']['measures']['Insert']

const StatusBadgeMap: Record<MeasureStatus, { color: string; label: string }> = {
  geplant: { color: 'bg-gray-100 text-gray-800', label: 'Geplant' },
  in_umsetzung: { color: 'bg-blue-100 text-blue-800', label: 'In Umsetzung' },
  umgesetzt: { color: 'bg-green-100 text-green-800', label: 'Umgesetzt' },
  entbehrlich: { color: 'bg-slate-100 text-slate-800', label: 'Entbehrlich' },
}

const StatusOptions: { value: MeasureStatus; label: string }[] = [
  { value: 'geplant', label: 'Geplant' },
  { value: 'in_umsetzung', label: 'In Umsetzung' },
  { value: 'umgesetzt', label: 'Umgesetzt' },
  { value: 'entbehrlich', label: 'Entbehrlich' },
]

interface CreateMeasureForm {
  title: string
  description: string
  status: MeasureStatus
  due_date: string
}

export function MassnahmenPage() {
  const { data: measures, isLoading, error } = useMeasures()
  const { createMeasure } = useMutateMeasure()
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<MeasureStatus | 'alle'>('alle')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [formData, setFormData] = useState<CreateMeasureForm>({
    title: '',
    description: '',
    status: 'geplant',
    due_date: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const filteredMeasures = useMemo(() => {
    if (!measures) return []
    const lowerSearch = searchTerm.toLowerCase()
    return measures.filter((m) => {
      const matchesSearch = m.title.toLowerCase().includes(lowerSearch)
      const matchesStatus = statusFilter === 'alle' || m.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [measures, searchTerm, statusFilter])

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Calculate stats
  const totalMeasures = measures?.length ?? 0
  const geplantCount = measures?.filter((m) => m.status === 'geplant').length ?? 0
  const inUmsetzungCount = measures?.filter((m) => m.status === 'in_umsetzung').length ?? 0
  const umgesetztCount = measures?.filter((m) => m.status === 'umgesetzt').length ?? 0
  const overdueCount = measures?.filter(
    (m) =>
      m.due_date &&
      new Date(m.due_date) < today &&
      m.status !== 'umgesetzt' &&
      m.status !== 'entbehrlich'
  ).length ?? 0

  const handleCreateMeasure = async () => {
    if (!formData.title.trim()) {
      return
    }

    setIsSubmitting(true)
    try {
      const newMeasure: MeasureInsert = {
        title: formData.title,
        description: formData.description || null,
        status: formData.status,
        due_date: formData.due_date || null,
        asset_id: null,
        responsible_user_id: null,
        bsi_requirement_id: null,
        dora_article_id: null,
        completed_at: null,
        created_by: '00000000-0000-0000-0000-000000000001',
      }

      await createMeasure.mutateAsync(newMeasure)

      // Reset form and close dialog
      setFormData({
        title: '',
        description: '',
        status: 'geplant',
        due_date: '',
      })
      setIsDialogOpen(false)
    } catch (err) {
      console.error('Failed to create measure:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Maßnahmen</h1>
        <p className="text-sm text-muted-foreground">
          Verwaltung und Nachverfolgung von Sicherheitsmaßnahmen
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="border-l-4 border-l-gray-500 p-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Gesamt</p>
            <p className="mt-1 text-2xl font-bold">{totalMeasures}</p>
          </div>
        </Card>
        <Card className="border-l-4 border-l-gray-500 p-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Geplant</p>
            <p className="mt-1 text-2xl font-bold">{geplantCount}</p>
          </div>
        </Card>
        <Card className="border-l-4 border-l-blue-500 p-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">In Umsetzung</p>
            <p className="mt-1 text-2xl font-bold">{inUmsetzungCount}</p>
          </div>
        </Card>
        <Card className="border-l-4 border-l-green-500 p-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Umgesetzt</p>
            <p className="mt-1 text-2xl font-bold">{umgesetzCount}</p>
          </div>
        </Card>
        <Card className="border-l-4 border-l-red-500 p-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Überfällig</p>
            <p className="mt-1 text-2xl font-bold">{overdueCount}</p>
          </div>
        </Card>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Nach Titel filtern..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1"
          />
        </div>

        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as MeasureStatus | 'alle')}
          className="w-full sm:w-48"
          options={[
            { value: 'alle', label: 'Alle Status' },
            ...StatusOptions,
          ]}
          placeholder="Status filtern"
        />

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Neue Maßnahme
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Neue Maßnahme erstellen</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Titel</Label>
                <Input
                  id="title"
                  placeholder="Maßnahmen-Titel"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="description">Beschreibung</Label>
                <Textarea
                  id="description"
                  placeholder="Optionale Beschreibung"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  id="status"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as MeasureStatus })}
                  options={StatusOptions}
                />
              </div>

              <div>
                <Label htmlFor="due_date">Fällig am</Label>
                <Input
                  id="due_date"
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                />
              </div>

              <Button
                onClick={handleCreateMeasure}
                disabled={!formData.title.trim() || isSubmitting}
                className="w-full"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Wird erstellt...
                  </>
                ) : (
                  'Erstellen'
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>Fehler beim Laden der Maßnahmen. Bitte versuchen Sie es später erneut.</span>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredMeasures.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
          <AlertCircle className="h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">
            {searchTerm || statusFilter !== 'alle'
              ? 'Keine Maßnahmen mit den aktuellen Filtern gefunden.'
              : 'Keine Maßnahmen verfügbar.'}
          </p>
        </div>
      )}

      {/* Measures Table */}
      {!isLoading && !error && filteredMeasures.length > 0 && (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Asset</TableHead>
                <TableHead>BSI-Anforderung</TableHead>
                <TableHead>DORA-Artikel</TableHead>
                <TableHead>Fällig am</TableHead>
                <TableHead>Abgeschlossen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMeasures.map((measure) => (
                <MeasureRow key={measure.id} measure={measure} today={today} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

interface MeasureRowProps {
  measure: Measure
  today: Date
}

function MeasureRow({ measure, today }: MeasureRowProps) {
  const statusConfig = StatusBadgeMap[measure.status]
  const isOverdue =
    measure.due_date &&
    new Date(measure.due_date) < today &&
    measure.status !== 'umgesetzt' &&
    measure.status !== 'entbehrlich'

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return '—'
    try {
      return new Date(dateString).toLocaleDateString('de-DE', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
    } catch {
      return '—'
    }
  }

  return (
    <TableRow className={cn('relative', isOverdue && 'bg-red-50')}>
      {isOverdue && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-red-500" />
      )}
      <TableCell className={cn('font-medium', isOverdue && 'pl-3')}>
        <div className="flex items-center gap-2">
          {isOverdue && <AlertTriangle className="h-4 w-4 flex-shrink-0 text-red-600" />}
          <span>{measure.title}</span>
        </div>
      </TableCell>
      <TableCell>
        <Badge className={cn('font-normal', statusConfig.color)}>
          {statusConfig.label}
        </Badge>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {measure.asset_id ? '—' : '—'}
      </TableCell>
      <TableCell className="font-mono text-xs">
        {measure.bsi_requirement_id ? '—' : '—'}
      </TableCell>
      <TableCell className="font-mono text-xs">
        {measure.dora_article_id ? '—' : '—'}
      </TableCell>
      <TableCell className="text-sm">{formatDate(measure.due_date)}</TableCell>
      <TableCell className="text-sm">{formatDate(measure.completed_at)}</TableCell>
    </TableRow>
  )
}

'use client'

import { useState, useMemo } from 'react'
import { ChevronDown, ChevronUp, Search, AlertCircle, Loader2 } from 'lucide-react'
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
import { useBausteine, useRequirements } from '@/hooks/useBsiData'
import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'
import type { RequirementLevel } from '@/types/enums'

type Baustein = Database['public']['Tables']['bsi_bausteine']['Row']
type Requirement = Database['public']['Tables']['bsi_requirements']['Row']

const RequirementLevelBadgeMap: Record<RequirementLevel, { color: string; label: string }> = {
  basis: { color: 'bg-blue-100 text-blue-800', label: 'Basis' },
  standard: { color: 'bg-green-100 text-green-800', label: 'Standard' },
  erhoeht: { color: 'bg-amber-100 text-amber-800', label: 'Erhöht' },
}

interface ExpandedRow {
  bausteinId: string
}

export function BsiBausteinePage() {
  const { data: bausteine, isLoading, error } = useBausteine()
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedRows, setExpandedRows] = useState<ExpandedRow[]>([])

  const filteredBausteine = useMemo(() => {
    if (!bausteine) return []
    const lowerSearch = searchTerm.toLowerCase()
    return bausteine.filter(
      (b) =>
        b.identifier.toLowerCase().includes(lowerSearch) ||
        b.title.toLowerCase().includes(lowerSearch)
    )
  }, [bausteine, searchTerm])

  const toggleExpanded = (bausteinId: string) => {
    setExpandedRows((prev) =>
      prev.some((r) => r.bausteinId === bausteinId)
        ? prev.filter((r) => r.bausteinId !== bausteinId)
        : [...prev, { bausteinId }]
    )
  }

  const isRowExpanded = (bausteinId: string) => {
    return expandedRows.some((r) => r.bausteinId === bausteinId)
  }

  // Calculate stats
  const totalBausteine = bausteine?.length ?? 0
  const totalRequirements = bausteine?.reduce((sum, b) => sum + (b.requirement_count ?? 0), 0) ?? 0

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">BSI IT-Grundschutz — Bausteine</h1>
        <p className="text-sm text-muted-foreground">
          Verwaltung und Übersicht aller BSI-Bausteine nach IT-Grundschutz
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="border-l-4 border-l-blue-500 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Bausteine gesamt</p>
              <p className="mt-1 text-2xl font-bold">{totalBausteine}</p>
            </div>
          </div>
        </Card>
        <Card className="border-l-4 border-l-purple-500 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Anforderungen gesamt</p>
              <p className="mt-1 text-2xl font-bold">{totalRequirements}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Nach Kennung oder Titel filtern..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1"
        />
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>Fehler beim Laden der Bausteine. Bitte versuchen Sie es später erneut.</span>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredBausteine.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
          <AlertCircle className="h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">
            {searchTerm ? 'Keine Bausteine gefunden.' : 'Keine Bausteine verfügbar.'}
          </p>
        </div>
      )}

      {/* Bausteine Table */}
      {!isLoading && !error && filteredBausteine.length > 0 && (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12"></TableHead>
                <TableHead>Kennung</TableHead>
                <TableHead>Titel</TableHead>
                <TableHead>Schicht</TableHead>
                <TableHead className="text-right">Anforderungen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBausteine.map((baustein) => (
                <BausteinRow
                  key={baustein.id}
                  baustein={baustein}
                  isExpanded={isRowExpanded(baustein.id)}
                  onToggleExpanded={() => toggleExpanded(baustein.id)}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

interface BausteinRowProps {
  baustein: Baustein
  isExpanded: boolean
  onToggleExpanded: () => void
}

function BausteinRow({ baustein, isExpanded, onToggleExpanded }: BausteinRowProps) {
  const { data: requirements, isLoading: isLoadingReqs } = useRequirements(baustein.id)
  const requirementCount = requirements?.length ?? 0

  return (
    <>
      <TableRow className="cursor-pointer hover:bg-muted/50" onClick={onToggleExpanded}>
        <TableCell className="w-12">
          <button className="inline-flex items-center justify-center">
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </TableCell>
        <TableCell className="font-mono font-semibold">{baustein.identifier}</TableCell>
        <TableCell className="max-w-xs">{baustein.title}</TableCell>
        <TableCell>
          <Badge variant="outline">{baustein.layer}</Badge>
        </TableCell>
        <TableCell className="text-right">
          <span className="inline-block rounded bg-muted px-2 py-1 text-sm font-medium">
            {requirementCount}
          </span>
        </TableCell>
      </TableRow>

      {/* Expanded Requirements Table */}
      {isExpanded && (
        <TableRow className="bg-muted/30">
          <TableCell colSpan={5} className="p-0">
            <div className="p-4">
              {isLoadingReqs && (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              )}

              {!isLoadingReqs && requirements && requirements.length === 0 && (
                <p className="text-sm text-muted-foreground">Keine Anforderungen verfügbar.</p>
              )}

              {!isLoadingReqs && requirements && requirements.length > 0 && (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-muted">
                        <TableHead>Kennung</TableHead>
                        <TableHead>Titel</TableHead>
                        <TableHead>Stufe</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {requirements.map((req) => (
                        <RequirementRow key={req.id} requirement={req} />
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  )
}

interface RequirementRowProps {
  requirement: Requirement
}

function RequirementRow({ requirement }: RequirementRowProps) {
  const level = (requirement.level ?? 'basis') as RequirementLevel
  const levelConfig = RequirementLevelBadgeMap[level]

  return (
    <TableRow className="text-sm">
      <TableCell className="font-mono">{requirement.identifier}</TableCell>
      <TableCell className="max-w-sm">{requirement.title}</TableCell>
      <TableCell>
        <Badge className={cn('font-normal', levelConfig.color)}>
          {levelConfig.label}
        </Badge>
      </TableCell>
    </TableRow>
  )
}

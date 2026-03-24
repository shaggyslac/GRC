'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Search } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type { ProcessCategory, AnforderungsStufe, CifStatus, ProtectionLevel } from '@/types'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProcessCifEntry {
  id: string
  name: string
  category: ProcessCategory
  anforderungsStufe: AnforderungsStufe
  cifStatus: CifStatus
  spofDetected: boolean
  schutzbedarf: {
    vertraulichkeit: ProtectionLevel | null
    integritaet: ProtectionLevel | null
    verfuegbarkeit: ProtectionLevel | null
    authentizitaet: ProtectionLevel | null
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<ProcessCategory, string> = {
  kernprozess: 'Kernprozess',
  kritischer_unterstuetzungsprozess: 'Krit. Unterstützung',
  unterstuetzungsprozess: 'Unterstützung',
  managementprozess: 'Management',
}

const STUFE_COLORS: Record<AnforderungsStufe, string> = {
  kern: 'bg-red-500/15 text-red-400 border-red-500/30',
  standard: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  basis: 'bg-green-500/15 text-green-400 border-green-500/30',
}

const LEVEL_COLORS: Record<ProtectionLevel, string> = {
  sehr_hoch: 'bg-red-500/15 text-red-400',
  hoch: 'bg-yellow-500/15 text-yellow-400',
  normal: 'bg-zinc-500/15 text-zinc-400',
}

const LEVEL_SHORT: Record<ProtectionLevel, string> = {
  sehr_hoch: 'SH',
  hoch: 'H',
  normal: 'N',
}

/** Derive Anforderungsstufe from process category + SPOF status */
export function deriveStufe(category: ProcessCategory, spof: boolean): AnforderungsStufe {
  if (category === 'kernprozess') return 'kern'
  if (category === 'kritischer_unterstuetzungsprozess' && spof) return 'kern'
  if (category === 'kritischer_unterstuetzungsprozess') return 'standard'
  return 'basis'
}

/** Derive CIF status from process category + SPOF status */
export function deriveCif(category: ProcessCategory, spof: boolean): CifStatus {
  if (category === 'kernprozess') return 'cif'
  if (category === 'kritischer_unterstuetzungsprozess' && spof) return 'cif'
  return 'kein_cif'
}

// ─── Demo Data ────────────────────────────────────────────────────────────────

const DEMO_PROCESSES: ProcessCifEntry[] = [
  {
    id: '1',
    name: 'Kryptoverwahrung',
    category: 'kernprozess',
    anforderungsStufe: 'kern',
    cifStatus: 'cif',
    spofDetected: false,
    schutzbedarf: { vertraulichkeit: 'sehr_hoch', integritaet: 'sehr_hoch', verfuegbarkeit: 'sehr_hoch', authentizitaet: 'sehr_hoch' },
  },
  {
    id: '2',
    name: 'Transaktionsverarbeitung',
    category: 'kernprozess',
    anforderungsStufe: 'kern',
    cifStatus: 'cif',
    spofDetected: false,
    schutzbedarf: { vertraulichkeit: 'sehr_hoch', integritaet: 'sehr_hoch', verfuegbarkeit: 'hoch', authentizitaet: 'sehr_hoch' },
  },
  {
    id: '3',
    name: 'Schlüsselverwaltung',
    category: 'kritischer_unterstuetzungsprozess',
    anforderungsStufe: 'kern',
    cifStatus: 'cif',
    spofDetected: true,
    schutzbedarf: { vertraulichkeit: 'sehr_hoch', integritaet: 'sehr_hoch', verfuegbarkeit: 'hoch', authentizitaet: 'sehr_hoch' },
  },
  {
    id: '4',
    name: 'Monitoring & Alerting',
    category: 'kritischer_unterstuetzungsprozess',
    anforderungsStufe: 'standard',
    cifStatus: 'kein_cif',
    spofDetected: false,
    schutzbedarf: { vertraulichkeit: 'normal', integritaet: 'hoch', verfuegbarkeit: 'hoch', authentizitaet: 'normal' },
  },
  {
    id: '5',
    name: 'Backup & Recovery',
    category: 'kritischer_unterstuetzungsprozess',
    anforderungsStufe: 'standard',
    cifStatus: 'kein_cif',
    spofDetected: false,
    schutzbedarf: { vertraulichkeit: 'hoch', integritaet: 'hoch', verfuegbarkeit: 'hoch', authentizitaet: 'normal' },
  },
  {
    id: '6',
    name: 'HR Onboarding',
    category: 'unterstuetzungsprozess',
    anforderungsStufe: 'basis',
    cifStatus: 'kein_cif',
    spofDetected: false,
    schutzbedarf: { vertraulichkeit: 'hoch', integritaet: 'normal', verfuegbarkeit: 'normal', authentizitaet: 'normal' },
  },
  {
    id: '7',
    name: 'Strategieplanung',
    category: 'managementprozess',
    anforderungsStufe: 'basis',
    cifStatus: 'kein_cif',
    spofDetected: false,
    schutzbedarf: { vertraulichkeit: 'normal', integritaet: 'normal', verfuegbarkeit: 'normal', authentizitaet: 'normal' },
  },
]

// ─── Component ────────────────────────────────────────────────────────────────

export function HeatmapCifPage() {
  const [search, setSearch] = useState('')
  const [filterStufe, setFilterStufe] = useState<AnforderungsStufe | 'all'>('all')

  const filtered = useMemo(() => {
    let result = DEMO_PROCESSES
    if (search) {
      const q = search.toLowerCase()
      result = result.filter((p) => p.name.toLowerCase().includes(q))
    }
    if (filterStufe !== 'all') {
      result = result.filter((p) => p.anforderungsStufe === filterStufe)
    }
    return result
  }, [search, filterStufe])

  const cifCount = DEMO_PROCESSES.filter((p) => p.cifStatus === 'cif').length
  const spofCount = DEMO_PROCESSES.filter((p) => p.spofDetected).length
  const kernCount = DEMO_PROCESSES.filter((p) => p.anforderungsStufe === 'kern').length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Heatmap & CIF-Übersicht</h1>
        <p className="text-sm text-muted-foreground">
          Phase 2 — Schutzbedarfs-Heatmap mit CIF-Einstufung und SPOF-Erkennung
        </p>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">CIF-Prozesse</p>
            <p className="mt-1 text-3xl font-bold text-red-400">{cifCount}</p>
            <p className="text-xs text-muted-foreground">Critical and Important Functions</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">SPOF erkannt</p>
            <p className="mt-1 text-3xl font-bold text-orange-400">{spofCount}</p>
            <p className="text-xs text-muted-foreground">Single Points of Failure</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Kern-Stufe</p>
            <p className="mt-1 text-3xl font-bold text-red-400">{kernCount}</p>
            <p className="text-xs text-muted-foreground">Volle DORA-Anforderungen</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Prozesse gesamt</p>
            <p className="mt-1 text-3xl font-bold">{DEMO_PROCESSES.length}</p>
            <p className="text-xs text-muted-foreground">Kategorisiert und bewertet</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Prozess suchen..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'kern', 'standard', 'basis'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStufe(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                filterStufe === s
                  ? 'bg-primary/15 text-primary'
                  : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {s === 'all' ? 'Alle' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Heatmap Table */}
      <Card>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 text-left">Prozess</th>
                <th className="px-4 py-3 text-left">Kategorie</th>
                <th className="px-4 py-3 text-center">Stufe</th>
                <th className="px-4 py-3 text-center">CIF</th>
                <th className="px-4 py-3 text-center">C</th>
                <th className="px-4 py-3 text-center">I</th>
                <th className="px-4 py-3 text-center">A</th>
                <th className="px-4 py-3 text-center">AU</th>
                <th className="px-4 py-3 text-center">SPOF</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((proc) => (
                <tr key={proc.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="px-4 py-3 font-medium">{proc.name}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{CATEGORY_LABELS[proc.category]}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${STUFE_COLORS[proc.anforderungsStufe]}`}>
                      {proc.anforderungsStufe.charAt(0).toUpperCase() + proc.anforderungsStufe.slice(1)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {proc.cifStatus === 'cif' ? (
                      <span className="inline-block rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-400">CIF</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  {(['vertraulichkeit', 'integritaet', 'verfuegbarkeit', 'authentizitaet'] as const).map((goal) => {
                    const level = proc.schutzbedarf[goal]
                    if (!level) return <td key={goal} className="px-4 py-3 text-center text-xs text-muted-foreground">—</td>
                    return (
                      <td key={goal} className="px-4 py-3 text-center">
                        <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${LEVEL_COLORS[level]}`}>
                          {LEVEL_SHORT[level]}
                        </span>
                      </td>
                    )
                  })}
                  <td className="px-4 py-3 text-center">
                    {proc.spofDetected ? (
                      <span className="inline-block rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-400">SPOF</span>
                    ) : proc.category === 'kritischer_unterstuetzungsprozess' ? (
                      <span className="inline-block rounded-md bg-green-500/15 px-2 py-0.5 text-xs font-semibold text-green-400">OK</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* CIF Escalation Logic Info */}
      <Card className="border-orange-500/20 bg-orange-500/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orange-400" />
            <div className="text-sm">
              <p className="font-semibold text-orange-400">CIF-Eskalationslogik</p>
              <p className="mt-1 text-muted-foreground">
                Kernprozesse sind immer CIFs. Kritische Unterstützungsprozesse werden zu CIFs hochgestuft,
                wenn ein SPOF erkannt wird (kein Failover, kein alternativer Lieferant, kein manueller Workaround innerhalb RTO).
                Die Einstufung ist dynamisch — wird der SPOF behoben, fällt der Prozess auf Standard zurück.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default HeatmapCifPage

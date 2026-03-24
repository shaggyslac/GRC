'use client'

import { useMemo, useState } from 'react'
import { Search, CheckCircle, Clock } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type { DoraPillar, AnforderungsStufe, MeasureStatus } from '@/types'

// ─── Types ────────────────────────────────────────────────────────────────────

interface DoraRequirement {
  id: string
  pillar: DoraPillar
  article: string
  title: string
  description: string
  giltAbStufe: AnforderungsStufe
  assignedProcess: string
  status: MeasureStatus
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const PILLAR_LABELS: Record<DoraPillar, { label: string; articles: string; icon: string }> = {
  ict_risk_management: { label: 'ICT Risk Management', articles: 'Art. 5–16', icon: '🏛️' },
  incident_reporting: { label: 'Incident Reporting', articles: 'Art. 17–23', icon: '🚨' },
  resilience_testing: { label: 'Resilience Testing', articles: 'Art. 24–27', icon: '🧪' },
  third_party_risk: { label: 'Third-Party Risk', articles: 'Art. 28–44', icon: '🏢' },
  information_sharing: { label: 'Information Sharing', articles: 'Art. 45', icon: '🔄' },
}

const STUFE_COLORS: Record<AnforderungsStufe, string> = {
  kern: 'bg-red-500/15 text-red-400 border-red-500/30',
  standard: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  basis: 'bg-green-500/15 text-green-400 border-green-500/30',
}

const STATUS_CONFIG: Record<MeasureStatus, { label: string; color: string; icon: typeof CheckCircle }> = {
  umgesetzt: { label: 'Umgesetzt', color: 'bg-green-500/15 text-green-400', icon: CheckCircle },
  in_umsetzung: { label: 'In Umsetzung', color: 'bg-yellow-500/15 text-yellow-400', icon: Clock },
  geplant: { label: 'Geplant', color: 'bg-zinc-500/15 text-zinc-400', icon: Clock },
  entbehrlich: { label: 'Entbehrlich', color: 'bg-zinc-500/15 text-zinc-500', icon: CheckCircle },
}

// ─── Demo Data ────────────────────────────────────────────────────────────────

const DEMO_REQUIREMENTS: DoraRequirement[] = [
  // Pillar I: ICT Risk Management
  {
    id: 'dora-1',
    pillar: 'ict_risk_management',
    article: 'Art. 6(1)',
    title: 'ICT Risk Management Framework',
    description: 'Dokumentiertes ICT-Risikomanagement-Framework aufbauen und pflegen',
    giltAbStufe: 'basis',
    assignedProcess: 'Alle Prozesse',
    status: 'in_umsetzung',
  },
  {
    id: 'dora-2',
    pillar: 'ict_risk_management',
    article: 'Art. 8(1)',
    title: 'ICT-Asset-Identifikation',
    description: 'Identifikation und Dokumentation aller ICT-Assets und deren Abhängigkeiten',
    giltAbStufe: 'basis',
    assignedProcess: 'Alle Prozesse',
    status: 'in_umsetzung',
  },
  {
    id: 'dora-3',
    pillar: 'ict_risk_management',
    article: 'Art. 9(1)',
    title: 'Schutzmaßnahmen',
    description: 'Angemessene Schutz- und Präventionsmaßnahmen für ICT-Systeme implementieren',
    giltAbStufe: 'basis',
    assignedProcess: 'Alle Prozesse',
    status: 'geplant',
  },
  {
    id: 'dora-4',
    pillar: 'ict_risk_management',
    article: 'Art. 11(1)',
    title: 'Business Continuity Policy',
    description: 'Umfassende ICT Business Continuity Policy mit RTO/RPO-Zielen',
    giltAbStufe: 'standard',
    assignedProcess: 'Standard + Kern',
    status: 'geplant',
  },

  // Pillar II: Incident Reporting
  {
    id: 'dora-5',
    pillar: 'incident_reporting',
    article: 'Art. 17(1)',
    title: 'Incident Management Prozess',
    description: 'ICT-Incident-Management-Prozess definieren und implementieren',
    giltAbStufe: 'basis',
    assignedProcess: 'Alle Prozesse',
    status: 'in_umsetzung',
  },
  {
    id: 'dora-6',
    pillar: 'incident_reporting',
    article: 'Art. 19(1)',
    title: 'Meldung schwerwiegender Vorfälle',
    description: 'Initial 4h, Zwischenbericht 72h, Abschlussbericht 1 Monat',
    giltAbStufe: 'standard',
    assignedProcess: 'CIF-Prozesse + Standard',
    status: 'in_umsetzung',
  },

  // Pillar III: Resilience Testing
  {
    id: 'dora-7',
    pillar: 'resilience_testing',
    article: 'Art. 24(1)',
    title: 'Digitale Resilienztests',
    description: 'Regelmäßige Tests der digitalen operationalen Resilienz durchführen',
    giltAbStufe: 'standard',
    assignedProcess: 'Standard + Kern',
    status: 'geplant',
  },
  {
    id: 'dora-8',
    pillar: 'resilience_testing',
    article: 'Art. 26(1)',
    title: 'Threat-Led Penetration Testing (TLPT)',
    description: 'TLPT für kritische und wichtige Funktionen (CIFs) durchführen',
    giltAbStufe: 'kern',
    assignedProcess: 'Nur CIF-Prozesse',
    status: 'geplant',
  },

  // Pillar IV: Third-Party Risk
  {
    id: 'dora-9',
    pillar: 'third_party_risk',
    article: 'Art. 28(1)',
    title: 'Vertragliche Anforderungen',
    description: 'Vertragliche Regelungen mit ICT-Drittanbietern gemäß DORA-Vorgaben',
    giltAbStufe: 'standard',
    assignedProcess: 'Standard + Kern',
    status: 'in_umsetzung',
  },
  {
    id: 'dora-10',
    pillar: 'third_party_risk',
    article: 'Art. 28(8)',
    title: 'Exit-Strategie für CIF-Dienstleister',
    description: 'Exit-Strategie für ICT-Dienstleister die CIFs unterstützen',
    giltAbStufe: 'kern',
    assignedProcess: 'Nur CIF-Prozesse',
    status: 'geplant',
  },
  {
    id: 'dora-11',
    pillar: 'third_party_risk',
    article: 'Art. 29(1)',
    title: 'Monitoring von ICT-Drittanbietern',
    description: 'Laufendes Monitoring und Risikobewertung von ICT-Dienstleistern',
    giltAbStufe: 'standard',
    assignedProcess: 'Standard + Kern',
    status: 'geplant',
  },

  // Pillar V: Information Sharing
  {
    id: 'dora-12',
    pillar: 'information_sharing',
    article: 'Art. 45(1)',
    title: 'Informationsaustausch',
    description: 'Teilnahme am Austausch von Informationen über Cyberbedrohungen',
    giltAbStufe: 'basis',
    assignedProcess: 'Alle Prozesse',
    status: 'geplant',
  },
]

// ─── Component ────────────────────────────────────────────────────────────────

export function DoraAnforderungenPage() {
  const [search, setSearch] = useState('')
  const [filterPillar, setFilterPillar] = useState<DoraPillar | 'all'>('all')
  const [filterStufe, setFilterStufe] = useState<AnforderungsStufe | 'all'>('all')

  const filtered = useMemo(() => {
    let result = DEMO_REQUIREMENTS
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.article.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q)
      )
    }
    if (filterPillar !== 'all') {
      result = result.filter((r) => r.pillar === filterPillar)
    }
    if (filterStufe !== 'all') {
      result = result.filter((r) => r.giltAbStufe === filterStufe)
    }
    return result
  }, [search, filterPillar, filterStufe])

  const statusCounts = useMemo(() => {
    const counts = { umgesetzt: 0, in_umsetzung: 0, geplant: 0, entbehrlich: 0 }
    for (const r of DEMO_REQUIREMENTS) {
      counts[r.status]++
    }
    return counts
  }, [])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">DORA-Anforderungen</h1>
        <p className="text-sm text-muted-foreground">
          Phase 3 — Modellierung: DORA-Pflichten (EU 2022/2554) nach 5 Säulen, gefiltert nach Anforderungsstufe
        </p>
      </div>

      {/* 5 Pillars Overview */}
      <div className="grid grid-cols-5 gap-3">
        {(Object.entries(PILLAR_LABELS) as [DoraPillar, typeof PILLAR_LABELS[DoraPillar]][]).map(
          ([key, pillar]) => {
            const count = DEMO_REQUIREMENTS.filter((r) => r.pillar === key).length
            const isActive = filterPillar === key
            return (
              <button
                key={key}
                onClick={() => setFilterPillar(isActive ? 'all' : key)}
                className={`rounded-xl border p-3 text-center transition-all ${
                  isActive
                    ? 'border-primary/50 bg-primary/10'
                    : 'border-border bg-card hover:border-primary/30'
                }`}
              >
                <div className="text-xl">{pillar.icon}</div>
                <div className="mt-1 text-xs font-semibold">{pillar.label}</div>
                <div className="mt-0.5 text-[10px] text-muted-foreground">{pillar.articles}</div>
                <div className="mt-1 text-lg font-bold">{count}</div>
              </button>
            )
          }
        )}
      </div>

      {/* Status KPIs */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Umgesetzt</p>
            <p className="mt-1 text-3xl font-bold text-green-400">{statusCounts.umgesetzt}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">In Umsetzung</p>
            <p className="mt-1 text-3xl font-bold text-yellow-400">{statusCounts.in_umsetzung}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Geplant</p>
            <p className="mt-1 text-3xl font-bold text-zinc-400">{statusCounts.geplant}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Gesamt</p>
            <p className="mt-1 text-3xl font-bold">{DEMO_REQUIREMENTS.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Artikel oder Anforderung suchen..."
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
              {s === 'all' ? 'Alle Stufen' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Requirements Table */}
      <Card>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 text-left">Säule</th>
                <th className="px-4 py-3 text-left">Artikel</th>
                <th className="px-4 py-3 text-left">Anforderung</th>
                <th className="px-4 py-3 text-center">Gilt ab</th>
                <th className="px-4 py-3 text-left">Zugeordnet</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((req) => {
                const pillar = PILLAR_LABELS[req.pillar]
                const statusConf = STATUS_CONFIG[req.status]
                return (
                  <tr key={req.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="px-4 py-3">
                      <span className="text-sm">{pillar.icon} {pillar.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm font-semibold">{req.article}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-sm">{req.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{req.description}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${STUFE_COLORS[req.giltAbStufe]}`}>
                        {req.giltAbStufe.charAt(0).toUpperCase() + req.giltAbStufe.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{req.assignedProcess}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${statusConf.color}`}>
                        {statusConf.label}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}

export default DoraAnforderungenPage

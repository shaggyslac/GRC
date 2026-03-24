'use client'

import { useState } from 'react'
import { FileText, Activity } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

// ─── Types ────────────────────────────────────────────────────────────────────

type TabId = 'audit' | 'bcm'

// ─── Component ────────────────────────────────────────────────────────────────

export function AuditBcmPage() {
  const [activeTab, setActiveTab] = useState<TabId>('audit')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit & BCM</h1>
        <p className="text-sm text-muted-foreground">
          Phase 6 — Betrieb: Audit-Findings und Business Continuity Management
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="flex gap-1 border-b">
        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
            activeTab === 'audit'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <FileText className="mr-2 inline h-4 w-4" />
          Audit-Findings
        </button>
        <button
          onClick={() => setActiveTab('bcm')}
          className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
            activeTab === 'bcm'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Activity className="mr-2 inline h-4 w-4" />
          Business Continuity
        </button>
      </div>

      {/* Audit Tab */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Offen</p>
                <p className="mt-1 text-3xl font-bold text-red-400">3</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">In Bearbeitung</p>
                <p className="mt-1 text-3xl font-bold text-yellow-400">5</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Geschlossen</p>
                <p className="mt-1 text-3xl font-bold text-green-400">12</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Überfällig</p>
                <p className="mt-1 text-3xl font-bold text-orange-400">1</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="p-0">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 text-left">Finding</th>
                    <th className="px-4 py-3 text-left">Quelle</th>
                    <th className="px-4 py-3 text-left">Betroffener Prozess</th>
                    <th className="px-4 py-3 text-center">Schwere</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-left">Fällig</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">Fehlende Exit-Strategie für Fireblocks</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">DORA Art. 28(8)</td>
                    <td className="px-4 py-3 text-sm">Kryptoverwahrung</td>
                    <td className="px-4 py-3 text-center">
                      <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-400">Hoch</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-400">Offen</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">2026-04-15</td>
                  </tr>
                  <tr className="border-b hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">Schutzbedarfsbewertung unvollständig</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">BSI 200-2</td>
                    <td className="px-4 py-3 text-sm">Alle Prozesse</td>
                    <td className="px-4 py-3 text-center">
                      <span className="rounded-md bg-yellow-500/15 px-2 py-0.5 text-xs font-semibold text-yellow-400">Mittel</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="rounded-md bg-yellow-500/15 px-2 py-0.5 text-xs font-semibold text-yellow-400">In Bearbeitung</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">2026-05-01</td>
                  </tr>
                  <tr className="border-b hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">SPOF bei Schlüsselverwaltung nicht adressiert</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">DORA Art. 11</td>
                    <td className="px-4 py-3 text-sm">Schlüsselverwaltung</td>
                    <td className="px-4 py-3 text-center">
                      <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-400">Hoch</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-400">Offen</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">2026-04-30</td>
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* BCM Tab */}
      {activeTab === 'bcm' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">BIA durchgeführt</p>
                <p className="mt-1 text-3xl font-bold text-yellow-400">34%</p>
                <p className="text-xs text-muted-foreground">Business Impact Analyse</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">RTO definiert</p>
                <p className="mt-1 text-3xl font-bold text-yellow-400">45%</p>
                <p className="text-xs text-muted-foreground">Recovery Time Objective</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">RPO definiert</p>
                <p className="mt-1 text-3xl font-bold text-yellow-400">45%</p>
                <p className="text-xs text-muted-foreground">Recovery Point Objective</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="p-0">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 text-left">Prozess</th>
                    <th className="px-4 py-3 text-center">CIF</th>
                    <th className="px-4 py-3 text-center">RTO</th>
                    <th className="px-4 py-3 text-center">RPO</th>
                    <th className="px-4 py-3 text-center">BIA</th>
                    <th className="px-4 py-3 text-center">Notfallplan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">Kryptoverwahrung</td>
                    <td className="px-4 py-3 text-center"><span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-400">CIF</span></td>
                    <td className="px-4 py-3 text-center text-sm">4h</td>
                    <td className="px-4 py-3 text-center text-sm">0h (kein Datenverlust)</td>
                    <td className="px-4 py-3 text-center"><span className="rounded-md bg-green-500/15 px-2 py-0.5 text-xs font-semibold text-green-400">✓</span></td>
                    <td className="px-4 py-3 text-center"><span className="rounded-md bg-green-500/15 px-2 py-0.5 text-xs font-semibold text-green-400">✓</span></td>
                  </tr>
                  <tr className="border-b hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">Schlüsselverwaltung</td>
                    <td className="px-4 py-3 text-center"><span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-400">CIF</span></td>
                    <td className="px-4 py-3 text-center text-sm">2h</td>
                    <td className="px-4 py-3 text-center text-sm">0h</td>
                    <td className="px-4 py-3 text-center"><span className="rounded-md bg-green-500/15 px-2 py-0.5 text-xs font-semibold text-green-400">✓</span></td>
                    <td className="px-4 py-3 text-center"><span className="rounded-md bg-yellow-500/15 px-2 py-0.5 text-xs font-semibold text-yellow-400">Draft</span></td>
                  </tr>
                  <tr className="border-b hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">HR Onboarding</td>
                    <td className="px-4 py-3 text-center"><span className="text-xs text-muted-foreground">—</span></td>
                    <td className="px-4 py-3 text-center text-sm">48h</td>
                    <td className="px-4 py-3 text-center text-sm">24h</td>
                    <td className="px-4 py-3 text-center"><span className="rounded-md bg-zinc-500/15 px-2 py-0.5 text-xs font-semibold text-zinc-400">—</span></td>
                    <td className="px-4 py-3 text-center"><span className="rounded-md bg-zinc-500/15 px-2 py-0.5 text-xs font-semibold text-zinc-400">—</span></td>
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

export default AuditBcmPage

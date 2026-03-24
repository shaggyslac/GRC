import { useQuery } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { MeasureStatus, RiskLevel, ProtectionLevel, ControlResult } from '@grc/shared/types'

// ─── Asset Statistics ────────────────────────────────────────────────

export interface AssetStats {
  total: number
  byLayer: Record<string, number>
}

export function useAssetStats() {
  return useQuery({
    queryKey: ['dashboard', 'asset-stats'],
    queryFn: async (): Promise<AssetStats> => {
      const { data, error } = await supabase
        .from('assets')
        .select('layer')

      if (error) throw error

      const byLayer: Record<string, number> = {}
      for (const row of data ?? []) {
        byLayer[row.layer] = (byLayer[row.layer] ?? 0) + 1
      }

      return {
        total: data?.length ?? 0,
        byLayer,
      }
    },
  })
}

// ─── Measure Statistics ──────────────────────────────────────────────

export interface MeasureStats {
  total: number
  byStatus: Record<MeasureStatus, number>
  implementationRate: number
  overdueCount: number
}

export function useMeasureStats() {
  return useQuery({
    queryKey: ['dashboard', 'measure-stats'],
    queryFn: async (): Promise<MeasureStats> => {
      const { data, error } = await supabase
        .from('measures')
        .select('status, due_date, completed_at')

      if (error) throw error

      const byStatus: Record<string, number> = {
        geplant: 0,
        in_umsetzung: 0,
        umgesetzt: 0,
        entbehrlich: 0,
      }
      let overdueCount = 0
      const now = new Date().toISOString()

      for (const row of data ?? []) {
        byStatus[row.status] = (byStatus[row.status] ?? 0) + 1
        if (row.due_date && row.due_date < now && row.status !== 'umgesetzt' && row.status !== 'entbehrlich') {
          overdueCount++
        }
      }

      const total = data?.length ?? 0
      const implemented = byStatus['umgesetzt'] ?? 0
      const dispensable = byStatus['entbehrlich'] ?? 0
      const implementationRate = total > 0
        ? Math.round(((implemented + dispensable) / total) * 100)
        : 0

      return {
        total,
        byStatus: byStatus as Record<MeasureStatus, number>,
        implementationRate,
        overdueCount,
      }
    },
  })
}

// ─── Risk Statistics ─────────────────────────────────────────────────

export interface RiskStats {
  total: number
  byLevel: Record<RiskLevel, number>
  byTreatment: Record<string, number>
}

export function useRiskStats() {
  return useQuery({
    queryKey: ['dashboard', 'risk-stats'],
    queryFn: async (): Promise<RiskStats> => {
      const { data, error } = await supabase
        .from('risk_assessments')
        .select('risk_level, treatment_strategy')

      if (error) throw error

      const byLevel: Record<string, number> = {
        gering: 0,
        mittel: 0,
        hoch: 0,
        sehr_hoch: 0,
      }
      const byTreatment: Record<string, number> = {}

      for (const row of data ?? []) {
        byLevel[row.risk_level] = (byLevel[row.risk_level] ?? 0) + 1
        byTreatment[row.treatment_strategy] = (byTreatment[row.treatment_strategy] ?? 0) + 1
      }

      return {
        total: data?.length ?? 0,
        byLevel: byLevel as Record<RiskLevel, number>,
        byTreatment,
      }
    },
  })
}

// ─── Control Statistics ──────────────────────────────────────────────

export interface ControlStats {
  total: number
  overdueCount: number
  lastExecutions: { result: ControlResult; count: number }[]
  effectivenessRate: number
}

export function useControlStats() {
  return useQuery({
    queryKey: ['dashboard', 'control-stats'],
    queryFn: async (): Promise<ControlStats> => {
      const { data: controls, error: cErr } = await supabase
        .from('controls')
        .select('id, next_due_at')

      if (cErr) throw cErr

      const now = new Date().toISOString()
      const overdueCount = (controls ?? []).filter(
        (c) => c.next_due_at && c.next_due_at < now
      ).length

      const { data: executions, error: eErr } = await supabase
        .from('control_executions')
        .select('result')

      if (eErr) throw eErr

      const resultCounts: Record<string, number> = {}
      for (const exec of executions ?? []) {
        resultCounts[exec.result] = (resultCounts[exec.result] ?? 0) + 1
      }

      const totalExecs = executions?.length ?? 0
      const passed = resultCounts['bestanden'] ?? 0
      const effectivenessRate = totalExecs > 0
        ? Math.round((passed / totalExecs) * 100)
        : 0

      return {
        total: controls?.length ?? 0,
        overdueCount,
        lastExecutions: Object.entries(resultCounts).map(([result, count]) => ({
          result: result as ControlResult,
          count,
        })),
        effectivenessRate,
      }
    },
  })
}

// ─── Protection Level Distribution ───────────────────────────────────

export interface ProtectionStats {
  vertraulichkeit: Record<ProtectionLevel, number>
  integritaet: Record<ProtectionLevel, number>
  verfuegbarkeit: Record<ProtectionLevel, number>
}

export function useProtectionStats() {
  return useQuery({
    queryKey: ['dashboard', 'protection-stats'],
    queryFn: async (): Promise<ProtectionStats> => {
      const { data, error } = await supabase
        .from('assets')
        .select('vertraulichkeit, integritaet, verfuegbarkeit')

      if (error) throw error

      const init = (): Record<ProtectionLevel, number> => ({
        normal: 0,
        hoch: 0,
        sehr_hoch: 0,
      })

      const stats: ProtectionStats = {
        vertraulichkeit: init(),
        integritaet: init(),
        verfuegbarkeit: init(),
      }

      for (const row of data ?? []) {
        if (row.vertraulichkeit) stats.vertraulichkeit[row.vertraulichkeit as ProtectionLevel]++
        if (row.integritaet) stats.integritaet[row.integritaet as ProtectionLevel]++
        if (row.verfuegbarkeit) stats.verfuegbarkeit[row.verfuegbarkeit as ProtectionLevel]++
      }

      return stats
    },
  })
}

// ─── DORA Incidents ──────────────────────────────────────────────────

export interface DoraIncidentStats {
  total: number
  reportableCount: number
  pendingReports: number
}

export function useDoraIncidentStats() {
  return useQuery({
    queryKey: ['dashboard', 'dora-incident-stats'],
    queryFn: async (): Promise<DoraIncidentStats> => {
      const { data, error } = await supabase
        .from('dora_incidents')
        .select('dora_reportable, report_status')

      if (error) throw error

      const reportable = (data ?? []).filter((d) => d.dora_reportable)
      const pendingReports = reportable.filter(
        (d) => d.report_status !== 'abschluss'
      ).length

      return {
        total: data?.length ?? 0,
        reportableCount: reportable.length,
        pendingReports,
      }
    },
  })
}

// ─── Audit Finding Stats ─────────────────────────────────────────────

export interface FindingStats {
  total: number
  open: number
  inProgress: number
  closed: number
}

export function useFindingStats() {
  return useQuery({
    queryKey: ['dashboard', 'finding-stats'],
    queryFn: async (): Promise<FindingStats> => {
      const { data, error } = await supabase
        .from('audit_findings')
        .select('status')

      if (error) throw error

      let open = 0, inProgress = 0, closed = 0
      for (const row of data ?? []) {
        if (row.status === 'offen') open++
        else if (row.status === 'in_bearbeitung') inProgress++
        else if (row.status === 'geschlossen') closed++
      }

      return {
        total: data?.length ?? 0,
        open,
        inProgress,
        closed,
      }
    },
  })
}

// ─── KPI Snapshot (latest) ───────────────────────────────────────────

export function useLatestKpiSnapshot() {
  return useQuery({
    queryKey: ['dashboard', 'latest-kpi'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kpi_snapshots')
        .select('*')
        .order('snapshot_date', { ascending: false })
        .limit(1)
        .single()

      if (error && error.code !== 'PGRST116') throw error // PGRST116 = no rows
      return data ?? null
    },
  })
}

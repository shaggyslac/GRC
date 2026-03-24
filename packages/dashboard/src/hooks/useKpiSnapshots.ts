import { useQuery } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { Database } from '@grc/shared/types/database'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

type KpiSnapshot = Database['public']['Tables']['kpi_snapshots']['Row']

export interface UseKpiSnapshotsResponse {
  data: KpiSnapshot[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useKpiSnapshots(): UseKpiSnapshotsResponse {
  return useQuery({
    queryKey: ['kpi_snapshots'],
    queryFn: async (): Promise<KpiSnapshot[]> => {
      const { data, error } = await supabase
        .from('kpi_snapshots')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, snapshot_date, measure_implementation_rate, control_effectiveness_rate, maturity_level, open_findings_count, overdue_measures_count, risk_score_avg'
        )
        .eq('tenant_id', TENANT_ID)
        .order('snapshot_date', { ascending: false })

      if (error) throw error
      return data ?? []
    },
  })
}

export interface UseLatestKpiSnapshotResponse {
  data: KpiSnapshot | null | undefined
  isLoading: boolean
  error: Error | null
}

export function useLatestKpiSnapshot(): UseLatestKpiSnapshotResponse {
  return useQuery({
    queryKey: ['kpi_snapshots', 'latest'],
    queryFn: async (): Promise<KpiSnapshot | null> => {
      const { data, error } = await supabase
        .from('kpi_snapshots')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, snapshot_date, measure_implementation_rate, control_effectiveness_rate, maturity_level, open_findings_count, overdue_measures_count, risk_score_avg'
        )
        .eq('tenant_id', TENANT_ID)
        .order('snapshot_date', { ascending: false })
        .limit(1)
        .single()

      // PGRST116 = no rows found
      if (error && error.code !== 'PGRST116') throw error
      return data ?? null
    },
  })
}

export interface UseKpiSnapshotsHistoryResponse {
  data: KpiSnapshot[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useKpiSnapshotsHistory(limit: number = 12): UseKpiSnapshotsHistoryResponse {
  return useQuery({
    queryKey: ['kpi_snapshots', 'history', limit],
    queryFn: async (): Promise<KpiSnapshot[]> => {
      const { data, error } = await supabase
        .from('kpi_snapshots')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, snapshot_date, measure_implementation_rate, control_effectiveness_rate, maturity_level, open_findings_count, overdue_measures_count, risk_score_avg'
        )
        .eq('tenant_id', TENANT_ID)
        .order('snapshot_date', { ascending: false })
        .limit(limit)

      if (error) throw error
      return (data ?? []).reverse() // Reverse to chronological order for charting
    },
  })
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { Database } from '@grc/shared/types/database'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

type BusinessImpactAnalysis = Database['public']['Tables']['business_impact_analyses']['Row']
type BusinessImpactAnalysisInsert = Database['public']['Tables']['business_impact_analyses']['Insert']
type BusinessImpactAnalysisUpdate = Database['public']['Tables']['business_impact_analyses']['Update']

export interface UseBusinessImpactAnalysesResponse {
  data: BusinessImpactAnalysis[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useBusinessImpactAnalyses(): UseBusinessImpactAnalysesResponse {
  return useQuery({
    queryKey: ['business_impact_analyses'],
    queryFn: async (): Promise<BusinessImpactAnalysis[]> => {
      const { data, error } = await supabase
        .from('business_impact_analyses')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, process_asset_id, rto_hours, rpo_hours, mtpd_hours, impact_description'
        )
        .eq('tenant_id', TENANT_ID)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
  })
}

export function useBusinessImpactAnalysisByProcessAsset(
  processAssetId: string
): UseBusinessImpactAnalysesResponse {
  return useQuery({
    queryKey: ['business_impact_analyses', processAssetId],
    queryFn: async (): Promise<BusinessImpactAnalysis[]> => {
      const { data, error } = await supabase
        .from('business_impact_analyses')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, process_asset_id, rto_hours, rpo_hours, mtpd_hours, impact_description'
        )
        .eq('tenant_id', TENANT_ID)
        .eq('process_asset_id', processAssetId)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
    enabled: !!processAssetId,
  })
}

export function useMutateBusinessImpactAnalysis() {
  const queryClient = useQueryClient()

  const createBia = useMutation({
    mutationFn: async (bia: BusinessImpactAnalysisInsert) => {
      const { data, error } = await supabase
        .from('business_impact_analyses')
        .insert([{ ...bia, tenant_id: TENANT_ID }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business_impact_analyses'] })
    },
  })

  const updateBia = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: BusinessImpactAnalysisUpdate }) => {
      const { data, error } = await supabase
        .from('business_impact_analyses')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business_impact_analyses'] })
    },
  })

  const deleteBia = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('business_impact_analyses')
        .delete()
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business_impact_analyses'] })
    },
  })

  return {
    createBia,
    updateBia,
    deleteBia,
  }
}

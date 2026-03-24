import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { Database } from '@grc/shared/types/database'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

type RiskAssessment = Database['public']['Tables']['risk_assessments']['Row']
type RiskAssessmentInsert = Database['public']['Tables']['risk_assessments']['Insert']
type RiskAssessmentUpdate = Database['public']['Tables']['risk_assessments']['Update']

export interface UseRiskAssessmentsOptions {
  assetId?: string
  riskOwnerId?: string
}

export interface UseRiskAssessmentsResponse {
  data: RiskAssessment[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useRiskAssessments(options?: UseRiskAssessmentsOptions): UseRiskAssessmentsResponse {
  return useQuery({
    queryKey: ['risk_assessments', { assetId: options?.assetId, riskOwnerId: options?.riskOwnerId }],
    queryFn: async (): Promise<RiskAssessment[]> => {
      let query = supabase
        .from('risk_assessments')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, asset_id, title, description, likelihood, impact, risk_level, risk_owner_id, treatment_strategy, residual_risk_level'
        )
        .eq('tenant_id', TENANT_ID)

      if (options?.assetId) {
        query = query.eq('asset_id', options.assetId)
      }

      if (options?.riskOwnerId) {
        query = query.eq('risk_owner_id', options.riskOwnerId)
      }

      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
  })
}

export function useMutateRiskAssessment() {
  const queryClient = useQueryClient()

  const createRiskAssessment = useMutation({
    mutationFn: async (risk: RiskAssessmentInsert) => {
      const { data, error } = await supabase
        .from('risk_assessments')
        .insert([{ ...risk, tenant_id: TENANT_ID }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risk_assessments'] })
    },
  })

  const updateRiskAssessment = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: RiskAssessmentUpdate }) => {
      const { data, error } = await supabase
        .from('risk_assessments')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risk_assessments'] })
    },
  })

  const deleteRiskAssessment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('risk_assessments')
        .delete()
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risk_assessments'] })
    },
  })

  return {
    createRiskAssessment,
    updateRiskAssessment,
    deleteRiskAssessment,
  }
}

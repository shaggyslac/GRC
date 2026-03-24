import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { ProtectionGoal, ProtectionLevel } from '@grc/shared/types/enums'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

export interface ProtectionAssessment {
  id: string
  tenant_id: string
  asset_id: string
  protection_goal: ProtectionGoal
  level: ProtectionLevel
  reasoning: string
  assessed_by: string | null
  assessed_at: string
  previous_level: ProtectionLevel | null
  created_at: string
  updated_at: string
}

export interface UpsertAssessmentInput {
  asset_id: string
  protection_goal: ProtectionGoal
  level: ProtectionLevel
  reasoning: string
}

export function useProtectionAssessments(assetId: string | null) {
  return useQuery({
    queryKey: ['protection_assessments', assetId],
    enabled: !!assetId,
    queryFn: async (): Promise<ProtectionAssessment[]> => {
      if (!assetId) return []
      const { data, error } = await supabase
        .from('protection_assessments')
        .select('*')
        .eq('tenant_id', TENANT_ID)
        .eq('asset_id', assetId)
        .order('protection_goal')

      if (error) throw error
      return data ?? []
    },
  })
}

export function useAllProtectionAssessments() {
  return useQuery({
    queryKey: ['protection_assessments', 'all'],
    queryFn: async (): Promise<ProtectionAssessment[]> => {
      const { data, error } = await supabase
        .from('protection_assessments')
        .select('*')
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
      return data ?? []
    },
  })
}

export function useMutateProtectionAssessment() {
  const queryClient = useQueryClient()

  const upsertAssessment = useMutation({
    mutationFn: async (input: UpsertAssessmentInput) => {
      // Check if assessment exists
      const { data: existing } = await supabase
        .from('protection_assessments')
        .select('id, level')
        .eq('tenant_id', TENANT_ID)
        .eq('asset_id', input.asset_id)
        .eq('protection_goal', input.protection_goal)
        .maybeSingle()

      if (existing) {
        // Update existing assessment
        const { data, error } = await supabase
          .from('protection_assessments')
          .update({
            level: input.level,
            reasoning: input.reasoning,
            previous_level: existing.level,
            assessed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id)
          .select()
          .single()

        if (error) throw error

        // Write to history
        await supabase.from('protection_assessment_history').insert({
          tenant_id: TENANT_ID,
          assessment_id: existing.id,
          asset_id: input.asset_id,
          protection_goal: input.protection_goal,
          old_level: existing.level,
          new_level: input.level,
          reasoning: input.reasoning,
        })

        // Also update the asset's direct protection level
        const updateField = getAssetField(input.protection_goal)
        await supabase
          .from('assets')
          .update({ [updateField]: input.level })
          .eq('id', input.asset_id)
          .eq('tenant_id', TENANT_ID)

        return data
      } else {
        // Insert new assessment
        const { data, error } = await supabase
          .from('protection_assessments')
          .insert({
            tenant_id: TENANT_ID,
            asset_id: input.asset_id,
            protection_goal: input.protection_goal,
            level: input.level,
            reasoning: input.reasoning,
            assessed_at: new Date().toISOString(),
          })
          .select()
          .single()

        if (error) throw error

        // Write to history
        await supabase.from('protection_assessment_history').insert({
          tenant_id: TENANT_ID,
          assessment_id: data.id,
          asset_id: input.asset_id,
          protection_goal: input.protection_goal,
          old_level: null,
          new_level: input.level,
          reasoning: input.reasoning,
        })

        // Also update the asset's direct protection level
        const updateField = getAssetField(input.protection_goal)
        await supabase
          .from('assets')
          .update({ [updateField]: input.level })
          .eq('id', input.asset_id)
          .eq('tenant_id', TENANT_ID)

        return data
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['protection_assessments', variables.asset_id] })
      queryClient.invalidateQueries({ queryKey: ['protection_assessments', 'all'] })
      queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
  })

  return { upsertAssessment }
}

function getAssetField(goal: ProtectionGoal): string {
  switch (goal) {
    case 'vertraulichkeit': return 'vertraulichkeit'
    case 'integritaet': return 'integritaet'
    case 'verfuegbarkeit': return 'verfuegbarkeit'
    case 'authentizitaet': return 'authentizitaet'
  }
}

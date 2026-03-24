import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { Database } from '@grc/shared/types/database'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

type Baustein = Database['public']['Tables']['bsi_bausteine']['Row']
type Requirement = Database['public']['Tables']['bsi_requirements']['Row']
type BausteinAssignment = Database['public']['Tables']['asset_baustein_assignments']['Row']

export interface UseBausteine {
  data: Baustein[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useBausteine(): UseBausteine {
  return useQuery({
    queryKey: ['bsi_bausteine'],
    queryFn: async (): Promise<Baustein[]> => {
      const { data, error } = await supabase
        .from('bsi_bausteine')
        .select('id, tenant_id, created_by, created_at, updated_at, identifier, title, description, layer')
        .eq('tenant_id', TENANT_ID)
        .order('identifier', { ascending: true })

      if (error) throw error
      return data ?? []
    },
  })
}

export interface UseRequirementsResponse {
  data: Requirement[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useRequirements(bausteinId: string): UseRequirementsResponse {
  return useQuery({
    queryKey: ['bsi_requirements', bausteinId],
    queryFn: async (): Promise<Requirement[]> => {
      const { data, error } = await supabase
        .from('bsi_requirements')
        .select('id, tenant_id, created_by, created_at, updated_at, baustein_id, identifier, title, description, level')
        .eq('tenant_id', TENANT_ID)
        .eq('baustein_id', bausteinId)
        .order('identifier', { ascending: true })

      if (error) throw error
      return data ?? []
    },
    enabled: !!bausteinId,
  })
}

export interface UseBausteinAssignmentsResponse {
  data: BausteinAssignment[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useBausteinAssignments(assetId: string): UseBausteinAssignmentsResponse {
  return useQuery({
    queryKey: ['asset_baustein_assignments', assetId],
    queryFn: async (): Promise<BausteinAssignment[]> => {
      const { data, error } = await supabase
        .from('asset_baustein_assignments')
        .select('id, tenant_id, created_by, created_at, updated_at, asset_id, baustein_id')
        .eq('tenant_id', TENANT_ID)
        .eq('asset_id', assetId)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data ?? []
    },
    enabled: !!assetId,
  })
}

export function useMutateBausteinAssignment() {
  const queryClient = useQueryClient()

  const assignBaustein = useMutation({
    mutationFn: async ({
      assetId,
      bausteinId,
      createdBy,
    }: {
      assetId: string
      bausteinId: string
      createdBy: string
    }) => {
      const { data, error } = await supabase
        .from('asset_baustein_assignments')
        .insert([
          {
            asset_id: assetId,
            baustein_id: bausteinId,
            tenant_id: TENANT_ID,
            created_by: createdBy,
          },
        ])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['asset_baustein_assignments', data.asset_id] })
    },
  })

  const removeBausteinAssignment = useMutation({
    mutationFn: async (assignmentId: string) => {
      const { error } = await supabase
        .from('asset_baustein_assignments')
        .delete()
        .eq('id', assignmentId)
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset_baustein_assignments'] })
    },
  })

  return {
    assignBaustein,
    removeBausteinAssignment,
  }
}

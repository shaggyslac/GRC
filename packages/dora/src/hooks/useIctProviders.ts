import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@grc/shared/lib/supabase'
import type { Database } from '@grc/shared/types/database'

const TENANT_ID = '00000000-0000-0000-0000-000000000001'

type IctProvider = Database['public']['Tables']['ict_providers']['Row']
type IctProviderInsert = Database['public']['Tables']['ict_providers']['Insert']
type IctProviderUpdate = Database['public']['Tables']['ict_providers']['Update']

export interface UseIctProvidersResponse {
  data: IctProvider[] | undefined
  isLoading: boolean
  error: Error | null
}

export function useIctProviders(): UseIctProvidersResponse {
  return useQuery({
    queryKey: ['ict_providers'],
    queryFn: async (): Promise<IctProvider[]> => {
      const { data, error } = await supabase
        .from('ict_providers')
        .select(
          'id, tenant_id, created_by, created_at, updated_at, name, description, criticality_rating, contract_end, exit_strategy, asset_id'
        )
        .eq('tenant_id', TENANT_ID)
        .order('name', { ascending: true })

      if (error) throw error
      return data ?? []
    },
  })
}

export function useMutateIctProvider() {
  const queryClient = useQueryClient()

  const createProvider = useMutation({
    mutationFn: async (provider: IctProviderInsert) => {
      const { data, error } = await supabase
        .from('ict_providers')
        .insert([{ ...provider, tenant_id: TENANT_ID }])
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ict_providers'] })
    },
  })

  const updateProvider = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: IctProviderUpdate }) => {
      const { data, error } = await supabase
        .from('ict_providers')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ict_providers'] })
    },
  })

  const deleteProvider = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('ict_providers')
        .delete()
        .eq('id', id)
        .eq('tenant_id', TENANT_ID)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ict_providers'] })
    },
  })

  return {
    createProvider,
    updateProvider,
    deleteProvider,
  }
}
